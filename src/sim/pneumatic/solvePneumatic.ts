import { getComponentDef } from '../../library/registry';
import { makePortKey } from '../../model/geometry';
import type {
  ComponentInstance,
  Project,
  UserInteractionInput,
  ValveControlMethod,
} from '../../model/types';
import { resolveValveControls } from '../../model/valveControls';
import type { NetlistResult } from '../netlist/buildNetlist';

export interface PneumaticComponentInternalState {
  spoolPosition: 0 | 1 | 2;
  manualPressed: boolean;
  doubleSolenoidConflict: boolean;
  supplyMissing: boolean;
  exhaustBlocked: boolean;
  lowPressure: boolean;
  overPressure: boolean;
  pistonNorm: number; // 0.0 (retracted) .. 1.0 (extended)
  pistonMm: number;
  pistonVelocityMmS: number;
  chamberAPressureBar: number;
  chamberBPressureBar: number;
  portPressureBar: number;
  pilot14Bar: number;
  pilot12Bar: number;
}

export interface PneumaticSolveOutput {
  netPressuresBar: Record<string, number>;
  componentStates: Record<string, PneumaticComponentInternalState>;
  wireStates: Record<string, { pressureBar: number; flowRate: number; faulted: boolean }>;
}

const MIN_OPERATING_BAR = 1.5;

export function createInitialPneumaticState(
  comp: ComponentInstance,
): PneumaticComponentInternalState {
  const def = getComponentDef(comp.type);
  const { left, right } = resolveValveControls(comp, def);
  const initialSpool: 0 | 1 | 2 =
    def?.behavior.kind === 'directional_valve'
      ? def.behavior.valveType === '5_3' || def.behavior.valveType === '4_3'
        ? 2
        : left === 'spring' && right !== 'spring'
          ? 1
          : 0
      : 0;
  return {
    spoolPosition: initialSpool,
    manualPressed: false,
    doubleSolenoidConflict: false,
    supplyMissing: false,
    exhaustBlocked: false,
    lowPressure: false,
    overPressure: false,
    pistonNorm: 0,
    pistonMm: 0,
    pistonVelocityMmS: 0,
    chamberAPressureBar: 0,
    chamberBPressureBar: 0,
    portPressureBar: 0,
    pilot14Bar: 0,
    pilot12Bar: 0,
  };
}

function solvePneumaticGraph(
  n: number,
  fixedPressures: Map<number, number>,
  edges: Array<{ a: number; b: number; gAB: number; gBA: number }>,
  initialPressures: Float64Array,
): Float64Array {
  const p = new Float64Array(initialPressures);
  for (const [idx, val] of fixedPressures) {
    p[idx] = val;
  }

  // Gauss-Seidel pressure relaxation on directional conductance network
  for (let iter = 0; iter < 24; iter++) {
    const sumNum = new Float64Array(n);
    const sumDen = new Float64Array(n);

    for (const edge of edges) {
      const gAtoB = p[edge.a] >= p[edge.b] ? edge.gAB : edge.gBA;
      if (gAtoB > 0) {
        sumNum[edge.a] += gAtoB * p[edge.b];
        sumDen[edge.a] += gAtoB;
        sumNum[edge.b] += gAtoB * p[edge.a];
        sumDen[edge.b] += gAtoB;
      }
    }

    for (let i = 0; i < n; i++) {
      if (fixedPressures.has(i)) {
        p[i] = fixedPressures.get(i)!;
      } else if (sumDen[i] > 1e-9) {
        p[i] = sumNum[i] / sumDen[i];
      } else {
        p[i] *= 0.9;
      }
    }
  }

  return p;
}

