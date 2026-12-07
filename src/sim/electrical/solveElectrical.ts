import { getComponentDef } from '../../library/registry';
import { makePortKey } from '../../model/geometry';
import type {
  ComponentInstance,
  ContactPair,
  Project,
  UserInteractionInput,
} from '../../model/types';
import type { NetlistResult } from '../netlist/buildNetlist';

export interface Complex {
  re: number;
  im: number;
}

export interface ElectricalComponentInternalState {
  energized: boolean;
  ownCoilEnergized: boolean;
  active: boolean;
  coilTimerMs: number;
  timerElapsedMs: number;
  timerActive: boolean;
  closed: boolean;
  tripped: boolean;
  tripReason?: 'short_circuit' | 'overload';
  overloadHeat: number;
  currentA: number;
  voltageDropV: number;
  voltageDc: number;
  voltageAc: number;
  wrongSupply: boolean;
  reversePolarity: boolean;
  missingReturn: boolean;
  motorRpm: number;
  motorDirection: -1 | 0 | 1;
  phaseLoss: boolean;
}

export interface ElectricalSolveOutput {
  netVoltagesDc: Record<string, number>;
  netVoltagesAc: Record<string, Complex>;
  netShorted: Record<string, boolean>;
  componentStates: Record<string, ElectricalComponentInternalState>;
  shortedSourceComponentIds: string[];
  wireCurrents: Record<string, { energized: boolean; voltageV: number; currentA: number; faulted: boolean }>;
}

const SOURCE_R_INT = 0.05; // Ohm
const SWITCH_CLOSED_G = 100; // 0.01 Ohm
const BLEED_G = 1e-7; // prevents singular matrices on floating islands

function solveRealLinearSystem(n: number, aIn: Float64Array[], bIn: Float64Array): Float64Array {
  const x = new Float64Array(n);
  if (n === 0) return x;

  const a = aIn.map((row) => new Float64Array(row));
  const b = new Float64Array(bIn);

  for (let i = 0; i < n; i++) {
    let maxRow = i;
    let maxVal = Math.abs(a[i][i]);
    for (let r = i + 1; r < n; r++) {
      const val = Math.abs(a[r][i]);
      if (val > maxVal) {
        maxVal = val;
        maxRow = r;
      }
    }
    if (maxRow !== i) {
      const tmpRow = a[i];
      a[i] = a[maxRow];
      a[maxRow] = tmpRow;
      const tmpB = b[i];
      b[i] = b[maxRow];
      b[maxRow] = tmpB;
    }
    const pivot = a[i][i];
    if (Math.abs(pivot) < 1e-12) continue;

    for (let r = i + 1; r < n; r++) {
      const factor = a[r][i] / pivot;
      if (factor === 0) continue;
      for (let c = i; c < n; c++) {
        a[r][c] -= factor * a[i][c];
      }
      b[r] -= factor * b[i];
    }
  }

  for (let i = n - 1; i >= 0; i--) {
    let sum = b[i];
    for (let c = i + 1; c < n; c++) {
      sum -= a[i][c] * x[c];
    }
    const pivot = a[i][i];
    x[i] = Math.abs(pivot) > 1e-12 ? sum / pivot : 0;
  }
  return x;
}

function solveComplexLinearSystem(
  n: number,
  aReIn: Float64Array[],
  aImIn: Float64Array[],
  bReIn: Float64Array,
  bImIn: Float64Array,
): { re: Float64Array; im: Float64Array } {
  const xRe = new Float64Array(n);
  const xIm = new Float64Array(n);
  if (n === 0) return { re: xRe, im: xIm };

  const aRe = aReIn.map((r) => new Float64Array(r));
  const aIm = aImIn.map((r) => new Float64Array(r));
  const bRe = new Float64Array(bReIn);
  const bIm = new Float64Array(bImIn);

  for (let i = 0; i < n; i++) {
    let maxRow = i;
    let maxMag = aRe[i][i] * aRe[i][i] + aIm[i][i] * aIm[i][i];
    for (let r = i + 1; r < n; r++) {
      const mag = aRe[r][i] * aRe[r][i] + aIm[r][i] * aIm[r][i];
      if (mag > maxMag) {
        maxMag = mag;
        maxRow = r;
      }
    }
    if (maxRow !== i) {
      [aRe[i], aRe[maxRow]] = [aRe[maxRow], aRe[i]];
      [aIm[i], aIm[maxRow]] = [aIm[maxRow], aIm[i]];
      [bRe[i], bRe[maxRow]] = [bRe[maxRow], bRe[i]];
      [bIm[i], bIm[maxRow]] = [bIm[maxRow], bIm[i]];
    }

    const pRe = aRe[i][i];
    const pIm = aIm[i][i];
    const pMag = pRe * pRe + pIm * pIm;
    if (pMag < 1e-14) continue;

    for (let r = i + 1; r < n; r++) {
      const nRe = aRe[r][i];
      const nIm = aIm[r][i];
      const fRe = (nRe * pRe + nIm * pIm) / pMag;
      const fIm = (nIm * pRe - nRe * pIm) / pMag;
      if (fRe === 0 && fIm === 0) continue;

      for (let c = i; c < n; c++) {
        const acRe = aRe[i][c];
        const acIm = aIm[i][c];
        aRe[r][c] -= fRe * acRe - fIm * acIm;
        aIm[r][c] -= fRe * acIm + fIm * acRe;
      }
      bRe[r] -= fRe * bRe[i] - fIm * bIm[i];
      bIm[r] -= fRe * bIm[i] + fIm * bRe[i];
    }
  }

  for (let i = n - 1; i >= 0; i--) {
    let sRe = bRe[i];
    let sIm = bIm[i];
    for (let c = i + 1; c < n; c++) {
      sRe -= aRe[i][c] * xRe[c] - aIm[i][c] * xIm[c];
      sIm -= aRe[i][c] * xIm[c] + aIm[i][c] * xRe[c];
    }
    const pRe = aRe[i][i];
    const pIm = aIm[i][i];
    const pMag = pRe * pRe + pIm * pIm;
    if (pMag > 1e-14) {
      xRe[i] = (sRe * pRe + sIm * pIm) / pMag;
      xIm[i] = (sIm * pRe - sRe * pIm) / pMag;
    }
  }

  return { re: xRe, im: xIm };
}

