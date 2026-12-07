import { getComponentDef } from '../library/registry';
import { makePortKey } from '../model/geometry';
import type {
  ComponentRuntimeState,
  PortRuntimeState,
  Project,
  SimulationSnapshot,
  UserInteractionInput,
  WireRuntimeState,
} from '../model/types';
import {
  createInitialElectricalState,
  solveElectricalStep,
  type ElectricalComponentInternalState,
  type ElectricalSolveOutput,
} from './electrical/solveElectrical';
import { detectFaults } from './faults/detectFaults';
import { buildNetlist, type NetlistResult } from './netlist/buildNetlist';
import {
  createInitialPneumaticState,
  solvePneumaticStep,
  type PneumaticComponentInternalState,
  type PneumaticSolveOutput,
} from './pneumatic/solvePneumatic';

export const DEFAULT_DT_MS = 10;

export function createEmptyInput(): UserInteractionInput {
  return {
    pressedSwitches: {},
    toggledSwitches: {},
    selectorPositions: {},
    resetProtections: [],
    tripTestProtections: [],
  };
}

export class SimulationEngine {
  private project: Project;
  private netlist: NetlistResult;
  private elecStates: Record<string, ElectricalComponentInternalState> = {};
  private pneuStates: Record<string, PneumaticComponentInternalState> = {};
  private lastElecOutput: ElectricalSolveOutput | null = null;
  private lastPneuOutput: PneumaticSolveOutput | null = null;
  private tickCount = 0;
  private simTimeMs = 0;
  private running = false;
  private speedMultiplier = 1;
  private input: UserInteractionInput = createEmptyInput();

  constructor(project: Project) {
    this.project = project;
    this.netlist = buildNetlist(project);
    this.initStates();
  }

  private initStates(): void {
    const nextElec: Record<string, ElectricalComponentInternalState> = {};
    const nextPneu: Record<string, PneumaticComponentInternalState> = {};
    for (const comp of this.project.components) {
      nextElec[comp.id] = this.elecStates[comp.id] ?? createInitialElectricalState(comp);
      nextPneu[comp.id] = this.pneuStates[comp.id] ?? createInitialPneumaticState(comp);
    }
    this.elecStates = nextElec;
    this.pneuStates = nextPneu;
  }

  public setProject(project: Project): void {
    this.project = project;
    this.netlist = buildNetlist(project);
    this.initStates();
  }

  public setInput(input: UserInteractionInput): void {
    this.input = input;
  }

  public setRunning(running: boolean): void {
    this.running = running;
  }

  public setSpeed(speed: number): void {
    this.speedMultiplier = Math.max(0.1, Math.min(10, speed));
  }

  public reset(): SimulationSnapshot {
    this.elecStates = {};
    this.pneuStates = {};
    this.lastElecOutput = null;
    this.lastPneuOutput = null;
    this.tickCount = 0;
    this.simTimeMs = 0;
    this.input = createEmptyInput();
    this.initStates();
    // Run one zero-time evaluation step to populate initial voltages/pressures
    return this.step(0);
  }

