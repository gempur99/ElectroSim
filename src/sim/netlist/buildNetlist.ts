import { getComponentDef } from '../../library/registry';
import { makePortKey } from '../../model/geometry';
import type { DiagnosticItem, Domain, Project } from '../../model/types';

export interface NetlistResult {
  electricPortToNet: Record<string, string>;
  electricNetToPorts: Record<string, string[]>;
  electricNetWires: Record<string, string[]>;
  pneumaticPortToNet: Record<string, string>;
  pneumaticNetToPorts: Record<string, string[]>;
  pneumaticNetWires: Record<string, string[]>;
  domainMismatchWires: DiagnosticItem[];
}

class UnionFind {
  private parent: number[];

  constructor(size: number) {
    this.parent = Array.from({ length: size }, (_, i) => i);
  }

  find(x: number): number {
    let root = x;
    while (this.parent[root] !== root) {
      root = this.parent[root];
    }
    let curr = x;
    while (curr !== root) {
      const next = this.parent[curr];
      this.parent[curr] = root;
      curr = next;
    }
    return root;
  }

  union(a: number, b: number): void {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) {
      this.parent[rb] = ra;
    }
  }
}

function resolveDomainNets(
  portKeys: string[],
  wires: Array<{ id: string; fromKey: string; toKey: string }>,
  prefix: string,
): {
  portToNet: Record<string, string>;
  netToPorts: Record<string, string[]>;
  netWires: Record<string, string[]>;
} {
  const keyToIdx = new Map<string, number>();
  portKeys.forEach((k, i) => keyToIdx.set(k, i));

  const uf = new UnionFind(portKeys.length);
  for (const w of wires) {
    const ia = keyToIdx.get(w.fromKey);
    const ib = keyToIdx.get(w.toKey);
    if (ia !== undefined && ib !== undefined) {
      uf.union(ia, ib);
    }
  }

  const rootToNetId = new Map<number, string>();
  const portToNet: Record<string, string> = {};
  const netToPorts: Record<string, string[]> = {};
  const netWires: Record<string, string[]> = {};

  let counter = 0;
  portKeys.forEach((key, idx) => {
    const root = uf.find(idx);
    let netId = rootToNetId.get(root);
    if (!netId) {
      netId = `${prefix}_${counter++}`;
      rootToNetId.set(root, netId);
      netToPorts[netId] = [];
      netWires[netId] = [];
    }
    portToNet[key] = netId;
    netToPorts[netId].push(key);
  });

  for (const w of wires) {
    const netId = portToNet[w.fromKey];
    if (netId) {
      netWires[netId].push(w.id);
    }
  }

  return { portToNet, netToPorts, netWires };
}

export function buildNetlist(project: Project): NetlistResult {
  const electricPorts: string[] = [];
  const pneumaticPorts: string[] = [];
  const portDomainMap = new Map<string, Domain>();

  for (const comp of project.components) {
    const def = getComponentDef(comp.type);
    if (!def) continue;
    for (const port of def.ports) {
      const key = makePortKey(comp.id, port.id);
      portDomainMap.set(key, port.domain);
      if (port.domain === 'electric') {
        electricPorts.push(key);
      } else {
        pneumaticPorts.push(key);
      }
    }
  }

  const elecWires: Array<{ id: string; fromKey: string; toKey: string }> = [];
  const pneuWires: Array<{ id: string; fromKey: string; toKey: string }> = [];
  const domainMismatchWires: DiagnosticItem[] = [];

  for (const wire of project.wires) {
    const fromKey = makePortKey(wire.from.componentId, wire.from.portId);
    const toKey = makePortKey(wire.to.componentId, wire.to.portId);
    const dFrom = portDomainMap.get(fromKey);
    const dTo = portDomainMap.get(toKey);

    if (!dFrom || !dTo) continue;

    if (dFrom !== dTo || dFrom !== wire.domain) {
      domainMismatchWires.push({
        id: `diag_domain_${wire.id}`,
        code: 'E-000',
        severity: 'error',
        domain: 'coupled',
        titleKey: 'diag.domain_mismatch.title',
        messageKey: 'diag.domain_mismatch.msg',
        componentIds: [wire.from.componentId, wire.to.componentId],
        wireIds: [wire.id],
      });
      continue;
    }

    if (wire.domain === 'electric') {
      elecWires.push({ id: wire.id, fromKey, toKey });
    } else {
      pneuWires.push({ id: wire.id, fromKey, toKey });
    }
  }

  const elec = resolveDomainNets(electricPorts, elecWires, 'eNet');
  const pneu = resolveDomainNets(pneumaticPorts, pneuWires, 'pNet');

  return {
    electricPortToNet: elec.portToNet,
    electricNetToPorts: elec.netToPorts,
    electricNetWires: elec.netWires,
    pneumaticPortToNet: pneu.portToNet,
    pneumaticNetToPorts: pneu.netToPorts,
    pneumaticNetWires: pneu.netWires,
    domainMismatchWires,
  };
}