function stampConductance(
  mat: Float64Array[],
  idxA: number | undefined,
  idxB: number | undefined,
  g: number,
): void {
  if (idxA === undefined || idxB === undefined || idxA === idxB) return;
  mat[idxA][idxA] += g;
  mat[idxB][idxB] += g;
  mat[idxA][idxB] -= g;
  mat[idxB][idxA] -= g;
}

function stampContactPairs(
  compId: string,
  contacts: ContactPair[],
  active: boolean,
  portToIdx: (compId: string, portId: string) => number | undefined,
  matDc: Float64Array[],
  matAcRe: Float64Array[],
): void {
  for (const pair of contacts) {
    const cIdx = portToIdx(compId, pair.common);
    if (active && pair.no) {
      const noIdx = portToIdx(compId, pair.no);
      stampConductance(matDc, cIdx, noIdx, SWITCH_CLOSED_G);
      stampConductance(matAcRe, cIdx, noIdx, SWITCH_CLOSED_G);
    }
    if (!active && pair.nc) {
      const ncIdx = portToIdx(compId, pair.nc);
      stampConductance(matDc, cIdx, ncIdx, SWITCH_CLOSED_G);
      stampConductance(matAcRe, cIdx, ncIdx, SWITCH_CLOSED_G);
    }
  }
}

function hasCoilTerminalWiring(
  netlist: NetlistResult,
  compId: string,
  portA: string,
  portB: string,
): boolean {
  const netA = netlist.electricPortToNet[makePortKey(compId, portA)];
  const netB = netlist.electricPortToNet[makePortKey(compId, portB)];
  const wiresA = netA ? (netlist.electricNetWires[netA]?.length ?? 0) : 0;
  const wiresB = netB ? (netlist.electricNetWires[netB]?.length ?? 0) : 0;
  return wiresA > 0 || wiresB > 0;
}

export function createInitialElectricalState(
  comp: ComponentInstance,
): ElectricalComponentInternalState {
  const def = getComponentDef(comp.type);
  let defaultClosed = false;
  if (def?.behavior.kind === 'manual_switch') {
    defaultClosed =
      typeof comp.params.defaultClosed === 'boolean'
        ? comp.params.defaultClosed
        : Boolean(def.behavior.defaultClosed);
  } else if (def?.behavior.kind === 'protection') {
    defaultClosed =
      typeof comp.params.closed === 'boolean' ? comp.params.closed : true;
  }

  return {
    energized: false,
    ownCoilEnergized: false,
    active: defaultClosed,
    coilTimerMs: 0,
    timerElapsedMs: 0,
    timerActive: false,
    closed: defaultClosed,
    tripped: false,
    overloadHeat: 0,
    currentA: 0,
    voltageDropV: 0,
    voltageDc: 0,
    voltageAc: 0,
    wrongSupply: false,
    reversePolarity: false,
    missingReturn: false,
    motorRpm: 0,
    motorDirection: 0,
    phaseLoss: false,
  };
}