  private computeSensorStates(): Record<string, boolean> {
    const result: Record<string, boolean> = {};
    const cylinderPosByLabel = new Map<string, number>();
    const coilEnergizedByLabel = new Map<string, boolean>();
    const normalizeAddr = (raw: string): string => raw.trim().toUpperCase();

    for (const comp of this.project.components) {
      const def = getComponentDef(comp.type);
      if (!def) continue;
      if (def.behavior.kind === 'cylinder') {
        const st = this.pneuStates[comp.id];
        cylinderPosByLabel.set(comp.label.trim(), st ? st.pistonNorm : 0);
      } else if (def.behavior.kind === 'coil_driven_switch') {
        const st = this.elecStates[comp.id];
        const addr = normalizeAddr(comp.label);
        if (addr && st?.ownCoilEnergized) {
          coilEnergizedByLabel.set(addr, true);
        }
      } else if (def.behavior.kind === 'timer') {
        const st = this.elecStates[comp.id];
        const addr = normalizeAddr(comp.label);
        if (addr && st?.timerActive) {
          coilEnergizedByLabel.set(addr, true);
        }
      } else if (def.behavior.kind === 'protection') {
        const st = this.elecStates[comp.id];
        const addr = normalizeAddr(comp.label);
        if (addr && st?.tripped) {
          coilEnergizedByLabel.set(addr, true);
        }
      }
    }

    for (const comp of this.project.components) {
      const def = getComponentDef(comp.type);
      if (!def) continue;

      if (def.behavior.kind === 'linked_contact') {
        const target = normalizeAddr(String(comp.params[def.behavior.targetCoilParam] ?? 'K1'));
        result[comp.id] = Boolean(target && coilEnergizedByLabel.get(target));
        continue;
      }

      if (def.behavior.kind === 'coil_driven_switch' && def.behavior.contacts.length > 0) {
        const aNet = this.netlist.electricPortToNet[makePortKey(comp.id, def.behavior.coil.a)];
        const bNet = this.netlist.electricPortToNet[makePortKey(comp.id, def.behavior.coil.b)];
        const hasCoilWiring =
          (aNet ? (this.netlist.electricNetWires[aNet]?.length ?? 0) > 0 : false) ||
          (bNet ? (this.netlist.electricNetWires[bNet]?.length ?? 0) > 0 : false);
        if (!hasCoilWiring) {
          const addr = normalizeAddr(comp.label);
          result[comp.id] = Boolean(addr && coilEnergizedByLabel.get(addr));
        }
        continue;
      }

      if (def.behavior.kind !== 'sensor') continue;
      const bh = def.behavior;

      if (bh.sensorType === 'pressure_switch' && bh.pneumaticPort) {
        const netId = this.netlist.pneumaticPortToNet[makePortKey(comp.id, bh.pneumaticPort)];
        const pBar = netId ? (this.lastPneuOutput?.netPressuresBar[netId] ?? 0) : 0;
        const threshold = Number(comp.params.thresholdBar ?? 3.5);
        result[comp.id] = pBar >= threshold;
      } else {
        const target = String(comp.params.targetCylinder ?? '1A1').trim();
        const triggerPos = Number(comp.params.triggerPosNorm ?? 1);
        const pos = cylinderPosByLabel.get(target);
        if (pos !== undefined) {
          result[comp.id] = Math.abs(pos - triggerPos) <= 0.06;
        } else {
          result[comp.id] = false;
        }
      }
    }

    return result;
  }

  public step(dtMs = DEFAULT_DT_MS): SimulationSnapshot {
    // 1. Coupling: Mechanical & Pneumatic -> Electric Sensors
    const sensorActuated = this.computeSensorStates();

    // 2. Electrical Solver
    const elecOut = solveElectricalStep(
      this.project,
      this.netlist,
      this.elecStates,
      this.input,
      sensorActuated,
      dtMs,
    );
    this.elecStates = elecOut.componentStates;
    this.lastElecOutput = elecOut;

    // Clear one-shot protection reset/trip triggers after consumption
    if (this.input.resetProtections.length > 0 || this.input.tripTestProtections.length > 0) {
      this.input = {
        ...this.input,
        resetProtections: [],
        tripTestProtections: [],
      };
    }

    // 3. Coupling: Electric Solenoids -> Pneumatic Valves
    const energizedSolenoids = new Set<string>();
    for (const comp of this.project.components) {
      const def = getComponentDef(comp.type);
      if (
        def?.behavior.kind === 'load' &&
        def.behavior.loadType === 'solenoid' &&
        elecOut.componentStates[comp.id]?.energized
      ) {
        energizedSolenoids.add(comp.label.trim());
      }
    }

    // 4. Pneumatic Solver & Mechanical Motion
    const pneuOut = solvePneumaticStep(
      this.project,
      this.netlist,
      this.pneuStates,
      energizedSolenoids,
      this.input,
      dtMs,
    );
    this.pneuStates = pneuOut.componentStates;
    this.lastPneuOutput = pneuOut;

    if (dtMs > 0) {
      this.tickCount += 1;
      this.simTimeMs += dtMs;
    }

    return this.getSnapshot();
  }

