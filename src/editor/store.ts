import { create } from 'zustand';
import { buildDefaultParams, generateNextLabel, getComponentDef } from '../library/registry';
import { CIRCUIT_TEMPLATES } from '../library/templates';
import { snapToGrid } from '../model/geometry';
import {
  ProjectSchema,
  type ComponentInstance,
  type DiagnosticItem,
  type Domain,
  type LayerFilter,
  type Point2D,
  type Project,
  type RotationDeg,
  type SimulationSnapshot,
  type UserInteractionInput,
  type WireEndpoint,
  type WireStyle,
} from '../model/types';
import { createEmptyInput, SimulationEngine } from '../sim/SimulationEngine';
import type { WorkerInboundMessage, WorkerOutboundMessage } from '../sim/worker';

const AUTOSAVE_KEY = 'elektrosim_autosave_v1';

export type EditorTool = 'select' | 'probe';

export interface TimingSample {
  timeMs: number;
  cylinders: Record<string, number>;
  signals: Record<string, boolean>;
}

function cloneProject(project: Project): Project {
  return JSON.parse(JSON.stringify(project)) as Project;
}

function loadInitialProject(): Project {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(AUTOSAVE_KEY);
      if (raw) {
        const parsed = ProjectSchema.safeParse(JSON.parse(raw));
        if (parsed.success) {
          return parsed.data;
        }
      }
    }
  } catch {
    // Ignore storage errors and fall back to default template
  }
  const defaultTpl = CIRCUIT_TEMPLATES.find((t) => t.code === 'EP-04') ?? CIRCUIT_TEMPLATES[0];
  return cloneProject(defaultTpl.project);
}

function saveAutosave(project: Project): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(project));
    }
  } catch {
    // Ignore quota errors
  }
}

let workerInstance: Worker | null = null;
let fallbackEngine: SimulationEngine | null = null;
let fallbackInterval: ReturnType<typeof setInterval> | null = null;

function createFallbackSnapshot(project: Project): SimulationSnapshot {
  const eng = new SimulationEngine(project);
  return eng.step(0);
}

interface EditorState {
  project: Project;
  historyPast: Project[];
  historyFuture: Project[];
  selectedComponentIds: string[];
  selectedWireId: string | null;
  highlightedComponentIds: string[];
  highlightedWireIds: string[];
  tool: EditorTool;
  probePortA: string | null;
  probePortB: string | null;
  toastMessageKey: string | null;
  snapshot: SimulationSnapshot;
  userInput: UserInteractionInput;
  timingHistory: TimingSample[];

  // Worker lifecycle
  initSimulation: () => void;
  startSimulation: () => void;
  pauseSimulation: () => void;
  stepSimulation: () => void;
  resetSimulation: () => void;
  setSimSpeed: (speed: number) => void;

  // Interactive sim inputs
  setSwitchPressed: (compId: string, pressed: boolean) => void;
  toggleSwitch: (compId: string) => void;
  resetProtection: (compId: string) => void;
  tripTestProtection: (compId: string) => void;

  // Canvas & tool state
  setTool: (tool: EditorTool) => void;
  setProbePort: (portKey: string) => void;
  clearProbe: () => void;
  clearToast: () => void;
  showToast: (key: string) => void;
  setSelection: (compIds: string[], wireId?: string | null) => void;
  highlightDiagnostic: (diag: DiagnosticItem) => void;
  setGridSnap: (enabled: boolean) => void;
  setLayerFilter: (filter: LayerFilter) => void;

  // Undo/redo & project mutations
  undo: () => void;
  redo: () => void;
  addComponent: (type: string, x: number, y: number) => string | null;
  commitComponentsMove: (beforeSnapshot: Project, updates: Array<{ id: string; x: number; y: number }>) => void;
  previewMoveComponents: (updates: Array<{ id: string; x: number; y: number }>) => void;
  rotateSelected: () => void;
  mirrorSelected: () => void;
  duplicateSelected: () => void;
  deleteSelection: () => void;
  updateComponentLabel: (id: string, label: string) => void;
  updateComponentParam: (id: string, key: string, value: number | string | boolean) => void;
  addWire: (from: WireEndpoint, to: WireEndpoint, domain: Domain) => boolean;
  updateWireWaypoints: (wireId: string, waypoints: Point2D[]) => void;
  updateWireStyle: (wireId: string, style: WireStyle) => void;
  deleteWire: (wireId: string) => void;
  loadProject: (nextProject: Project) => void;
  clearCanvas: () => void;
}