export function solveElectricalStep(
  project: Project,
  netlist: NetlistResult,
  prevStates: Record<string, ElectricalComponentInternalState>,
  userInput: UserInteractionInput,
  sensorActuated: Record<string, boolean>,
  dtMs: number,
): ElectricalSolveOutput {
  const netIds = Object.keys(netlist.electricNetToPorts);
  const netIdxMap = new Map<string, number>();
  netIds.forEach((id, i) => netIdxMap.set(id, i));
  const n = netIds.length;

  const getPortNetIdx = (compId: string, portId: string): number | undefined => {
    const netId = netlist.electricPortToNet[makePortKey(compId, portId)];
    return netId ? netIdxMap.get(netId) : undefined;
  };

  // Clone or init component states and apply user manual inputs
  const states: Record<string, ElectricalComponentInternalState> = {};
  for (const comp of project.components) {
    const def = getComponentDef(comp.type);
    if (!def) continue;
    const prev = prevStates[comp.id] ?? createInitialElectricalState(comp);
    const next: ElectricalComponentInternalState = {
      ...prev,
      wrongSupply: false,
      reversePolarity: false,
      missingReturn: false,
      phaseLoss: false,
    };

    if (def.behavior.kind === 'manual_switch') {
      if (def.behavior.momentary) {
        next.closed = Boolean(userInput.pressedSwitches[comp.id]);
      } else if (userInput.toggledSwitches[comp.id] !== undefined) {
        next.closed = userInput.toggledSwitches[comp.id];
      }
      next.active = next.closed;
    } else if (def.behavior.kind === 'protection') {
      if (userInput.resetProtections.includes(comp.id)) {
        next.tripped = false;
        next.tripReason = undefined;
        next.overloadHeat = 0;
        next.closed = true;
      } else if (userInput.tripTestProtections.includes(comp.id)) {
        next.tripped = true;
        next.tripReason = 'overload';
      } else if (
        def.behavior.mode === 'mcb' &&
        userInput.toggledSwitches[comp.id] !== undefined
      ) {
        if (!next.tripped) {
          next.closed = userInput.toggledSwitches[comp.id];
        }
      }
    } else if (def.behavior.kind === 'sensor') {
      next.active = Boolean(sensorActuated[comp.id]);
      next.closed = next.active;
    } else if (def.behavior.kind === 'linked_contact') {
      next.active = Boolean(sensorActuated[comp.id]);
      next.closed = next.active;
    } else if (def.behavior.kind === 'coil_driven_switch') {
      const coilWired = hasCoilTerminalWiring(
        netlist,
        comp.id,
        def.behavior.coil.a,
        def.behavior.coil.b,
      );
      if (!coilWired && def.behavior.contacts.length > 0) {
        next.ownCoilEnergized = false;
        next.energized = Boolean(sensorActuated[comp.id]);
        next.active = next.energized;
      }
    }

    states[comp.id] = next;
  }

  // Build conductance matrices for DC and AC phasors
  const gDc: Float64Array[] = Array.from({ length: n }, () => new Float64Array(n));
  const iDc = new Float64Array(n);

  const yAcRe: Float64Array[] = Array.from({ length: n }, () => new Float64Array(n));
  const yAcIm: Float64Array[] = Array.from({ length: n }, () => new Float64Array(n));
  const iAcRe = new Float64Array(n);
  const iAcIm = new Float64Array(n);

  for (let i = 0; i < n; i++) {
    gDc[i][i] += BLEED_G;
    yAcRe[i][i] += BLEED_G;
  }

  const gSource = 1 / SOURCE_R_INT;

  // Track which nets are directly tied to reference / live source rails (without crossing loads)
  const dcLiveSourceNets = new Set<number>();
  const dcRefSourceNets = new Set<number>();
  const acLiveSourceNets = new Set<number>();
  const acRefSourceNets = new Set<number>();

  // Stamp all components
  for (const comp of project.components) {
    const def = getComponentDef(comp.type);
    if (!def) continue;
    const st = states[comp.id];
    const bh = def.behavior;

    switch (bh.kind) {
      case 'electrical_source': {
        const vParam = Number(comp.params[bh.voltageParam] ?? 24);
        if (bh.mode === 'dc') {
          const pIdx = bh.terminals.pos ? getPortNetIdx(comp.id, bh.terminals.pos) : undefined;
          const nIdx = bh.terminals.neg ? getPortNetIdx(comp.id, bh.terminals.neg) : undefined;
          if (pIdx !== undefined) {
            gDc[pIdx][pIdx] += gSource;
            iDc[pIdx] += vParam * gSource;
            dcLiveSourceNets.add(pIdx);
          }
          if (nIdx !== undefined) {
            gDc[nIdx][nIdx] += gSource;
            dcRefSourceNets.add(nIdx);
          }
        } else if (bh.mode === 'ac_1ph') {
          const lIdx = bh.terminals.l ? getPortNetIdx(comp.id, bh.terminals.l) : undefined;
          const nIdx = bh.terminals.n ? getPortNetIdx(comp.id, bh.terminals.n) : undefined;
          const peIdx = bh.terminals.pe ? getPortNetIdx(comp.id, bh.terminals.pe) : undefined;
          if (lIdx !== undefined) {
            yAcRe[lIdx][lIdx] += gSource;
            iAcRe[lIdx] += vParam * gSource;
            acLiveSourceNets.add(lIdx);
          }
          if (nIdx !== undefined) {
            yAcRe[nIdx][nIdx] += gSource;
            acRefSourceNets.add(nIdx);
          }
          if (peIdx !== undefined) {
            yAcRe[peIdx][peIdx] += gSource;
            acRefSourceNets.add(peIdx);
          }
        } else if (bh.mode === 'ac_3ph') {
          const vPhase = vParam / Math.sqrt(3);
          const stampPhase = (portId: string | undefined, deg: number) => {
            if (!portId) return;
            const idx = getPortNetIdx(comp.id, portId);
            if (idx === undefined) return;
            const rad = (deg * Math.PI) / 180;
            yAcRe[idx][idx] += gSource;
            iAcRe[idx] += vPhase * Math.cos(rad) * gSource;
            iAcIm[idx] += vPhase * Math.sin(rad) * gSource;
            acLiveSourceNets.add(idx);
          };
          stampPhase(bh.terminals.l1, 0);
          stampPhase(bh.terminals.l2, 120);
          stampPhase(bh.terminals.l3, 240);
          const nIdx = bh.terminals.n ? getPortNetIdx(comp.id, bh.terminals.n) : undefined;
          if (nIdx !== undefined) {
            yAcRe[nIdx][nIdx] += gSource;
            acRefSourceNets.add(nIdx);
          }
        }
        break;
      }

      case 'ground_pe': {
        const idx = getPortNetIdx(comp.id, bh.port);
        if (idx !== undefined) {
          gDc[idx][idx] += gSource;
          yAcRe[idx][idx] += gSource;
          dcRefSourceNets.add(idx);
          acRefSourceNets.add(idx);
        }
        break;
      }

      case 'passive_conductor': {
        for (const group of bh.groups) {
          for (let i = 0; i < group.length - 1; i++) {
            const idxA = getPortNetIdx(comp.id, group[i]);
            const idxB = getPortNetIdx(comp.id, group[i + 1]);
            stampConductance(gDc, idxA, idxB, SWITCH_CLOSED_G);
            stampConductance(yAcRe, idxA, idxB, SWITCH_CLOSED_G);
          }
        }
        break;
      }

      case 'manual_switch': {
        stampContactPairs(comp.id, bh.contacts, st.closed, getPortNetIdx, gDc, yAcRe);
        break;
      }

      case 'linked_contact': {
        stampContactPairs(comp.id, bh.contacts, st.active, getPortNetIdx, gDc, yAcRe);
        break;
      }

      case 'coil_driven_switch': {
        // Coil resistance
        const aIdx = getPortNetIdx(comp.id, bh.coil.a);
        const bIdx = getPortNetIdx(comp.id, bh.coil.b);
        const gCoil = 1 / 200;
        stampConductance(gDc, aIdx, bIdx, gCoil);
        stampConductance(yAcRe, aIdx, bIdx, gCoil);
        // Contacts driven by previous energized state (mechanical delay)
        stampContactPairs(comp.id, bh.contacts, st.energized, getPortNetIdx, gDc, yAcRe);
        break;
      }

      case 'timer': {
        const aIdx = getPortNetIdx(comp.id, bh.coil.a);
        const bIdx = getPortNetIdx(comp.id, bh.coil.b);
        const gCoil = 1 / 250;
        stampConductance(gDc, aIdx, bIdx, gCoil);
        stampConductance(yAcRe, aIdx, bIdx, gCoil);
        stampContactPairs(comp.id, bh.contacts, st.timerActive, getPortNetIdx, gDc, yAcRe);
        break;
      }

      case 'protection': {
        const polesConducting =
          bh.mode === 'tor' ? true : st.closed && !st.tripped;
        if (polesConducting) {
          const gPole = 50; // 0.02 Ohm per pole so we measure accurate pole current
          for (const pole of bh.poles) {
            const aIdx = getPortNetIdx(comp.id, pole.a);
            const bIdx = getPortNetIdx(comp.id, pole.b);
            stampConductance(gDc, aIdx, bIdx, gPole);
            stampConductance(yAcRe, aIdx, bIdx, gPole);
          }
        }
        if (bh.auxContacts) {
          stampContactPairs(comp.id, bh.auxContacts, st.tripped, getPortNetIdx, gDc, yAcRe);
        }
        break;
      }

      case 'sensor': {
        if (bh.contacts) {
          stampContactPairs(comp.id, bh.contacts, st.active, getPortNetIdx, gDc, yAcRe);
        } else if (bh.pnp) {
          const vpIdx = getPortNetIdx(comp.id, bh.pnp.vPlus);
          const vmIdx = getPortNetIdx(comp.id, bh.pnp.vMinus);
          const outIdx = getPortNetIdx(comp.id, bh.pnp.out);
          // Internal sensor electronics draw tiny current
          stampConductance(gDc, vpIdx, vmIdx, 1 / 1000);
          if (st.active) {
            stampConductance(gDc, vpIdx, outIdx, SWITCH_CLOSED_G);
          }
        }
        break;
      }

      case 'load': {
        const aIdx = getPortNetIdx(comp.id, bh.a);
        const bIdx = getPortNetIdx(comp.id, bh.b);
        const gLoad = 1 / bh.resistanceOhm;
        stampConductance(gDc, aIdx, bIdx, gLoad);
        stampConductance(yAcRe, aIdx, bIdx, gLoad);
        break;
      }

      case 'motor': {
        const ratedV = Number(comp.params[bh.ratedVParam] ?? 230);
        const loadFactor = Number(comp.params.loadFactor ?? 1);
        const effCurrent = bh.nominalCurrentA * loadFactor;
        if (bh.motorType === 'dc' || bh.motorType === 'ac_1ph') {
          const rMotor = Math.max(2, ratedV / Math.max(0.2, effCurrent));
          const gMotor = 1 / rMotor;
          const aIdx = getPortNetIdx(comp.id, bh.ports[0]);
          const bIdx = getPortNetIdx(comp.id, bh.ports[1]);
          stampConductance(gDc, aIdx, bIdx, gMotor);
          stampConductance(yAcRe, aIdx, bIdx, gMotor);
        } else if (bh.motorType === 'ac_3ph') {
          // Balanced delta impedance across U1-V1, V1-W1, W1-U1
          const rDelta = Math.max(5, (3 * (ratedV / Math.sqrt(3))) / Math.max(0.2, effCurrent));
          const gDelta = 1 / rDelta;
          const uIdx = getPortNetIdx(comp.id, 'U1');
          const vIdx = getPortNetIdx(comp.id, 'V1');
          const wIdx = getPortNetIdx(comp.id, 'W1');
          stampConductance(yAcRe, uIdx, vIdx, gDelta);
          stampConductance(yAcRe, vIdx, wIdx, gDelta);
          stampConductance(yAcRe, wIdx, uIdx, gDelta);
          stampConductance(gDc, uIdx, vIdx, gDelta);
          stampConductance(gDc, vIdx, wIdx, gDelta);
          stampConductance(gDc, wIdx, uIdx, gDelta);
        } else if (bh.motorType === 'ac_3ph_6t') {
          const rWinding = Math.max(5, (ratedV / Math.sqrt(3)) / Math.max(0.2, effCurrent));
          const gW = 1 / rWinding;
          const pairs: Array<[string, string]> = [
            ['U1', 'U2'],
            ['V1', 'V2'],
            ['W1', 'W2'],
          ];
          for (const [pA, pB] of pairs) {
            const idxA = getPortNetIdx(comp.id, pA);
            const idxB = getPortNetIdx(comp.id, pB);
            stampConductance(yAcRe, idxA, idxB, gW);
            stampConductance(gDc, idxA, idxB, gW);
          }
        }
        break;
      }

      default:
        break;
    }
  }

  // Solve DC and AC nodal systems
  const vDcArr = solveRealLinearSystem(n, gDc, iDc);
  const vAcArr = solveComplexLinearSystem(n, yAcRe, yAcIm, iAcRe, iAcIm);

  const netVoltagesDc: Record<string, number> = {};
  const netVoltagesAc: Record<string, Complex> = {};
  for (let i = 0; i < n; i++) {
    netVoltagesDc[netIds[i]] = vDcArr[i];
    netVoltagesAc[netIds[i]] = { re: vAcArr.re[i], im: vAcArr.im[i] };
  }

  // Build low-resistance conductive adjacency (switches/contacts/conductors/closed poles ONLY, excluding loads)
  // to accurately detect E-001 (direct short circuits) and E-002 (missing return paths)
  const conductiveAdj: number[][] = Array.from({ length: n }, () => []);
  const addCondEdge = (a: number | undefined, b: number | undefined) => {
    if (a !== undefined && b !== undefined && a !== b) {
      conductiveAdj[a].push(b);
      conductiveAdj[b].push(a);
    }
  };

  for (const comp of project.components) {
    const def = getComponentDef(comp.type);
    if (!def) continue;
    const st = states[comp.id];
    const bh = def.behavior;
    if (bh.kind === 'passive_conductor') {
      for (const group of bh.groups) {
        for (let i = 0; i < group.length - 1; i++) {
          addCondEdge(getPortNetIdx(comp.id, group[i]), getPortNetIdx(comp.id, group[i + 1]));
        }
      }
    } else if (bh.kind === 'manual_switch') {
      for (const pair of bh.contacts) {
        const c = getPortNetIdx(comp.id, pair.common);
        if (st.closed && pair.no) addCondEdge(c, getPortNetIdx(comp.id, pair.no));
        if (!st.closed && pair.nc) addCondEdge(c, getPortNetIdx(comp.id, pair.nc));
      }
    } else if (bh.kind === 'linked_contact') {
      for (const pair of bh.contacts) {
        const c = getPortNetIdx(comp.id, pair.common);
        if (st.active && pair.no) addCondEdge(c, getPortNetIdx(comp.id, pair.no));
        if (!st.active && pair.nc) addCondEdge(c, getPortNetIdx(comp.id, pair.nc));
      }
    } else if (bh.kind === 'coil_driven_switch') {
      for (const pair of bh.contacts) {
        const c = getPortNetIdx(comp.id, pair.common);
        if (st.energized && pair.no) addCondEdge(c, getPortNetIdx(comp.id, pair.no));
        if (!st.energized && pair.nc) addCondEdge(c, getPortNetIdx(comp.id, pair.nc));
      }
    } else if (bh.kind === 'timer') {
      for (const pair of bh.contacts) {
        const c = getPortNetIdx(comp.id, pair.common);
        if (st.timerActive && pair.no) addCondEdge(c, getPortNetIdx(comp.id, pair.no));
        if (!st.timerActive && pair.nc) addCondEdge(c, getPortNetIdx(comp.id, pair.nc));
      }
    } else if (bh.kind === 'protection') {
      if (bh.mode === 'tor' || (st.closed && !st.tripped)) {
        for (const p of bh.poles) {
          addCondEdge(getPortNetIdx(comp.id, p.a), getPortNetIdx(comp.id, p.b));
        }
      }
      if (bh.auxContacts) {
        for (const pair of bh.auxContacts) {
          const c = getPortNetIdx(comp.id, pair.common);
          if (st.tripped && pair.no) addCondEdge(c, getPortNetIdx(comp.id, pair.no));
          if (!st.tripped && pair.nc) addCondEdge(c, getPortNetIdx(comp.id, pair.nc));
        }
      }
    } else if (bh.kind === 'sensor') {
      if (bh.contacts) {
        for (const pair of bh.contacts) {
          const c = getPortNetIdx(comp.id, pair.common);
          if (st.active && pair.no) addCondEdge(c, getPortNetIdx(comp.id, pair.no));
          if (!st.active && pair.nc) addCondEdge(c, getPortNetIdx(comp.id, pair.nc));
        }
      } else if (bh.pnp && st.active) {
        addCondEdge(getPortNetIdx(comp.id, bh.pnp.vPlus), getPortNetIdx(comp.id, bh.pnp.out));
      }
    }
  }

  const bfsReach = (seeds: Set<number>): Set<number> => {
    const visited = new Set<number>(seeds);
    const queue = Array.from(seeds);
    while (queue.length > 0) {
      const cur = queue.shift()!;
      for (const nxt of conductiveAdj[cur]) {
        if (!visited.has(nxt)) {
          visited.add(nxt);
          queue.push(nxt);
        }
      }
    }
    return visited;
  };

  const reachDcLive = bfsReach(dcLiveSourceNets);
  const reachDcRef = bfsReach(dcRefSourceNets);
  const reachAcLive = bfsReach(acLiveSourceNets);
  const reachAcRef = bfsReach(acRefSourceNets);

  // Also check structural return reachability (even across open switches) for missing-return check
  const allAdj = conductiveAdj.map((list) => [...list]);
  for (const comp of project.components) {
    const def = getComponentDef(comp.type);
    if (!def) continue;
    const bh = def.behavior;
    const addAll = (contacts: ContactPair[]) => {
      for (const pair of contacts) {
        const c = getPortNetIdx(comp.id, pair.common);
        if (pair.no) {
          const idx = getPortNetIdx(comp.id, pair.no);
          if (c !== undefined && idx !== undefined) {
            allAdj[c].push(idx);
            allAdj[idx].push(c);
          }
        }
        if (pair.nc) {
          const idx = getPortNetIdx(comp.id, pair.nc);
          if (c !== undefined && idx !== undefined) {
            allAdj[c].push(idx);
            allAdj[idx].push(c);
          }
        }
      }
    };
    if (
      bh.kind === 'manual_switch' ||
      bh.kind === 'coil_driven_switch' ||
      bh.kind === 'timer' ||
      bh.kind === 'linked_contact'
    ) {
      addAll(bh.contacts);
    } else if (bh.kind === 'protection') {
      for (const p of bh.poles) {
        const a = getPortNetIdx(comp.id, p.a);
        const b = getPortNetIdx(comp.id, p.b);
        if (a !== undefined && b !== undefined) {
          allAdj[a].push(b);
          allAdj[b].push(a);
        }
      }
    }
  }
  const structuralReach = (seeds: Set<number>): Set<number> => {
    const visited = new Set<number>(seeds);
    const queue = Array.from(seeds);
    while (queue.length > 0) {
      const cur = queue.shift()!;
      for (const nxt of allAdj[cur]) {
        if (!visited.has(nxt)) {
          visited.add(nxt);
          queue.push(nxt);
        }
      }
    }
    return visited;
  };
  const structLive = structuralReach(new Set([...dcLiveSourceNets, ...acLiveSourceNets]));
  const structRef = structuralReach(new Set([...dcRefSourceNets, ...acRefSourceNets, ...acLiveSourceNets]));

  // Detect short circuits on sources (huge current leaving source)
  const netShorted: Record<string, boolean> = {};
  const shortedSourceComponentIds: string[] = [];

  for (const comp of project.components) {
    const def = getComponentDef(comp.type);
    if (!def || def.behavior.kind !== 'electrical_source') continue;
    const bh = def.behavior;
    const vParam = Number(comp.params[bh.voltageParam] ?? 24);
    let maxSrcI = 0;

    if (bh.mode === 'dc') {
      const pIdx = bh.terminals.pos ? getPortNetIdx(comp.id, bh.terminals.pos) : undefined;
      const nIdx = bh.terminals.neg ? getPortNetIdx(comp.id, bh.terminals.neg) : undefined;
      if (pIdx !== undefined && nIdx !== undefined) {
        const iSrc = Math.abs(vParam - vDcArr[pIdx]) / SOURCE_R_INT;
        maxSrcI = Math.max(maxSrcI, iSrc);
        if (reachDcLive.has(nIdx) || iSrc > 60) {
          netShorted[netIds[pIdx]] = true;
          netShorted[netIds[nIdx]] = true;
          shortedSourceComponentIds.push(comp.id);
        }
      }
    } else if (bh.mode === 'ac_1ph') {
      const lIdx = bh.terminals.l ? getPortNetIdx(comp.id, bh.terminals.l) : undefined;
      const nIdx = bh.terminals.n ? getPortNetIdx(comp.id, bh.terminals.n) : undefined;
      if (lIdx !== undefined && nIdx !== undefined) {
        const dRe = vParam - vAcArr.re[lIdx];
        const dIm = -vAcArr.im[lIdx];
        const iSrc = Math.hypot(dRe, dIm) / SOURCE_R_INT;
        maxSrcI = Math.max(maxSrcI, iSrc);
        if (reachAcLive.has(nIdx) || iSrc > 120) {
          netShorted[netIds[lIdx]] = true;
          netShorted[netIds[nIdx]] = true;
          shortedSourceComponentIds.push(comp.id);
        }
      }
    } else if (bh.mode === 'ac_3ph') {
      const vPh = vParam / Math.sqrt(3);
      const checkPhase = (portId: string | undefined, deg: number) => {
        if (!portId) return;
        const idx = getPortNetIdx(comp.id, portId);
        if (idx === undefined) return;
        const rad = (deg * Math.PI) / 180;
        const dRe = vPh * Math.cos(rad) - vAcArr.re[idx];
        const dIm = vPh * Math.sin(rad) - vAcArr.im[idx];
        const iSrc = Math.hypot(dRe, dIm) / SOURCE_R_INT;
        maxSrcI = Math.max(maxSrcI, iSrc);
        if (iSrc > 120) {
          netShorted[netIds[idx]] = true;
          if (!shortedSourceComponentIds.includes(comp.id)) {
            shortedSourceComponentIds.push(comp.id);
          }
        }
      };
      checkPhase(bh.terminals.l1, 0);
      checkPhase(bh.terminals.l2, 120);
      checkPhase(bh.terminals.l3, 240);
    }
    states[comp.id].currentA = maxSrcI;
    states[comp.id].energized = true;
  }

  // Evaluate loads, coils, timers, motors, and protections
  for (const comp of project.components) {
    const def = getComponentDef(comp.type);
    if (!def) continue;
    const st = states[comp.id];
    const bh = def.behavior;

    const readPairVoltage = (portA: string, portB: string) => {
      const idxA = getPortNetIdx(comp.id, portA);
      const idxB = getPortNetIdx(comp.id, portB);
      if (idxA === undefined || idxB === undefined) {
        return { dVdc: 0, dVac: 0, idxA, idxB };
      }
      const dVdc = vDcArr[idxA] - vDcArr[idxB];
      const dAcRe = vAcArr.re[idxA] - vAcArr.re[idxB];
      const dAcIm = vAcArr.im[idxA] - vAcArr.im[idxB];
      const dVac = Math.hypot(dAcRe, dAcIm);
      return { dVdc, dVac, idxA, idxB };
    };

    const evaluateSupply = (
      portA: string,
      portB: string,
      ratedV: number,
      prefType: string,
      pullInRatio: number,
      dropOutRatio: number,
    ) => {
      const { dVdc, dVac, idxA, idxB } = readPairVoltage(portA, portB);
      const magDc = Math.abs(dVdc);
      const magAc = dVac;

      // Missing return path check
      const liveA =
        idxA !== undefined &&
        (reachDcLive.has(idxA) || reachAcLive.has(idxA) || structLive.has(idxA));
      const liveB =
        idxB !== undefined &&
        (reachDcLive.has(idxB) || reachAcLive.has(idxB) || structLive.has(idxB));
      const hasReturnB = idxB !== undefined && (reachDcRef.has(idxB) || reachAcRef.has(idxB) || structRef.has(idxB));
      const hasReturnA = idxA !== undefined && (reachDcRef.has(idxA) || reachAcRef.has(idxA) || structRef.has(idxA));

      if ((liveA && !hasReturnB) || (liveB && !hasReturnA)) {
        st.missingReturn = true;
      }

      st.voltageDc = dVdc;
      st.voltageAc = magAc;

      let effectiveV = 0;
      if (prefType === 'DC') {
        if (magAc > 15 && magDc < 5) {
          st.wrongSupply = true;
        }
        effectiveV = magDc;
      } else if (prefType === 'AC') {
        if (magDc > 5 && magAc < 15) {
          st.wrongSupply = true;
        }
        effectiveV = magAc;
      } else {
        effectiveV = Math.max(magDc, magAc);
      }

      if (effectiveV > ratedV * 1.5 && effectiveV > 30) {
        st.wrongSupply = true;
      }
      if (effectiveV > 3 && effectiveV < ratedV * 0.45) {
        st.wrongSupply = true;
      }

      st.voltageDropV = effectiveV;
      const threshold = st.energized ? ratedV * dropOutRatio : ratedV * pullInRatio;
      const powered = !st.wrongSupply && effectiveV >= threshold;
      return { powered, effectiveV, dVdc };
    };

    if (bh.kind === 'coil_driven_switch') {
      const coilWired = hasCoilTerminalWiring(netlist, comp.id, bh.coil.a, bh.coil.b);
      if (!coilWired && bh.contacts.length > 0) {
        st.currentA = 0;
        st.voltageDropV = 0;
        st.voltageDc = 0;
        st.voltageAc = 0;
        st.coilTimerMs = 0;
        st.ownCoilEnergized = false;
        st.energized = Boolean(sensorActuated[comp.id]);
        st.active = st.energized;
      } else {
        const ratedV = Number(comp.params[bh.coil.ratedVParam] ?? 24);
        const cType = String(comp.params.currentType ?? bh.coil.currentType);
        const { powered, effectiveV } = evaluateSupply(
          bh.coil.a,
          bh.coil.b,
          ratedV,
          cType,
          bh.coil.pullInRatio,
          bh.coil.dropOutRatio,
        );
        st.currentA = effectiveV / 200;

        if (powered !== st.ownCoilEnergized) {
          st.coilTimerMs += dtMs;
          if (st.coilTimerMs >= bh.coil.delayMs) {
            st.ownCoilEnergized = powered;
            st.coilTimerMs = 0;
          }
        } else {
          st.coilTimerMs = 0;
        }
        st.energized = st.ownCoilEnergized;
        st.active = st.ownCoilEnergized;
      }
    } else if (bh.kind === 'timer') {
      const ratedV = Number(comp.params[bh.coil.ratedVParam] ?? 24);
      const cType = String(comp.params.currentType ?? bh.coil.currentType);
      const delayTarget = Math.max(50, Number(comp.params[bh.delayMsParam] ?? 2000));
      const { powered, effectiveV } = evaluateSupply(bh.coil.a, bh.coil.b, ratedV, cType, 0.7, 0.2);
      st.currentA = effectiveV / 250;
      st.energized = powered;

      if (bh.mode === 'TON') {
        if (powered) {
          st.timerElapsedMs = Math.min(delayTarget, st.timerElapsedMs + dtMs);
          st.timerActive = st.timerElapsedMs >= delayTarget;
        } else {
          st.timerElapsedMs = 0;
          st.timerActive = false;
        }
      } else {
        // TOF: turns on immediately when powered, delays turning off after power drops
        if (powered) {
          st.timerElapsedMs = 0;
          st.timerActive = true;
        } else if (st.timerActive) {
          st.timerElapsedMs = Math.min(delayTarget, st.timerElapsedMs + dtMs);
          if (st.timerElapsedMs >= delayTarget) {
            st.timerActive = false;
          }
        }
      }
      st.active = st.timerActive;
    } else if (bh.kind === 'load') {
      const ratedV = Number(comp.params[bh.ratedVParam] ?? 24);
      const cType = String(comp.params.currentType ?? bh.currentType);
      const { powered, effectiveV, dVdc } = evaluateSupply(bh.a, bh.b, ratedV, cType, 0.65, 0.2);
      st.currentA = effectiveV / bh.resistanceOhm;
      if (bh.polar && dVdc < -2) {
        st.reversePolarity = true;
        st.energized = false;
      } else {
        st.energized = powered;
      }
      st.active = st.energized;
    } else if (bh.kind === 'motor') {
      const ratedV = Number(comp.params[bh.ratedVParam] ?? 400);
      const loadFactor = Number(comp.params.loadFactor ?? 1);
      if (bh.motorType === 'dc') {
        const { dVdc, dVac } = readPairVoltage(bh.ports[0], bh.ports[1]);
        st.voltageDropV = Math.abs(dVdc);
        if (dVac > 30 && Math.abs(dVdc) < 5) st.wrongSupply = true;
        if (!st.wrongSupply && Math.abs(dVdc) >= ratedV * 0.5) {
          st.energized = true;
          st.active = true;
          st.motorDirection = dVdc >= 0 ? 1 : -1;
          st.motorRpm = Math.round(1500 * (Math.abs(dVdc) / ratedV));
          st.currentA = (bh.nominalCurrentA * loadFactor * Math.abs(dVdc)) / ratedV;
        } else {
          st.energized = false;
          st.active = false;
          st.motorDirection = 0;
          st.motorRpm = 0;
          st.currentA = 0;
        }
      } else if (bh.motorType === 'ac_1ph') {
        const { dVac } = readPairVoltage(bh.ports[0], bh.ports[1]);
        st.voltageDropV = dVac;
        if (dVac >= ratedV * 0.6) {
          st.energized = true;
          st.active = true;
          st.motorDirection = 1;
          st.motorRpm = Math.round(1450 * (dVac / ratedV));
          st.currentA = (bh.nominalCurrentA * loadFactor * dVac) / ratedV;
        } else {
          st.energized = false;
          st.active = false;
          st.motorDirection = 0;
          st.motorRpm = 0;
          st.currentA = 0;
        }
      } else if (bh.motorType === 'ac_3ph') {
        const uIdx = getPortNetIdx(comp.id, 'U1');
        const vIdx = getPortNetIdx(comp.id, 'V1');
        const wIdx = getPortNetIdx(comp.id, 'W1');
        if (uIdx !== undefined && vIdx !== undefined && wIdx !== undefined) {
          const vu = { re: vAcArr.re[uIdx], im: vAcArr.im[uIdx] };
          const vv = { re: vAcArr.re[vIdx], im: vAcArr.im[vIdx] };
          const vw = { re: vAcArr.re[wIdx], im: vAcArr.im[wIdx] };
          const duv = Math.hypot(vu.re - vv.re, vu.im - vv.im);
          const dvw = Math.hypot(vv.re - vw.re, vv.im - vw.im);
          const dwu = Math.hypot(vw.re - vu.re, vw.im - vu.im);
          const maxLine = Math.max(duv, dvw, dwu);
          const minLine = Math.min(duv, dvw, dwu);
          st.voltageDropV = maxLine;

          // Cross product (vv - vu) x (vw - vu) determines phase rotation
          const aRe = vv.re - vu.re;
          const aIm = vv.im - vu.im;
          const bRe = vw.re - vu.re;
          const bIm = vw.im - vu.im;
          const cross = aRe * bIm - aIm * bRe;

          const liveCount = [uIdx, vIdx, wIdx].filter((idx) => reachAcLive.has(idx)).length;

          if (liveCount > 0 && liveCount < 3) {
            st.phaseLoss = true;
            st.energized = false;
            st.active = false;
            st.motorDirection = 0;
            st.motorRpm = 0;
            st.currentA = maxLine > 50 ? bh.nominalCurrentA * loadFactor * 1.4 : 0;
          } else if (minLine >= ratedV * 0.55 && Math.abs(cross) > 1000) {
            st.energized = true;
            st.active = true;
            st.motorDirection = cross > 0 ? 1 : -1;
            st.motorRpm = 1480;
            st.currentA = bh.nominalCurrentA * loadFactor;
          } else {
            st.energized = false;
            st.active = false;
            st.motorDirection = 0;
            st.motorRpm = 0;
            st.currentA = 0;
          }
        }
      } else if (bh.motorType === 'ac_3ph_6t') {
        const readPh = (a: string, b: string): Complex => {
          const iA = getPortNetIdx(comp.id, a);
          const iB = getPortNetIdx(comp.id, b);
          if (iA === undefined || iB === undefined) return { re: 0, im: 0 };
          return { re: vAcArr.re[iA] - vAcArr.re[iB], im: vAcArr.im[iA] - vAcArr.im[iB] };
        };
        const w1 = readPh('U1', 'U2');
        const w2 = readPh('V1', 'V2');
        const w3 = readPh('W1', 'W2');
        const m1 = Math.hypot(w1.re, w1.im);
        const m2 = Math.hypot(w2.re, w2.im);
        const m3 = Math.hypot(w3.re, w3.im);
        const minM = Math.min(m1, m2, m3);
        const maxM = Math.max(m1, m2, m3);
        st.voltageDropV = maxM;

        const cross = w1.re * w2.im - w1.im * w2.re;
        const liveTop = ['U1', 'V1', 'W1'].filter((p) => {
          const idx = getPortNetIdx(comp.id, p);
          return idx !== undefined && reachAcLive.has(idx);
        }).length;

        if (liveTop > 0 && liveTop < 3) {
          st.phaseLoss = true;
          st.energized = false;
          st.active = false;
          st.motorDirection = 0;
          st.motorRpm = 0;
          st.currentA = 0;
        } else if (minM >= 150 && Math.abs(cross) > 1000) {
          st.energized = true;
          st.active = true;
          st.motorDirection = cross > 0 ? 1 : -1;
          const isDelta = minM > 300;
          st.motorRpm = isDelta ? 1480 : 980;
          st.currentA = (isDelta ? bh.nominalCurrentA : bh.nominalCurrentA * 0.58) * loadFactor;
        } else {
          st.energized = false;
          st.active = false;
          st.motorDirection = 0;
          st.motorRpm = 0;
          st.currentA = 0;
        }
      }
    } else if (bh.kind === 'protection') {
      const ratedA = Math.max(0.5, Number(comp.params[bh.ratedCurrentParam] ?? 10));
      let maxPoleI = 0;
      const gPole = 50;
      for (const pole of bh.poles) {
        const iA = getPortNetIdx(comp.id, pole.a);
        const iB = getPortNetIdx(comp.id, pole.b);
        if (iA !== undefined && iB !== undefined) {
          const dVdc = vDcArr[iA] - vDcArr[iB];
          const dVac = Math.hypot(vAcArr.re[iA] - vAcArr.re[iB], vAcArr.im[iA] - vAcArr.im[iB]);
          const iPole = Math.max(Math.abs(dVdc), dVac) * gPole;
          maxPoleI = Math.max(maxPoleI, iPole);
        }
      }
      st.currentA = maxPoleI;

      if (!st.tripped) {
        if (bh.mode === 'mcb') {
          if (maxPoleI > ratedA * 3) {
            // Instantaneous magnetic trip on short-circuit
            st.tripped = true;
            st.tripReason = 'short_circuit';
            st.closed = false;
          } else if (maxPoleI > ratedA * 1.15) {
            const ratio = maxPoleI / ratedA;
            st.overloadHeat += (ratio * ratio - 1) * (dtMs / 1000);
            if (st.overloadHeat >= 1.5) {
              st.tripped = true;
              st.tripReason = 'overload';
              st.closed = false;
            }
          } else {
            st.overloadHeat = Math.max(0, st.overloadHeat - dtMs / 2000);
          }
        } else if (bh.mode === 'tor') {
          if (maxPoleI > ratedA * 1.1) {
            const ratio = maxPoleI / ratedA;
            st.overloadHeat += (ratio * ratio - 1) * (dtMs / 800);
            if (st.overloadHeat >= 1.0) {
              st.tripped = true;
              st.tripReason = 'overload';
            }
          } else {
            st.overloadHeat = Math.max(0, st.overloadHeat - dtMs / 2000);
          }
        }
      }
      st.active = st.tripped;
    }
  }

  // Compute wire runtime display states
  const wireCurrents: ElectricalSolveOutput['wireCurrents'] = {};
  for (const wire of project.wires) {
    if (wire.domain !== 'electric') continue;
    const netId = netlist.electricPortToNet[makePortKey(wire.from.componentId, wire.from.portId)];
    const idx = netId ? netIdxMap.get(netId) : undefined;
    if (idx === undefined) {
      wireCurrents[wire.id] = { energized: false, voltageV: 0, currentA: 0, faulted: false };
      continue;
    }
    const vDc = Math.abs(vDcArr[idx]);
    const vAc = Math.hypot(vAcArr.re[idx], vAcArr.im[idx]);
    const vMax = Math.max(vDc, vAc);
    const live = reachDcLive.has(idx) || reachAcLive.has(idx);
    const faulted = Boolean(netId && netShorted[netId]);
    wireCurrents[wire.id] = {
      energized: live && vMax > 2,
      voltageV: vMax,
      currentA: 0,
      faulted,
    };
  }

  return {
    netVoltagesDc,
    netVoltagesAc,
    netShorted,
    componentStates: states,
    shortedSourceComponentIds,
    wireCurrents,
  };
}