  public getSnapshot(): SimulationSnapshot {
    const elecOut =
      this.lastElecOutput ??
      solveElectricalStep(
        this.project,
        this.netlist,
        this.elecStates,
        this.input,
        {},
        0,
      );
    const pneuOut =
      this.lastPneuOutput ??
      solvePneumaticStep(
        this.project,
        this.netlist,
        this.pneuStates,
        new Set(),
        this.input,
        0,
      );

    const diagnostics = detectFaults(this.project, this.netlist, elecOut, pneuOut);
    const faultedComponentIds = new Set(diagnostics.flatMap((d) => d.componentIds));

    const components: Record<string, ComponentRuntimeState> = {};
    const ports: Record<string, PortRuntimeState> = {};

    for (const comp of this.project.components) {
      const def = getComponentDef(comp.type);
      if (!def) continue;
      const e = elecOut.componentStates[comp.id];
      const p = pneuOut.componentStates[comp.id];
      const delayTarget = Math.max(1, Number(comp.params.delayMs ?? 2000));

      components[comp.id] = {
        energized: e ? e.energized : false,
        active: (e?.energized || e?.timerActive || e?.closed || false) || p?.spoolPosition === 1,
        tripped: e?.tripped ?? false,
        closed: e?.closed ?? false,
        spoolPosition: p?.spoolPosition ?? 0,
        timerElapsedMs: e?.timerElapsedMs ?? 0,
        timerProgress: e ? Math.min(1, e.timerElapsedMs / delayTarget) : 0,
        motorRpm: e?.motorRpm ?? 0,
        motorDirection: e?.motorDirection ?? 0,
        currentA: Math.round((e?.currentA ?? 0) * 100) / 100,
        voltageDropV: Math.round((e?.voltageDropV ?? 0) * 10) / 10,
        pistonNorm: p?.pistonNorm ?? 0,
        pistonMm: p?.pistonMm ?? 0,
        pistonVelocityMmS: Math.round(p?.pistonVelocityMmS ?? 0),
        pressureBar: p?.portPressureBar ?? 0,
        chamberAPressureBar: Math.round((p?.chamberAPressureBar ?? 0) * 100) / 100,
        chamberBPressureBar: Math.round((p?.chamberBPressureBar ?? 0) * 100) / 100,
        faulted: faultedComponentIds.has(comp.id),
      };

      for (const port of def.ports) {
        const key = makePortKey(comp.id, port.id);
        if (port.domain === 'electric') {
          const netId = this.netlist.electricPortToNet[key];
          const vDc = netId ? (elecOut.netVoltagesDc[netId] ?? 0) : 0;
          const vAcC = netId ? elecOut.netVoltagesAc[netId] : undefined;
          const vAcRms = vAcC ? Math.hypot(vAcC.re, vAcC.im) : 0;
          const phaseDeg = vAcC ? (Math.atan2(vAcC.im, vAcC.re) * 180) / Math.PI : 0;
          ports[key] = {
            voltageDc: Math.round(vDc * 10) / 10,
            voltageAcRms: Math.round(vAcRms * 10) / 10,
            phaseDeg: Math.round(phaseDeg),
            energized: Math.abs(vDc) > 2 || vAcRms > 5,
            pressureBar: 0,
            netId,
          };
        } else {
          const netId = this.netlist.pneumaticPortToNet[key];
          const pBar = netId ? (pneuOut.netPressuresBar[netId] ?? 0) : 0;
          ports[key] = {
            voltageDc: 0,
            voltageAcRms: 0,
            phaseDeg: 0,
            energized: false,
            pressureBar: pBar,
            netId,
          };
        }
      }
    }

    const wires: Record<string, WireRuntimeState> = {};
    for (const wire of this.project.wires) {
      if (wire.domain === 'electric') {
        const w = elecOut.wireCurrents[wire.id];
        wires[wire.id] = {
          energized: w?.energized ?? false,
          voltageV: Math.round((w?.voltageV ?? 0) * 10) / 10,
          currentA: w?.currentA ?? 0,
          pressureBar: 0,
          flowRate: 0,
          faulted: w?.faulted ?? false,
        };
      } else {
        const w = pneuOut.wireStates[wire.id];
        wires[wire.id] = {
          energized: false,
          voltageV: 0,
          currentA: 0,
          pressureBar: w?.pressureBar ?? 0,
          flowRate: w?.flowRate ?? 0,
          faulted: w?.faulted ?? false,
        };
      }
    }

    return {
      tickCount: this.tickCount,
      simTimeMs: this.simTimeMs,
      running: this.running,
      speedMultiplier: this.speedMultiplier,
      components,
      ports,
      wires,
      diagnostics,
    };
  }
}