export function solvePneumaticStep(
  project: Project,
  netlist: NetlistResult,
  prevStates: Record<string, PneumaticComponentInternalState>,
  energizedSolenoidLabels: Set<string>,
  userInput: UserInteractionInput,
  dtMs: number,
): PneumaticSolveOutput {
  const netIds = Object.keys(netlist.pneumaticNetToPorts);
  const netIdxMap = new Map<string, number>();
  netIds.forEach((id, i) => netIdxMap.set(id, i));
  const n = netIds.length;

  const getPortNetIdx = (compId: string, portId: string): number | undefined => {
    const netId = netlist.pneumaticPortToNet[makePortKey(compId, portId)];
    return netId ? netIdxMap.get(netId) : undefined;
  };

  const states: Record<string, PneumaticComponentInternalState> = {};
  for (const comp of project.components) {
    const def = getComponentDef(comp.type);
    if (!def) continue;
    const prev = prevStates[comp.id] ?? createInitialPneumaticState(comp);
    const next: PneumaticComponentInternalState = {
      ...prev,
      doubleSolenoidConflict: false,
      supplyMissing: false,
      exhaustBlocked: false,
      lowPressure: false,
      overPressure: false,
    };

    if (def.behavior.kind === 'directional_valve') {
      const { left, right } = resolveValveControls(comp, def);
      const evalSideCommand = (method: ValveControlMethod, side: 'left' | 'right'): boolean => {
        const solParam = side === 'left' ? 'solenoid14' : 'solenoid12';
        const defaultSol = side === 'left' ? 'Y1' : 'Y2';
        const inputKey = side === 'left' ? comp.id : `${comp.id}:right`;
        const pilotBar = side === 'left' ? prev.pilot14Bar : prev.pilot12Bar;

        switch (method) {
          case 'solenoid': {
            const lbl = String(comp.params[solParam] ?? defaultSol).trim();
            return lbl.length > 0 && energizedSolenoidLabels.has(lbl);
          }
          case 'manual_button':
            return Boolean(userInput.pressedSwitches[inputKey]);
          case 'manual_detent':
          case 'roller_lever':
            return Boolean(userInput.toggledSwitches[inputKey]);
          case 'pneumatic_pilot':
            return pilotBar >= MIN_OPERATING_BAR;
          case 'spring':
          case 'none':
          default:
            return false;
        }
      };

      const hasLeftSpring = left === 'spring';
      const hasRightSpring = right === 'spring';
      const leftActive = evalSideCommand(left, 'left');
      const rightActive = evalSideCommand(right, 'right');

      if (def.behavior.valveType === '5_3' || def.behavior.valveType === '4_3') {
        if (leftActive && rightActive) {
          next.doubleSolenoidConflict = true;
          next.spoolPosition = 2;
        } else if (leftActive) {
          next.spoolPosition = 1;
        } else if (rightActive) {
          next.spoolPosition = 0;
        } else {
          next.spoolPosition = 2;
        }
      } else {
        if (leftActive && rightActive) {
          next.doubleSolenoidConflict = true;
        } else if (leftActive) {
          next.spoolPosition = 1;
        } else if (rightActive) {
          next.spoolPosition = 0;
        } else if (hasRightSpring && !hasLeftSpring) {
          next.spoolPosition = 0;
        } else if (hasLeftSpring && !hasRightSpring) {
          next.spoolPosition = 1;
        } else if (
          left === 'manual_detent' &&
          userInput.toggledSwitches[comp.id] === false &&
          right === 'none'
        ) {
          next.spoolPosition = 0;
        } else if (
          right === 'manual_detent' &&
          userInput.toggledSwitches[`${comp.id}:right`] === false &&
          left === 'none'
        ) {
          next.spoolPosition = 1;
        }
      }
    }

    states[comp.id] = next;
  }

  // Check which nets have a port_plug
  const pluggedNets = new Set<number>();
  for (const comp of project.components) {
    const def = getComponentDef(comp.type);
    if (def?.behavior.kind === 'pneumatic_vent' && def.behavior.plugged) {
      const idx = getPortNetIdx(comp.id, def.behavior.port);
      if (idx !== undefined) pluggedNets.add(idx);
    }
  }

  // Sub-step pneumatic & cylinder dynamics for numerical stability
  const subSteps = 4;
  const subDtSec = dtMs / 1000 / subSteps;
  let currentNetPressures = new Float64Array(n);

  for (let step = 0; step < subSteps; step++) {
    const fixedPressures = new Map<number, number>();
    const edges: Array<{ a: number; b: number; gAB: number; gBA: number }> = [];

    // Add an implicit atmospheric sink node at index n
    const atmIdx = n;
    const totalNodes = n + 1;
    fixedPressures.set(atmIdx, 0);

    for (const comp of project.components) {
      const def = getComponentDef(comp.type);
      if (!def) continue;
      const bh = def.behavior;
      const st = states[comp.id];

      switch (bh.kind) {
        case 'pneumatic_source': {
          const idx = getPortNetIdx(comp.id, bh.port);
          const pBar = Math.max(0, Number(comp.params[bh.pressureBarParam] ?? 6));
          if (idx !== undefined) {
            fixedPressures.set(idx, pBar);
            st.portPressureBar = pBar;
          }
          break;
        }

        case 'pneumatic_vent': {
          const idx = getPortNetIdx(comp.id, bh.port);
          if (idx !== undefined && !bh.plugged) {
            edges.push({ a: idx, b: atmIdx, gAB: 5.0, gBA: 5.0 });
          }
          break;
        }

        case 'pneumatic_manifold': {
          for (let i = 0; i < bh.ports.length - 1; i++) {
            const a = getPortNetIdx(comp.id, bh.ports[i]);
            const b = getPortNetIdx(comp.id, bh.ports[i + 1]);
            if (a !== undefined && b !== undefined) {
              edges.push({ a, b, gAB: 10.0, gBA: 10.0 });
            }
          }
          break;
        }

        case 'pneumatic_regulator': {
          const inIdx = getPortNetIdx(comp.id, bh.inPort);
          const outIdx = getPortNetIdx(comp.id, bh.outPort);
          const maxBar = Math.max(0, Number(comp.params[bh.maxPressureParam] ?? 6));
          if (inIdx !== undefined && outIdx !== undefined) {
            const pIn = currentNetPressures[inIdx];
            if (pIn > 0.05) {
              fixedPressures.set(outIdx, Math.min(pIn, maxBar));
            }
          }
          break;
        }

        case 'directional_valve': {
          const p1 = getPortNetIdx(comp.id, bh.ports.p1);
          const p2 = getPortNetIdx(comp.id, bh.ports.p2);
          const p3 = getPortNetIdx(comp.id, bh.ports.p3);
          const p4 = bh.ports.p4 ? getPortNetIdx(comp.id, bh.ports.p4) : undefined;
          const p5 = bh.ports.p5 ? getPortNetIdx(comp.id, bh.ports.p5) : undefined;

          // Unconnected exhaust ports 3 & 5 vent to atmosphere; plugged exhausts stay sealed!
          const bindExhaust = (exIdx: number | undefined) => {
            if (exIdx === undefined) return;
            const netId = netIds[exIdx];
            const portsOnNet = netlist.pneumaticNetToPorts[netId] ?? [];
            if (portsOnNet.length === 1) {
              // Unconnected exhaust port vents freely to atmosphere
              edges.push({ a: exIdx, b: atmIdx, gAB: 4.0, gBA: 4.0 });
            } else if (pluggedNets.has(exIdx)) {
              st.exhaustBlocked = true;
            }
          };
          bindExhaust(p3);
          bindExhaust(p5);

          const addConn = (a: number | undefined, b: number | undefined) => {
            if (a !== undefined && b !== undefined) {
              edges.push({ a, b, gAB: 2.0, gBA: 2.0 });
            }
          };

          if (bh.valveType === '3_2') {
            if (st.spoolPosition === 1) {
              addConn(p1, p2);
            } else {
              addConn(p2, p3);
            }
          } else if (bh.valveType === '4_2') {
            if (st.spoolPosition === 1) {
              addConn(p1, p4);
              addConn(p2, p3);
            } else {
              addConn(p1, p2);
              addConn(p4, p3);
            }
          } else if (bh.valveType === '4_3') {
            if (st.spoolPosition === 1) {
              addConn(p1, p4);
              addConn(p2, p3);
            } else if (st.spoolPosition === 0) {
              addConn(p1, p2);
              addConn(p4, p3);
            }
            // Center (2): all blocked
          } else if (bh.valveType === '5_2') {
            if (st.spoolPosition === 1) {
              addConn(p1, p4);
              addConn(p2, p3);
            } else {
              addConn(p1, p2);
              addConn(p4, p5);
            }
          } else if (bh.valveType === '5_3') {
            if (st.spoolPosition === 1) {
              addConn(p1, p4);
              addConn(p2, p3);
            } else if (st.spoolPosition === 0) {
              addConn(p1, p2);
              addConn(p4, p5);
            }
            // Center (2): all blocked
          }
          break;
        }

        case 'flow_element': {
          if (bh.mode === 'throttle_check') {
            const i1 = getPortNetIdx(comp.id, '1');
            const i2 = getPortNetIdx(comp.id, '2');
            const pct = Math.max(5, Math.min(100, Number(comp.params.throttlePct ?? 40)));
            const oneWay = Boolean(comp.params.oneWay ?? true);
            const gThrottle = 2.0 * (pct / 100) * (pct / 100);
            if (i1 !== undefined && i2 !== undefined) {
              edges.push({
                a: i1,
                b: i2,
                gAB: oneWay ? 2.0 : gThrottle,
                gBA: gThrottle,
              });
            }
          } else if (bh.mode === 'check') {
            const i1 = getPortNetIdx(comp.id, '1');
            const i2 = getPortNetIdx(comp.id, '2');
            if (i1 !== undefined && i2 !== undefined) {
              edges.push({ a: i1, b: i2, gAB: 2.0, gBA: 0 });
            }
          } else if (bh.mode === 'shuttle_or') {
            const i1 = getPortNetIdx(comp.id, '1');
            const i12 = getPortNetIdx(comp.id, '1_2');
            const i2 = getPortNetIdx(comp.id, '2');
            if (i1 !== undefined && i2 !== undefined) {
              edges.push({ a: i1, b: i2, gAB: 1.5, gBA: 0 });
            }
            if (i12 !== undefined && i2 !== undefined) {
              edges.push({ a: i12, b: i2, gAB: 1.5, gBA: 0 });
            }
          } else if (bh.mode === 'and_dual') {
            const i1 = getPortNetIdx(comp.id, '1');
            const i12 = getPortNetIdx(comp.id, '1_2');
            const i2 = getPortNetIdx(comp.id, '2');
            if (i1 !== undefined && i12 !== undefined && i2 !== undefined) {
              const pA = currentNetPressures[i1];
              const pB = currentNetPressures[i12];
              if (pA > 0.3 && pB > 0.3) {
                fixedPressures.set(i2, Math.min(pA, pB));
              } else {
                edges.push({ a: i2, b: atmIdx, gAB: 1.0, gBA: 1.0 });
              }
            }
          }
          break;
        }

        case 'cylinder': {
          // Couple cylinder chambers as soft sources so we observe back-pressure and throttled exhaust
          const aIdx = getPortNetIdx(comp.id, bh.portA);
          if (aIdx !== undefined) {
            edges.push({ a: aIdx, b: atmIdx, gAB: 0.005, gBA: 0 });
          }
          if (bh.portB) {
            const bIdx = getPortNetIdx(comp.id, bh.portB);
            if (bIdx !== undefined) {
              edges.push({ a: bIdx, b: atmIdx, gAB: 0.005, gBA: 0 });
            }
          }
          break;
        }

        default:
          break;
      }
    }

    const initP = new Float64Array(totalNodes);
    initP.set(currentNetPressures);
    const solved = solvePneumaticGraph(totalNodes, fixedPressures, edges, initP);
    currentNetPressures = solved.slice(0, n);

    // Update cylinder chamber pressures & piston motion
    // Also detect effective upstream/exhaust conductance per cylinder port
    // Compute directional bottleneck conductance to atmosphere (exhaust) and from sources (supply)
    const calcExhaustConductance = (startIdx: number): number => {
      const best = new Float64Array(totalNodes);
      best[startIdx] = 100;
      const queue: number[] = [startIdx];
      while (queue.length > 0) {
        const cur = queue.shift()!;
        const curCap = best[cur];
        for (const edge of edges) {
          let next = -1;
          let g = 0;
          if (edge.a === cur && edge.gAB > 0) {
            next = edge.b;
            g = edge.gAB;
          } else if (edge.b === cur && edge.gBA > 0) {
            next = edge.a;
            g = edge.gBA;
          }
          if (next !== -1) {
            const cap = Math.min(curCap, g);
            if (cap > best[next] + 1e-6) {
              best[next] = cap;
              queue.push(next);
            }
          }
        }
      }
      return best[atmIdx];
    };

    const calcPortEffectiveG = (netIdx: number): { gUp: number; gEx: number; pUp: number } => {
      let sumGp = 0;
      let sumG = 0;
      for (const edge of edges) {
        if (edge.a === netIdx) {
          const g = solved[edge.b] >= solved[netIdx] ? edge.gBA : edge.gAB;
          if (g > 0.01) {
            sumG += g;
            sumGp += g * solved[edge.b];
          }
        } else if (edge.b === netIdx) {
          const g = solved[edge.a] >= solved[netIdx] ? edge.gAB : edge.gBA;
          if (g > 0.01) {
            sumG += g;
            sumGp += g * solved[edge.a];
          }
        }
      }
      return {
        gUp: sumG,
        gEx: calcExhaustConductance(netIdx),
        pUp: sumG > 1e-6 ? sumGp / sumG : solved[netIdx],
      };
    };

    for (const comp of project.components) {
      const def = getComponentDef(comp.type);
      if (!def || def.behavior.kind !== 'cylinder') continue;
      const bh = def.behavior;
      const st = states[comp.id];

      const strokeMm = Math.max(10, Number(comp.params[bh.strokeParam] ?? 100));
      const boreMm = Math.max(8, Number(comp.params[bh.boreParam] ?? 32));
      const loadN = Math.max(0, Number(comp.params[bh.loadNParam] ?? 20));

      const areaA = Math.PI * Math.pow(boreMm / 2000, 2); // m^2
      const areaB = areaA * 0.84;

      const idxA = getPortNetIdx(comp.id, bh.portA);
      const effA = idxA !== undefined ? calcPortEffectiveG(idxA) : { gUp: 0, gEx: 0, pUp: 0 };
      const idxB = bh.portB ? getPortNetIdx(comp.id, bh.portB) : undefined;
      const effB = idxB !== undefined ? calcPortEffectiveG(idxB) : { gUp: 0, gEx: 0, pUp: 0 };

      // Check overpressure
      if (effA.pUp > bh.maxPressureBar || effB.pUp > bh.maxPressureBar) {
        st.overPressure = true;
      }

      const pA = idxA !== undefined ? effA.pUp : 0;
      const pB = idxB !== undefined ? effB.pUp : 0;

      const gCapA = idxA !== undefined ? Math.min(1, effA.gUp / 1.5) : 0;
      const gCapB = idxB !== undefined ? Math.min(1, effB.gUp / 1.5) : 1;
      const gExA = idxA !== undefined ? Math.min(1, effA.gEx / 1.5) : 1;
      const gExB = idxB !== undefined ? Math.min(1, effB.gEx / 1.5) : 1;

      st.chamberAPressureBar = pA;
      st.chamberBPressureBar = pB;
      st.portPressureBar = Math.max(pA, pB);

      if (bh.acting === 'single') {
        const springForceN = 35 + 45 * st.pistonNorm;
        const pForceN = pA * 1e5 * areaA;
        const netForce = pForceN - springForceN - loadN;

        if (pA > 0.05 && pA < MIN_OPERATING_BAR && st.pistonNorm < 0.02) {
          st.lowPressure = true;
          st.pistonVelocityMmS = 0;
        } else if (netForce > 15 && st.pistonNorm < 1) {
          const vNormPerSec = Math.min(2.5, (netForce / 120) * Math.max(0.05, gCapA));
          st.pistonNorm = Math.min(1, st.pistonNorm + vNormPerSec * subDtSec);
          st.pistonVelocityMmS = vNormPerSec * strokeMm;
        } else if (pForceN < springForceN - 5 && st.pistonNorm > 0) {
          if (idxA !== undefined && effA.gEx < 0.01) {
            st.exhaustBlocked = true;
            st.pistonVelocityMmS = 0;
          } else {
            const vNormPerSec = Math.min(2.2, ((springForceN - pForceN) / 30) * Math.max(0.05, gExA));
            st.pistonNorm = Math.max(0, st.pistonNorm - vNormPerSec * subDtSec);
            st.pistonVelocityMmS = -vNormPerSec * strokeMm;
          }
        } else {
          st.pistonVelocityMmS = 0;
        }
      } else {
        // Double acting cylinder
        const fA = pA * 1e5 * areaA;
        const fB = pB * 1e5 * areaB;
        const fBreakaway = MIN_OPERATING_BAR * 1e5 * areaA * 0.6 + loadN * 0.5;
        const netForce = fA - fB;

        if (Math.max(pA, pB) > 0.05 && Math.max(pA, pB) < MIN_OPERATING_BAR) {
          st.lowPressure = true;
          st.pistonVelocityMmS = 0;
        } else if (netForce > fBreakaway && st.pistonNorm < 1) {
          if (idxB !== undefined && effB.gEx < 0.01) {
            st.exhaustBlocked = true;
            st.pistonVelocityMmS = 0;
          } else {
            const flowLimit = Math.min(Math.max(0.05, gCapA), Math.max(0.03, gExB));
            const vNormPerSec = Math.min(2.8, (netForce / 140) * flowLimit);
            st.pistonNorm = Math.min(1, st.pistonNorm + vNormPerSec * subDtSec);
            st.pistonVelocityMmS = vNormPerSec * strokeMm;
          }
        } else if (-netForce > fBreakaway && st.pistonNorm > 0) {
          if (idxA !== undefined && effA.gEx < 0.01) {
            st.exhaustBlocked = true;
            st.pistonVelocityMmS = 0;
          } else {
            const flowLimit = Math.min(Math.max(0.05, gCapB), Math.max(0.03, gExA));
            const vNormPerSec = Math.min(2.8, (-netForce / 140) * flowLimit);
            st.pistonNorm = Math.max(0, st.pistonNorm - vNormPerSec * subDtSec);
            st.pistonVelocityMmS = -vNormPerSec * strokeMm;
          }
        } else {
          st.pistonVelocityMmS = 0;
        }
      }

      st.pistonMm = Math.round(st.pistonNorm * strokeMm * 10) / 10;
    }
  }

  // Valve supply check (P-002): port 1 not connected to any pressurized supply
  for (const comp of project.components) {
    const def = getComponentDef(comp.type);
    if (!def) continue;
    const st = states[comp.id];
    if (def.behavior.kind === 'directional_valve') {
      const p1Idx = getPortNetIdx(comp.id, def.behavior.ports.p1);
      if (p1Idx === undefined) {
        st.supplyMissing = true;
      } else {
        const netId = netIds[p1Idx];
        const portsOnNet = netlist.pneumaticNetToPorts[netId] ?? [];
        if (portsOnNet.length <= 1 || currentNetPressures[p1Idx] < 0.05) {
          st.supplyMissing = true;
        }
      }
      const p14Idx = def.behavior.ports.p14
        ? getPortNetIdx(comp.id, def.behavior.ports.p14)
        : undefined;
      const p12Idx = def.behavior.ports.p12
        ? getPortNetIdx(comp.id, def.behavior.ports.p12)
        : undefined;
      st.pilot14Bar = p14Idx !== undefined ? currentNetPressures[p14Idx] : 0;
      st.pilot12Bar = p12Idx !== undefined ? currentNetPressures[p12Idx] : 0;
    } else if (def.behavior.kind === 'pneumatic_gauge') {
      const idx = getPortNetIdx(comp.id, def.behavior.port);
      st.portPressureBar = idx !== undefined ? Math.round(currentNetPressures[idx] * 100) / 100 : 0;
    }
  }

  const netPressuresBar: Record<string, number> = {};
  for (let i = 0; i < n; i++) {
    netPressuresBar[netIds[i]] = Math.round(currentNetPressures[i] * 100) / 100;
  }

  const wireStates: PneumaticSolveOutput['wireStates'] = {};
  for (const wire of project.wires) {
    if (wire.domain !== 'pneumatic') continue;
    const netId = netlist.pneumaticPortToNet[makePortKey(wire.from.componentId, wire.from.portId)];
    const pBar = netId ? (netPressuresBar[netId] ?? 0) : 0;
    wireStates[wire.id] = {
      pressureBar: pBar,
      flowRate: pBar > 0.2 ? 1 : 0,
      faulted: false,
    };
  }

  return {
    netPressuresBar,
    componentStates: states,
    wireStates,
  };
}
