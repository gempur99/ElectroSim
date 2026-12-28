import { Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getComponentDef } from '../../library/registry';
import { ComponentSymbol } from '../../library/symbols/ComponentSymbol';
import {
  buildOrthogonalPath,
  getPortWorldPosition,
  makePortKey,
  pointsToSvgPolyline,
  snapToGrid,
} from '../../model/geometry';
import type { Domain, Point2D, Project } from '../../model/types';
import {
  isManualControlMethod,
  isValvePortVisible,
  resolveValveControls,
} from '../../model/valveControls';
import { useEditorStore } from '../store';

interface CircuitCanvasProps {
  svgRef: React.RefObject<SVGSVGElement | null>;
  isDark?: boolean;
  getViewportCenterRef?: React.MutableRefObject<(() => Point2D) | null>;
}

interface WireDraft {
  fromCompId: string;
  fromPortId: string;
  domain: Domain;
  startPoint: Point2D;
  cursorPoint: Point2D;
}

interface DragMoveState {
  beforeSnapshot: Project;
  startWorld: Point2D;
  initialPositions: Array<{ id: string; x: number; y: number }>;
}

interface BoxSelectState {
  start: Point2D;
  current: Point2D;
}

export function CircuitCanvas({ svgRef, isDark = false, getViewportCenterRef }: CircuitCanvasProps) {
  const { t } = useTranslation();

  const project = useEditorStore((s) => s.project);
  const snapshot = useEditorStore((s) => s.snapshot);
  const selectedIds = useEditorStore((s) => s.selectedComponentIds);
  const selectedWireId = useEditorStore((s) => s.selectedWireId);
  const highlightedCompIds = useEditorStore((s) => s.highlightedComponentIds);
  const highlightedWireIds = useEditorStore((s) => s.highlightedWireIds);
  const tool = useEditorStore((s) => s.tool);
  const probePortA = useEditorStore((s) => s.probePortA);
  const probePortB = useEditorStore((s) => s.probePortB);
  const userInput = useEditorStore((s) => s.userInput);

  const setSelection = useEditorStore((s) => s.setSelection);
  const addComponent = useEditorStore((s) => s.addComponent);
  const previewMoveComponents = useEditorStore((s) => s.previewMoveComponents);
  const commitComponentsMove = useEditorStore((s) => s.commitComponentsMove);
  const addWire = useEditorStore((s) => s.addWire);
  const updateWireWaypoints = useEditorStore((s) => s.updateWireWaypoints);
  const showToast = useEditorStore((s) => s.showToast);
  const setProbePort = useEditorStore((s) => s.setProbePort);
  const setSwitchPressed = useEditorStore((s) => s.setSwitchPressed);
  const toggleSwitch = useEditorStore((s) => s.toggleSwitch);

  const [pan, setPan] = useState<Point2D>({ x: 40, y: 30 });
  const [zoom, setZoom] = useState(1);
  const [isPanning, setIsPanning] = useState(false);
  const panOriginRef = useRef<{
    mouse: Point2D;
    pan: Point2D;
    moved: boolean;
    clearWireOnTap: boolean;
  } | null>(null);
  const activePointersRef = useRef<Map<number, Point2D>>(new Map());
  const pinchRef = useRef<{
    dist: number;
    midClient: Point2D;
    startZoom: number;
    startPan: Point2D;
  } | null>(null);

  const [wireDraft, setWireDraft] = useState<WireDraft | null>(null);
  const [dragMove, setDragMove] = useState<DragMoveState | null>(null);
  const [boxSelect, setBoxSelect] = useState<BoxSelectState | null>(null);
  const [draggingWaypoint, setDraggingWaypoint] = useState<{
    wireId: string;
    index: number;
  } | null>(null);

  const clientToWorld = useCallback(
    (clientX: number, clientY: number): Point2D => {
      const svg = svgRef.current;
      if (!svg) return { x: 0, y: 0 };
      const rect = svg.getBoundingClientRect();
      return {
        x: (clientX - rect.left - pan.x) / zoom,
        y: (clientY - rect.top - pan.y) / zoom,
      };
    },
    [pan, zoom, svgRef],
  );

  useEffect(() => {
    if (!getViewportCenterRef) return;
    getViewportCenterRef.current = () => {
      const svg = svgRef.current;
      if (!svg) return { x: 260, y: 220 };
      const rect = svg.getBoundingClientRect();
      return {
        x: Math.round(((rect.width / 2 - pan.x) / zoom) / 20) * 20,
        y: Math.round(((rect.height / 2 - pan.y) / zoom) / 20) * 20,
      };
    };
    return () => {
      getViewportCenterRef.current = null;
    };
  }, [getViewportCenterRef, pan, zoom, svgRef]);

  const captureSvgPointer = (pointerId: number) => {
    try {
      svgRef.current?.setPointerCapture(pointerId);
    } catch {
      // Ignore environments that reject pointer capture
    }
  };

  const releaseSvgPointer = (pointerId: number) => {
    try {
      if (svgRef.current?.hasPointerCapture(pointerId)) {
        svgRef.current.releasePointerCapture(pointerId);
      }
    } catch {
      // Ignore
    }
  };

  const startPinchIfNeeded = () => {
    if (activePointersRef.current.size < 2) return false;
    const pts = Array.from(activePointersRef.current.values());
    const p1 = pts[0];
    const p2 = pts[1];
    pinchRef.current = {
      dist: Math.max(10, Math.hypot(p2.x - p1.x, p2.y - p1.y)),
      midClient: { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 },
      startZoom: zoom,
      startPan: { ...pan },
    };
    setIsPanning(false);
    panOriginRef.current = null;
    setBoxSelect(null);
    setDraggingWaypoint(null);
    if (dragMove) {
      previewMoveComponents(dragMove.initialPositions);
      setDragMove(null);
    }
    return true;
  };

  // Count wires per port to render junction dots
  const portConnectionCounts = new Map<string, number>();
  for (const w of project.wires) {
    const k1 = makePortKey(w.from.componentId, w.from.portId);
    const k2 = makePortKey(w.to.componentId, w.to.portId);
    portConnectionCounts.set(k1, (portConnectionCounts.get(k1) ?? 0) + 1);
    portConnectionCounts.set(k2, (portConnectionCounts.get(k2) ?? 0) + 1);
  }

  const handleDrop = (e: React.DragEvent<SVGSVGElement>) => {
    e.preventDefault();
    const type = e.dataTransfer.getData('application/elektrosim-component');
    if (!type) return;
    const world = clientToWorld(e.clientX, e.clientY);
    addComponent(type, world.x, world.y);
  };

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointersRef.current.size >= 2) {
      captureSvgPointer(e.pointerId);
      startPinchIfNeeded();
      return;
    }

    const isPanGesture =
      e.button === 1 ||
      (e.button === 0 && e.altKey) ||
      (e.pointerType === 'touch' && e.target === svgRef.current);

    if (isPanGesture) {
      setIsPanning(true);
      panOriginRef.current = {
        mouse: { x: e.clientX, y: e.clientY },
        pan: { ...pan },
        moved: false,
        clearWireOnTap: Boolean(wireDraft),
      };
      captureSvgPointer(e.pointerId);
      return;
    }

    if ((e.pointerType !== 'mouse' || e.button === 0) && e.target === svgRef.current) {
      if (wireDraft) {
        setWireDraft(null);
        return;
      }
      const world = clientToWorld(e.clientX, e.clientY);
      setBoxSelect({ start: world, current: world });
      setSelection([], null);
      captureSvgPointer(e.pointerId);
    }
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (pinchRef.current && activePointersRef.current.size >= 2) {
      const pts = Array.from(activePointersRef.current.values());
      const p1 = pts[0];
      const p2 = pts[1];
      const curDist = Math.max(10, Math.hypot(p2.x - p1.x, p2.y - p1.y));
      const curMid = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
      const svg = svgRef.current;
      const rect = svg?.getBoundingClientRect();
      const ox = rect ? rect.left : 0;
      const oy = rect ? rect.top : 0;
      const nextZoom = Math.max(
        0.35,
        Math.min(2.5, pinchRef.current.startZoom * (curDist / pinchRef.current.dist)),
      );
      const worldMidX =
        (pinchRef.current.midClient.x - ox - pinchRef.current.startPan.x) /
        pinchRef.current.startZoom;
      const worldMidY =
        (pinchRef.current.midClient.y - oy - pinchRef.current.startPan.y) /
        pinchRef.current.startZoom;
      setZoom(nextZoom);
      setPan({
        x: curMid.x - ox - worldMidX * nextZoom,
        y: curMid.y - oy - worldMidY * nextZoom,
      });
      return;
    }

    if (isPanning && panOriginRef.current) {
      const dx = e.clientX - panOriginRef.current.mouse.x;
      const dy = e.clientY - panOriginRef.current.mouse.y;
      if (Math.hypot(dx, dy) > 4) {
        panOriginRef.current.moved = true;
      }
      setPan({
        x: panOriginRef.current.pan.x + dx,
        y: panOriginRef.current.pan.y + dy,
      });
      return;
    }

    const world = clientToWorld(e.clientX, e.clientY);

    if (wireDraft && e.pointerType === 'mouse') {
      setWireDraft({ ...wireDraft, cursorPoint: world });
      return;
    }

    if (dragMove) {
      const dx = world.x - dragMove.startWorld.x;
      const dy = world.y - dragMove.startWorld.y;
      const snap = project.settings.gridSnap;
      previewMoveComponents(
        dragMove.initialPositions.map((init) => ({
          id: init.id,
          x: snapToGrid(init.x + dx, snap),
          y: snapToGrid(init.y + dy, snap),
        })),
      );
      return;
    }

    if (draggingWaypoint) {
      const w = project.wires.find((item) => item.id === draggingWaypoint.wireId);
      if (w) {
        const snap = project.settings.gridSnap;
        const nextWp = [...w.waypoints];
        nextWp[draggingWaypoint.index] = {
          x: snapToGrid(world.x, snap),
          y: snapToGrid(world.y, snap),
        };
        updateWireWaypoints(w.id, nextWp);
      }
      return;
    }

    if (boxSelect) {
      setBoxSelect({ ...boxSelect, current: world });
    }
  };

  const finishPointerInteraction = (
    e: React.PointerEvent<SVGSVGElement>,
    cancelled: boolean,
  ) => {
    activePointersRef.current.delete(e.pointerId);
    releaseSvgPointer(e.pointerId);

    if (pinchRef.current) {
      if (activePointersRef.current.size < 2) {
        pinchRef.current = null;
      }
      return;
    }

    if (isPanning) {
      const origin = panOriginRef.current;
      setIsPanning(false);
      panOriginRef.current = null;
      if (!cancelled && origin && !origin.moved) {
        if (origin.clearWireOnTap) {
          setWireDraft(null);
        } else {
          setSelection([], null);
        }
      }
      return;
    }

    if (dragMove) {
      if (cancelled) {
        previewMoveComponents(dragMove.initialPositions);
        setDragMove(null);
        return;
      }
      const world = clientToWorld(e.clientX, e.clientY);
      const dx = world.x - dragMove.startWorld.x;
      const dy = world.y - dragMove.startWorld.y;
      const snap = project.settings.gridSnap;
      const updates = dragMove.initialPositions.map((init) => ({
        id: init.id,
        x: snapToGrid(init.x + dx, snap),
        y: snapToGrid(init.y + dy, snap),
      }));
      const changed = updates.some((u, idx) => {
        const init = dragMove.initialPositions[idx];
        return u.x !== init.x || u.y !== init.y;
      });
      if (changed || Math.abs(dx) > 2 || Math.abs(dy) > 2) {
        commitComponentsMove(dragMove.beforeSnapshot, updates);
      }
      setDragMove(null);
      return;
    }

    if (draggingWaypoint) {
      setDraggingWaypoint(null);
      return;
    }

    if (boxSelect) {
      if (!cancelled) {
        const minX = Math.min(boxSelect.start.x, boxSelect.current.x);
        const maxX = Math.max(boxSelect.start.x, boxSelect.current.x);
        const minY = Math.min(boxSelect.start.y, boxSelect.current.y);
        const maxY = Math.max(boxSelect.start.y, boxSelect.current.y);
        if (maxX - minX > 8 || maxY - minY > 8) {
          const inside = project.components
            .filter((c) => {
              const def = getComponentDef(c.type);
              if (!def) return false;
              const cx = c.x + def.width / 2;
              const cy = c.y + def.height / 2;
              return cx >= minX && cx <= maxX && cy >= minY && cy <= maxY;
            })
            .map((c) => c.id);
          setSelection(inside, null);
        }
      }
      setBoxSelect(null);
    }
  };

  const handleSvgPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    finishPointerInteraction(e, false);
  };

  const handleSvgPointerCancel = (e: React.PointerEvent<SVGSVGElement>) => {
    finishPointerInteraction(e, true);
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    const factor = e.deltaY < 0 ? 1.1 : 0.9;
    const nextZoom = Math.max(0.35, Math.min(2.5, zoom * factor));
    const svg = svgRef.current;
    if (svg) {
      const rect = svg.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      setPan({
        x: mx - ((mx - pan.x) / zoom) * nextZoom,
        y: my - ((my - pan.y) / zoom) * nextZoom,
      });
    }
    setZoom(nextZoom);
  };

  const handleFitView = () => {
    if (project.components.length === 0) {
      setPan({ x: 40, y: 30 });
      setZoom(1);
      return;
    }
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const c of project.components) {
      const def = getComponentDef(c.type);
      if (!def) continue;
      minX = Math.min(minX, c.x);
      minY = Math.min(minY, c.y);
      maxX = Math.max(maxX, c.x + def.width);
      maxY = Math.max(maxY, c.y + def.height);
    }
    const svg = svgRef.current;
    const vw = svg?.clientWidth ?? 800;
    const vh = svg?.clientHeight ?? 600;
    const contentW = Math.max(200, maxX - minX + 120);
    const contentH = Math.max(200, maxY - minY + 120);
    const fitZ = Math.max(0.4, Math.min(1.25, Math.min(vw / contentW, vh / contentH)));
    setZoom(fitZ);
    setPan({
      x: vw / 2 - ((minX + maxX) / 2) * fitZ,
      y: vh / 2 - ((minY + maxY) / 2) * fitZ,
    });
  };

  const handlePortClick = (
    e: React.MouseEvent,
    compId: string,
    portId: string,
    domain: Domain,
    worldPos: Point2D,
  ) => {
    e.stopPropagation();
    if (tool === 'probe') {
      setProbePort(makePortKey(compId, portId));
      return;
    }

    if (!wireDraft) {
      setWireDraft({
        fromCompId: compId,
        fromPortId: portId,
        domain,
        startPoint: worldPos,
        cursorPoint: worldPos,
      });
    } else {
      if (wireDraft.fromCompId === compId && wireDraft.fromPortId === portId) {
        setWireDraft(null);
        return;
      }
      if (wireDraft.domain !== domain) {
        showToast('editor.crossDomainBlocked');
        setWireDraft(null);
        return;
      }
      addWire(
        { componentId: wireDraft.fromCompId, portId: wireDraft.fromPortId },
        { componentId: compId, portId },
        domain,
      );
      setWireDraft(null);
    }
  };

  const layerFilter = project.settings.layerFilter;
  const showElectric = layerFilter === 'all' || layerFilter === 'electric';
  const showPneumatic = layerFilter === 'all' || layerFilter === 'pneumatic';

  return (
    <div className="relative h-full w-full min-h-0 min-w-0 flex-1 overflow-hidden bg-slate-50 transition-colors dark:bg-slate-950">
      <svg
        ref={svgRef}
        style={{ touchAction: 'none' }}
        className="h-full w-full touch-none cursor-crosshair select-none"
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        onPointerDown={handleSvgPointerDown}
        onPointerMove={handleSvgPointerMove}
        onPointerUp={handleSvgPointerUp}
        onPointerCancel={handleSvgPointerCancel}
        onWheel={handleWheel}
      >
        <defs>
          <pattern
            id="elektrosim-grid"
            width={20 * zoom}
            height={20 * zoom}
            patternUnits="userSpaceOnUse"
            x={pan.x}
            y={pan.y}
          >
            <circle cx={1} cy={1} r={0.9} fill={isDark ? '#334155' : '#cbd5e1'} />
          </pattern>
        </defs>

        <rect width="100%" height="100%" fill="url(#elektrosim-grid)" pointerEvents="none" />

        <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
          {/* WIRES & HOSES */}
          {project.wires.map((wire) => {
            if (wire.domain === 'electric' && !showElectric) return null;
            if (wire.domain === 'pneumatic' && !showPneumatic) return null;

            const cFrom = project.components.find((c) => c.id === wire.from.componentId);
            const cTo = project.components.find((c) => c.id === wire.to.componentId);
            const dFrom = cFrom ? getComponentDef(cFrom.type) : undefined;
            const dTo = cTo ? getComponentDef(cTo.type) : undefined;
            if (!cFrom || !cTo || !dFrom || !dTo) return null;

            const pStart = getPortWorldPosition(cFrom, dFrom, wire.from.portId);
            const pEnd = getPortWorldPosition(cTo, dTo, wire.to.portId);
            if (!pStart || !pEnd) return null;

            const pts = buildOrthogonalPath(pStart, pEnd, wire.waypoints);
            const poly = pointsToSvgPolyline(pts);
            const wState = snapshot.wires[wire.id];
            const isSelected = selectedWireId === wire.id;
            const isHighlighted = highlightedWireIds.includes(wire.id);

            let strokeColor =
              wire.style?.color ??
              (wire.domain === 'pneumatic'
                ? isDark
                  ? '#7dd3fc'
                  : '#64748b'
                : isDark
                  ? '#94a3b8'
                  : '#475569');
            let strokeWidth = wire.domain === 'pneumatic' ? 3 : 2;
            if (wState?.faulted) {
              strokeColor = '#dc2626';
              strokeWidth = 3.2;
            } else if (wire.domain === 'electric' && wState?.energized) {
              strokeColor = wire.style?.color ?? '#d97706';
              strokeWidth = 2.6;
            } else if (wire.domain === 'pneumatic' && (wState?.pressureBar ?? 0) > 1.5) {
              strokeColor = '#0284c7';
              strokeWidth = 3.4;
            } else if (wire.domain === 'pneumatic' && (wState?.pressureBar ?? 0) > 0.2) {
              strokeColor = '#38bdf8';
              strokeWidth = 3;
            }

            const midPt = pts[Math.floor(pts.length / 2)];

            return (
              <g key={wire.id}>
                {/* Wide invisible hit target */}
                <polyline
                  points={poly}
                  fill="none"
                  stroke="transparent"
                  strokeWidth={14}
                  className="cursor-pointer"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (tool === 'probe') {
                      setProbePort(makePortKey(wire.from.componentId, wire.from.portId));
                      return;
                    }
                    setSelection([], wire.id);
                  }}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    const wPos = clientToWorld(e.clientX, e.clientY);
                    const snap = project.settings.gridSnap;
                    updateWireWaypoints(wire.id, [
                      ...wire.waypoints,
                      { x: snapToGrid(wPos.x, snap), y: snapToGrid(wPos.y, snap) },
                    ]);
                  }}
                />
                {(isSelected || isHighlighted) && (
                  <polyline
                    points={poly}
                    fill="none"
                    stroke={isHighlighted ? '#ef4444' : '#0284c7'}
                    strokeWidth={strokeWidth + 4}
                    strokeOpacity={0.28}
                    pointerEvents="none"
                  />
                )}
                <polyline
                  points={poly}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pointerEvents="none"
                />
                {/* Flow animation overlay when energized/pressurized */}
                {((wire.domain === 'electric' && wState?.energized) ||
                  (wire.domain === 'pneumatic' && (wState?.pressureBar ?? 0) > 0.5)) && (
                  <polyline
                    points={poly}
                    fill="none"
                    stroke="#ffffff"
                    strokeOpacity={0.55}
                    strokeWidth={1.2}
                    strokeDasharray="4 8"
                    className="animate-flow"
                    pointerEvents="none"
                  />
                )}
                {/* Draggable waypoint handles when wire is selected */}
                {isSelected &&
                  wire.waypoints.map((wp, idx) => (
                    <circle
                      key={idx}
                      cx={wp.x}
                      cy={wp.y}
                      r={7}
                      fill="#0284c7"
                      stroke="#ffffff"
                      strokeWidth={1.5}
                      className="cursor-move"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
                        setDraggingWaypoint({ wireId: wire.id, index: idx });
                        captureSvgPointer(e.pointerId);
                      }}
                    />
                  ))}
                {isSelected && wire.waypoints.length === 0 && (
                  <circle
                    cx={midPt.x}
                    cy={midPt.y}
                    r={6}
                    fill="#ffffff"
                    stroke="#0284c7"
                    strokeWidth={1.5}
                    className="cursor-pointer"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
                      const snap = project.settings.gridSnap;
                      updateWireWaypoints(wire.id, [
                        { x: snapToGrid(midPt.x, snap), y: snapToGrid(midPt.y, snap) },
                      ]);
                      setDraggingWaypoint({ wireId: wire.id, index: 0 });
                      captureSvgPointer(e.pointerId);
                    }}
                  />
                )}
              </g>
            );
          })}

          {/* WIRE DRAFT PREVIEW */}
          {wireDraft && (
            <polyline
              points={pointsToSvgPolyline(
                buildOrthogonalPath(wireDraft.startPoint, wireDraft.cursorPoint, []),
              )}
              fill="none"
              stroke={wireDraft.domain === 'pneumatic' ? '#0284c7' : '#d97706'}
              strokeWidth={2}
              strokeDasharray="5 4"
              pointerEvents="none"
            />
          )}

          {/* COMPONENTS */}
          {project.components.map((comp) => {
            const def = getComponentDef(comp.type);
            if (!def) return null;
            if (def.domain === 'electric' && !showElectric) return null;
            if (def.domain === 'pneumatic' && !showPneumatic) return null;

            const isSelected = selectedIds.includes(comp.id);
            const isHighlighted = highlightedCompIds.includes(comp.id);
            const runtime = snapshot.components[comp.id];

            const isSwitchInteractive =
              def.behavior.kind === 'manual_switch' || def.behavior.kind === 'protection';
            const isSwitchMomentary =
              def.behavior.kind === 'manual_switch' && def.behavior.momentary;

            const valveControls =
              def.behavior.kind === 'directional_valve' ? resolveValveControls(comp, def) : null;
            const leftValveManual =
              valveControls && isManualControlMethod(valveControls.left)
                ? {
                    side: 'left' as const,
                    inputKey: comp.id,
                    momentary: valveControls.left === 'manual_button',
                    active:
                      valveControls.left === 'manual_button'
                        ? Boolean(userInput.pressedSwitches[comp.id])
                        : Boolean(userInput.toggledSwitches[comp.id] ?? runtime?.spoolPosition === 1),
                  }
                : null;
            const rightValveManual =
              valveControls && isManualControlMethod(valveControls.right)
                ? {
                    side: 'right' as const,
                    inputKey: `${comp.id}:right`,
                    momentary: valveControls.right === 'manual_button',
                    active:
                      valveControls.right === 'manual_button'
                        ? Boolean(userInput.pressedSwitches[`${comp.id}:right`])
                        : Boolean(userInput.toggledSwitches[`${comp.id}:right`]),
                  }
                : null;

            const cx = def.width / 2;
            const cy = def.height / 2;
            const transform = [
              `translate(${comp.x}, ${comp.y})`,
              `rotate(${comp.rotation}, ${cx}, ${cy})`,
              comp.mirrored ? `translate(${def.width}, 0) scale(-1, 1)` : '',
            ]
              .filter(Boolean)
              .join(' ');

            return (
              <g key={comp.id}>
                <g
                  transform={transform}
                  className="cursor-grab active:cursor-grabbing"
                  onPointerDown={(e) => {
                    if ((e.pointerType === 'mouse' && e.button !== 0) || tool === 'probe') return;
                    e.stopPropagation();

                    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
                    if (activePointersRef.current.size >= 2) {
                      captureSvgPointer(e.pointerId);
                      startPinchIfNeeded();
                      return;
                    }

                    const alreadySelected = selectedIds.includes(comp.id);
                    const nextSel = e.shiftKey
                      ? alreadySelected
                        ? selectedIds.filter((id) => id !== comp.id)
                        : [...selectedIds, comp.id]
                      : alreadySelected
                        ? selectedIds
                        : [comp.id];
                    setSelection(nextSel, null);

                    const world = clientToWorld(e.clientX, e.clientY);
                    setDragMove({
                      beforeSnapshot: JSON.parse(JSON.stringify(project)) as Project,
                      startWorld: world,
                      initialPositions: project.components
                        .filter((item) => nextSel.includes(item.id))
                        .map((item) => ({ id: item.id, x: item.x, y: item.y })),
                    });
                    captureSvgPointer(e.pointerId);
                  }}
                >
                  {/* Full bounding-box hit target so touch dragging works anywhere on the component */}
                  <rect x={0} y={0} width={def.width} height={def.height} fill="transparent" />
                  {(isSelected || isHighlighted) && (
                    <rect
                      x={-4}
                      y={-4}
                      width={def.width + 8}
                      height={def.height + 8}
                      rx={6}
                      fill="none"
                      stroke={isHighlighted ? '#dc2626' : '#0284c7'}
                      strokeWidth={1.8}
                      strokeDasharray={isHighlighted ? '4 2' : undefined}
                    />
                  )}
                  <g className="circuit-symbol-layer">
                    <ComponentSymbol def={def} instance={comp} runtime={runtime} />
                  </g>
                </g>

                {/* Component Label (always upright) */}
                <text
                  x={comp.x - 4}
                  y={comp.y + 12}
                  textAnchor="end"
                  fontSize={10.5}
                  fontWeight={600}
                  fill={isDark ? '#e2e8f0' : '#0f172a'}
                  fontFamily="var(--font-mono)"
                  pointerEvents="none"
                >
                  {def.behavior.kind === 'linked_contact'
                    ? String(comp.params[def.behavior.targetCoilParam] ?? comp.label)
                    : comp.label}
                </text>

                {/* Interactive Switch/Button Actuation Badge during simulation */}
                {isSwitchInteractive && (
                  <g
                    transform={`translate(${comp.x + def.width + 4}, ${comp.y + def.height / 2 - 11})`}
                    className="cursor-pointer"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      try {
                        e.currentTarget.setPointerCapture(e.pointerId);
                      } catch {
                        // Ignore
                      }
                      if (isSwitchMomentary) {
                        setSwitchPressed(comp.id, true);
                      } else {
                        toggleSwitch(comp.id);
                      }
                    }}
                    onPointerUp={(e) => {
                      e.stopPropagation();
                      if (isSwitchMomentary) {
                        setSwitchPressed(comp.id, false);
                      }
                    }}
                    onPointerCancel={(e) => {
                      e.stopPropagation();
                      if (isSwitchMomentary) {
                        setSwitchPressed(comp.id, false);
                      }
                    }}
                  >
                    <rect
                      width={36}
                      height={24}
                      rx={4}
                      fill={runtime?.closed ? '#0284c7' : isDark ? '#1e293b' : '#ffffff'}
                      stroke={isDark ? '#475569' : '#cbd5e1'}
                      strokeWidth={1.2}
                    />
                    <text
                      x={18}
                      y={15}
                      textAnchor="middle"
                      fontSize={9}
                      fontWeight={700}
                      fill={runtime?.closed ? '#ffffff' : isDark ? '#e2e8f0' : '#334155'}
                      fontFamily="var(--font-mono)"
                    >
                      {isSwitchMomentary ? 'PUSH' : runtime?.closed ? 'ON' : 'OFF'}
                    </text>
                  </g>
                )}

                {/* Interactive Left/Right Manual & Roller Badges for Configurable KKA */}
                {[leftValveManual, rightValveManual]
                  .filter((item): item is NonNullable<typeof item> => item !== null)
                  .map((badge) => {
                    const bx = badge.side === 'left' ? comp.x - 42 : comp.x + def.width + 6;
                    const by = badge.side === 'left' ? comp.y + def.height / 2 - 6 : comp.y + def.height / 2 - 12;
                    return (
                      <g
                        key={badge.side}
                        transform={`translate(${bx}, ${by})`}
                        className="cursor-pointer"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          try {
                            e.currentTarget.setPointerCapture(e.pointerId);
                          } catch {
                            // Ignore
                          }
                          if (badge.momentary) {
                            setSwitchPressed(badge.inputKey, true);
                          } else {
                            toggleSwitch(badge.inputKey);
                          }
                        }}
                        onPointerUp={(e) => {
                          e.stopPropagation();
                          if (badge.momentary) {
                            setSwitchPressed(badge.inputKey, false);
                          }
                        }}
                        onPointerCancel={(e) => {
                          e.stopPropagation();
                          if (badge.momentary) {
                            setSwitchPressed(badge.inputKey, false);
                          }
                        }}
                      >
                        <rect
                          width={36}
                          height={24}
                          rx={4}
                          fill={badge.active ? '#0284c7' : isDark ? '#1e293b' : '#ffffff'}
                          stroke={isDark ? '#475569' : '#cbd5e1'}
                          strokeWidth={1.2}
                        />
                        <text
                          x={18}
                          y={15}
                          textAnchor="middle"
                          fontSize={9}
                          fontWeight={700}
                          fill={badge.active ? '#ffffff' : isDark ? '#e2e8f0' : '#334155'}
                          fontFamily="var(--font-mono)"
                        >
                          {badge.momentary ? 'PUSH' : badge.active ? 'ON' : 'OFF'}
                        </text>
                      </g>
                    );
                  })}

                {/* PORTS (rendered upright in world coords so text stays readable) */}
                {def.ports
                  .filter((port) => isValvePortVisible(port.id, comp, def))
                  .map((port) => {
                  const pos = getPortWorldPosition(comp, def, port.id);
                  if (!pos) return null;
                  const key = makePortKey(comp.id, port.id);
                  const connCount = portConnectionCounts.get(key) ?? 0;
                  const pRuntime = snapshot.ports[key];
                  const isProbeSelected = probePortA === key || probePortB === key;
                  const isDraftSource =
                    wireDraft?.fromCompId === comp.id && wireDraft.fromPortId === port.id;

                  return (
                    <g
                      key={key}
                      transform={`translate(${pos.x}, ${pos.y})`}
                      className="cursor-pointer"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                      }}
                      onClick={(e) => handlePortClick(e, comp.id, port.id, port.domain, pos)}
                    >
                      <circle r={11} fill="transparent" />
                      <circle
                        r={isDraftSource || isProbeSelected ? 5.5 : connCount >= 2 ? 4.2 : 3.5}
                        fill={
                          isProbeSelected
                            ? '#0284c7'
                            : isDraftSource
                              ? '#d97706'
                              : pRuntime?.energized
                                ? '#f59e0b'
                                : (pRuntime?.pressureBar ?? 0) > 1
                                  ? '#0284c7'
                                  : port.domain === 'pneumatic'
                                    ? isDark
                                      ? '#0c4a6e'
                                      : '#e0f2fe'
                                    : isDark
                                      ? '#1e293b'
                                      : '#ffffff'
                        }
                        stroke={
                          port.domain === 'pneumatic'
                            ? isDark
                              ? '#38bdf8'
                              : '#0284c7'
                            : isDark
                              ? '#cbd5e1'
                              : '#334155'
                        }
                        strokeWidth={1.5}
                      />
                      <text
                        x={6}
                        y={-5}
                        fontSize={8.5}
                        fontWeight={500}
                        fill={isDark ? '#cbd5e1' : '#475569'}
                        fontFamily="var(--font-mono)"
                        pointerEvents="none"
                      >
                        {port.label}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          })}

          {/* BOX SELECT RECTANGLE */}
          {boxSelect && (
            <rect
              x={Math.min(boxSelect.start.x, boxSelect.current.x)}
              y={Math.min(boxSelect.start.y, boxSelect.current.y)}
              width={Math.abs(boxSelect.current.x - boxSelect.start.x)}
              height={Math.abs(boxSelect.current.y - boxSelect.start.y)}
              fill="#0284c7"
              fillOpacity={0.08}
              stroke="#0284c7"
              strokeWidth={1}
              strokeDasharray="4 2"
              pointerEvents="none"
            />
          )}
        </g>
      </svg>

      {/* Bottom-left compact zoom controls */}
      <div className="absolute bottom-3 left-3 z-10 flex max-w-[calc(100%-1.5rem)] items-center gap-0.5 rounded-md border border-slate-200 bg-white/95 p-0.5 shadow-xs transition-colors sm:gap-1 sm:p-1 dark:border-slate-700 dark:bg-slate-900/95">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(0.35, z * 0.85))}
          className="rounded p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          title="Zoom Out"
          aria-label="Zoom Out"
        >
          <ZoomOut className="h-3.5 w-3.5" />
        </button>
        <span className="min-w-[40px] text-center font-mono text-[11px] tabular-nums text-slate-700 sm:min-w-[44px] sm:text-xs dark:text-slate-200">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(2.5, z * 1.15))}
          className="rounded p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          title="Zoom In"
          aria-label="Zoom In"
        >
          <ZoomIn className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={handleFitView}
          className="rounded p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          title={t('app.zoomFit')}
          aria-label={t('app.zoomFit')}
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