const initialProject = loadInitialProject();

function syncProjectToWorker(project: Project): void {
  saveAutosave(project);
  if (workerInstance) {
    const msg: WorkerInboundMessage = { type: 'SET_PROJECT', project };
    workerInstance.postMessage(msg);
  } else if (fallbackEngine) {
    fallbackEngine.setProject(project);
  }
}

function syncInputToWorker(input: UserInteractionInput): void {
  if (workerInstance) {
    const msg: WorkerInboundMessage = { type: 'SET_INPUT', input };
    workerInstance.postMessage(msg);
  } else if (fallbackEngine) {
    fallbackEngine.setInput(input);
  }
}

export const useEditorStore = create<EditorState>((set, get) => {
  const pushAndApply = (updater: (draft: Project) => void) => {
    const current = get().project;
    const next = cloneProject(current);
    updater(next);
    set((state) => ({
      project: next,
      historyPast: [...state.historyPast.slice(-49), current],
      historyFuture: [],
    }));
    syncProjectToWorker(next);
  };

  const recordTiming = (snap: SimulationSnapshot, project: Project) => {
    if (!snap.running && snap.tickCount === 0) return;
    const cylinders: Record<string, number> = {};
    const signals: Record<string, boolean> = {};
    for (const c of project.components) {
      const def = getComponentDef(c.type);
      const st = snap.components[c.id];
      if (!def || !st) continue;
      if (def.behavior.kind === 'cylinder') {
        cylinders[c.label] = Math.round(st.pistonNorm * 100);
      } else if (
        def.behavior.kind === 'coil_driven_switch' ||
        (def.behavior.kind === 'load' && def.behavior.loadType === 'solenoid') ||
        def.behavior.kind === 'timer'
      ) {
        signals[c.label] = st.energized || st.active;
      }
    }
    set((state) => {
      const prev = state.timingHistory;
      const last = prev[prev.length - 1];
      if (last && last.timeMs === snap.simTimeMs) return state;
      const next = [...prev, { timeMs: snap.simTimeMs, cylinders, signals }];
      return { timingHistory: next.slice(-160) };
    });
  };

  return {
    project: initialProject,
    historyPast: [],
    historyFuture: [],
    selectedComponentIds: [],
    selectedWireId: null,
    highlightedComponentIds: [],
    highlightedWireIds: [],
    tool: 'select',
    probePortA: null,
    probePortB: null,
    toastMessageKey: null,
    snapshot: createFallbackSnapshot(initialProject),
    userInput: createEmptyInput(),
    timingHistory: [],

    initSimulation: () => {
      if (workerInstance || fallbackEngine) return;
      const proj = get().project;
      try {
        const w = new Worker(new URL('../sim/worker.ts', import.meta.url), {
          type: 'module',
        });
        w.onmessage = (event: MessageEvent<WorkerOutboundMessage>) => {
          if (event.data.type === 'SNAPSHOT') {
            const snap = event.data.snapshot;
            set({ snapshot: snap });
            recordTiming(snap, get().project);
          }
        };
        w.postMessage({ type: 'INIT', project: proj } satisfies WorkerInboundMessage);
        workerInstance = w;
      } catch {
        // Fallback for environments where Worker bundling is unavailable
        fallbackEngine = new SimulationEngine(proj);
        set({ snapshot: fallbackEngine.step(0) });
      }
    },

    startSimulation: () => {
      if (workerInstance) {
        workerInstance.postMessage({ type: 'START' } satisfies WorkerInboundMessage);
      } else if (fallbackEngine) {
        fallbackEngine.setRunning(true);
        if (fallbackInterval) clearInterval(fallbackInterval);
        fallbackInterval = setInterval(() => {
          if (!fallbackEngine) return;
          const spd = get().snapshot.speedMultiplier;
          const steps = Math.max(1, Math.round(5 * spd));
          let snap = fallbackEngine.getSnapshot();
          for (let i = 0; i < steps; i++) snap = fallbackEngine.step(10);
          set({ snapshot: snap });
          recordTiming(snap, get().project);
        }, 50);
      }
    },

    pauseSimulation: () => {
      if (workerInstance) {
        workerInstance.postMessage({ type: 'PAUSE' } satisfies WorkerInboundMessage);
      } else if (fallbackEngine) {
        if (fallbackInterval) {
          clearInterval(fallbackInterval);
          fallbackInterval = null;
        }
        fallbackEngine.setRunning(false);
        set({ snapshot: fallbackEngine.getSnapshot() });
      }
    },

    stepSimulation: () => {
      if (workerInstance) {
        workerInstance.postMessage({ type: 'STEP' } satisfies WorkerInboundMessage);
      } else if (fallbackEngine) {
        if (fallbackInterval) {
          clearInterval(fallbackInterval);
          fallbackInterval = null;
        }
        fallbackEngine.setRunning(false);
        const snap = fallbackEngine.step(10);
        set({ snapshot: snap });
        recordTiming(snap, get().project);
      }
    },

    resetSimulation: () => {
      const freshInput = createEmptyInput();
      set({ userInput: freshInput, timingHistory: [] });
      if (workerInstance) {
        workerInstance.postMessage({ type: 'RESET' } satisfies WorkerInboundMessage);
      } else if (fallbackEngine) {
        if (fallbackInterval) {
          clearInterval(fallbackInterval);
          fallbackInterval = null;
        }
        fallbackEngine.setRunning(false);
        set({ snapshot: fallbackEngine.reset() });
      }
    },

    setSimSpeed: (speed: number) => {
      if (workerInstance) {
        workerInstance.postMessage({ type: 'SET_SPEED', speed } satisfies WorkerInboundMessage);
      } else if (fallbackEngine) {
        fallbackEngine.setSpeed(speed);
        set({ snapshot: fallbackEngine.getSnapshot() });
      }
    },

    setSwitchPressed: (compId: string, pressed: boolean) => {
      const nextInput: UserInteractionInput = {
        ...get().userInput,
        pressedSwitches: {
          ...get().userInput.pressedSwitches,
          [compId]: pressed,
        },
      };
      set({ userInput: nextInput });
      syncInputToWorker(nextInput);
    },

    toggleSwitch: (compId: string) => {
      const curState = get().snapshot.components[compId]?.closed ?? false;
      const curToggle = get().userInput.toggledSwitches[compId];
      const nextVal = curToggle !== undefined ? !curToggle : !curState;
      const nextInput: UserInteractionInput = {
        ...get().userInput,
        toggledSwitches: {
          ...get().userInput.toggledSwitches,
          [compId]: nextVal,
        },
      };
      set({ userInput: nextInput });
      syncInputToWorker(nextInput);
    },

    resetProtection: (compId: string) => {
      const nextInput: UserInteractionInput = {
        ...get().userInput,
        resetProtections: [...get().userInput.resetProtections, compId],
      };
      set({ userInput: nextInput });
      syncInputToWorker(nextInput);
    },

    tripTestProtection: (compId: string) => {
      const nextInput: UserInteractionInput = {
        ...get().userInput,
        tripTestProtections: [...get().userInput.tripTestProtections, compId],
      };
      set({ userInput: nextInput });
      syncInputToWorker(nextInput);
    },

    setTool: (tool: EditorTool) => set({ tool }),

    setProbePort: (portKey: string) => {
      const { probePortA, probePortB } = get();
      if (!probePortA || (probePortA && probePortB)) {
        set({ probePortA: portKey, probePortB: null });
      } else if (probePortA !== portKey) {
        set({ probePortB: portKey });
      }
    },

    clearProbe: () => set({ probePortA: null, probePortB: null }),

    clearToast: () => set({ toastMessageKey: null }),

    showToast: (key: string) => set({ toastMessageKey: key }),

    setSelection: (compIds: string[], wireId: string | null = null) =>
      set({
        selectedComponentIds: compIds,
        selectedWireId: wireId,
        highlightedComponentIds: [],
        highlightedWireIds: [],
      }),

    highlightDiagnostic: (diag: DiagnosticItem) =>
      set({
        highlightedComponentIds: diag.componentIds,
        highlightedWireIds: diag.wireIds,
        selectedComponentIds: diag.componentIds.length > 0 ? [diag.componentIds[0]] : [],
        selectedWireId: diag.wireIds.length > 0 ? diag.wireIds[0] : null,
      }),

    setGridSnap: (enabled: boolean) => {
      pushAndApply((draft) => {
        draft.settings.gridSnap = enabled;
      });
    },

    setLayerFilter: (filter: LayerFilter) => {
      pushAndApply((draft) => {
        draft.settings.layerFilter = filter;
      });
    },

    undo: () => {
      const { historyPast, project, historyFuture } = get();
      if (historyPast.length === 0) return;
      const previous = historyPast[historyPast.length - 1];
      set({
        project: previous,
        historyPast: historyPast.slice(0, -1),
        historyFuture: [project, ...historyFuture],
        selectedComponentIds: [],
        selectedWireId: null,
      });
      syncProjectToWorker(previous);
    },

    redo: () => {
      const { historyFuture, project, historyPast } = get();
      if (historyFuture.length === 0) return;
      const next = historyFuture[0];
      set({
        project: next,
        historyPast: [...historyPast, project],
        historyFuture: historyFuture.slice(1),
        selectedComponentIds: [],
        selectedWireId: null,
      });
      syncProjectToWorker(next);
    },

    addComponent: (type: string, x: number, y: number) => {
      const def = getComponentDef(type);
      if (!def) return null;
      const id = `c_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      const gridSnap = get().project.settings.gridSnap;
      const sx = snapToGrid(x - def.width / 2, gridSnap);
      const sy = snapToGrid(y - def.height / 2, gridSnap);

      pushAndApply((draft) => {
        const label = generateNextLabel(def, draft.components);
        const comp: ComponentInstance = {
          id,
          type,
          x: sx,
          y: sy,
          rotation: 0,
          mirrored: false,
          label,
          params: buildDefaultParams(def),
        };
        draft.components.push(comp);
      });

      set({ selectedComponentIds: [id], selectedWireId: null });
      return id;
    },

    previewMoveComponents: (updates: Array<{ id: string; x: number; y: number }>) => {
      const map = new Map(updates.map((u) => [u.id, u]));
      set((state) => ({
        project: {
          ...state.project,
          components: state.project.components.map((c) => {
            const u = map.get(c.id);
            return u ? { ...c, x: u.x, y: u.y } : c;
          }),
        },
      }));
    },

    commitComponentsMove: (beforeSnapshot: Project, updates: Array<{ id: string; x: number; y: number }>) => {
      const map = new Map(updates.map((u) => [u.id, u]));
      const next = cloneProject(get().project);
      for (const c of next.components) {
        const u = map.get(c.id);
        if (u) {
          c.x = u.x;
          c.y = u.y;
        }
      }
      set((state) => ({
        project: next,
        historyPast: [...state.historyPast.slice(-49), beforeSnapshot],
        historyFuture: [],
      }));
      syncProjectToWorker(next);
    },

    rotateSelected: () => {
      const ids = new Set(get().selectedComponentIds);
      if (ids.size === 0) return;
      pushAndApply((draft) => {
        for (const c of draft.components) {
          if (ids.has(c.id)) {
            c.rotation = ((c.rotation + 90) % 360) as RotationDeg;
          }
        }
      });
    },

    mirrorSelected: () => {
      const ids = new Set(get().selectedComponentIds);
      if (ids.size === 0) return;
      pushAndApply((draft) => {
        for (const c of draft.components) {
          if (ids.has(c.id)) {
            c.mirrored = !c.mirrored;
          }
        }
      });
    },

    duplicateSelected: () => {
      const ids = new Set(get().selectedComponentIds);
      if (ids.size === 0) return;
      const newIds: string[] = [];
      pushAndApply((draft) => {
        for (const c of [...draft.components]) {
          if (!ids.has(c.id)) continue;
          const def = getComponentDef(c.type);
          if (!def) continue;
          const newId = `c_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
          newIds.push(newId);
          draft.components.push({
            ...c,
            id: newId,
            x: c.x + 40,
            y: c.y + 40,
            label: generateNextLabel(def, draft.components),
            params: { ...c.params },
          });
        }
      });
      if (newIds.length > 0) {
        set({ selectedComponentIds: newIds, selectedWireId: null });
      }
    },

    deleteSelection: () => {
      const { selectedComponentIds, selectedWireId } = get();
      if (selectedComponentIds.length === 0 && !selectedWireId) return;
      const idSet = new Set(selectedComponentIds);
      pushAndApply((draft) => {
        draft.components = draft.components.filter((c) => !idSet.has(c.id));
        draft.wires = draft.wires.filter(
          (w) =>
            w.id !== selectedWireId &&
            !idSet.has(w.from.componentId) &&
            !idSet.has(w.to.componentId),
        );
      });
      set({ selectedComponentIds: [], selectedWireId: null });
    },

    updateComponentLabel: (id: string, label: string) => {
      pushAndApply((draft) => {
        const comp = draft.components.find((c) => c.id === id);
        if (comp) comp.label = label;
      });
    },

    updateComponentParam: (id: string, key: string, value: number | string | boolean) => {
      pushAndApply((draft) => {
        const comp = draft.components.find((c) => c.id === id);
        if (comp) comp.params[key] = value;
      });
    },

    addWire: (from: WireEndpoint, to: WireEndpoint, domain: Domain) => {
      if (from.componentId === to.componentId && from.portId === to.portId) {
        return false;
      }
      const existing = get().project.wires.some(
        (w) =>
          (w.from.componentId === from.componentId &&
            w.from.portId === from.portId &&
            w.to.componentId === to.componentId &&
            w.to.portId === to.portId) ||
          (w.from.componentId === to.componentId &&
            w.from.portId === to.portId &&
            w.to.componentId === from.componentId &&
            w.to.portId === from.portId),
      );
      if (existing) return false;

      const wireId = `w_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      pushAndApply((draft) => {
        draft.wires.push({
          id: wireId,
          domain,
          from,
          to,
          waypoints: [],
        });
      });
      set({ selectedWireId: wireId, selectedComponentIds: [] });
      return true;
    },

    updateWireWaypoints: (wireId: string, waypoints: Point2D[]) => {
      pushAndApply((draft) => {
        const w = draft.wires.find((item) => item.id === wireId);
        if (w) w.waypoints = waypoints;
      });
    },

    updateWireStyle: (wireId: string, style: WireStyle) => {
      pushAndApply((draft) => {
        const w = draft.wires.find((item) => item.id === wireId);
        if (w) w.style = { ...w.style, ...style };
      });
    },

    deleteWire: (wireId: string) => {
      pushAndApply((draft) => {
        draft.wires = draft.wires.filter((w) => w.id !== wireId);
      });
      set({ selectedWireId: null });
    },

    loadProject: (nextProject: Project) => {
      const cloned = cloneProject(nextProject);
      const current = get().project;
      set((state) => ({
        project: cloned,
        historyPast: [...state.historyPast.slice(-49), current],
        historyFuture: [],
        selectedComponentIds: [],
        selectedWireId: null,
        highlightedComponentIds: [],
        highlightedWireIds: [],
        userInput: createEmptyInput(),
        timingHistory: [],
      }));
      syncProjectToWorker(cloned);
    },

    clearCanvas: () => {
      pushAndApply((draft) => {
        draft.components = [];
        draft.wires = [];
      });
      set({
        selectedComponentIds: [],
        selectedWireId: null,
        highlightedComponentIds: [],
        highlightedWireIds: [],
        timingHistory: [],
      });
    },
  };
});
