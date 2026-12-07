import { describe, expect, it } from 'vitest';
import { ALL_COMPONENTS, buildDefaultParams, generateNextLabel, getComponentDef } from '../../src/library/registry';
import type { ComponentInstance, Project, Wire } from '../../src/model/types';
import { isValvePortVisible, resolveValveControls } from '../../src/model/valveControls';
import { buildNetlist } from '../../src/sim/netlist/buildNetlist';
import { createEmptyInput, SimulationEngine } from '../../src/sim/SimulationEngine';

function makeBaseProject(components: ComponentInstance[], wires: Wire[]): Project {
  return {
    version: '1.0',
    name: 'unit-test',
    components,
    wires,
    settings: { gridSnap: true, units: 'metric', layerFilter: 'all' },
  };
}

describe('Netlist & Domain Validation', () => {
  it('detects cross-domain wires (electric to pneumatic)', () => {
    const project = makeBaseProject(
      [
        { id: 'g1', type: 'dc_source', label: 'G1', x: 0, y: 0, rotation: 0, mirrored: false, params: { voltage: 24 } },
        { id: 'a1', type: 'cylinder_single', label: '1A1', x: 200, y: 0, rotation: 0, mirrored: false, params: { strokeMm: 100, boreMm: 32, loadN: 20 } },
      ],
      [
        {
          id: 'bad_wire',
          domain: 'electric',
          from: { componentId: 'g1', portId: '+' },
          to: { componentId: 'a1', portId: 'A' },
          waypoints: [],
        },
      ],
    );
    const netlist = buildNetlist(project);
    expect(netlist.domainMismatchWires).toHaveLength(1);
    expect(netlist.domainMismatchWires[0].code).toBe('E-000');
  });

  it('merges multi-wire junctions into one electrical net', () => {
    const project = makeBaseProject(
      [
        { id: 'g1', type: 'dc_source', label: 'G1', x: 0, y: 0, rotation: 0, mirrored: false, params: { voltage: 24 } },
        { id: 'h1', type: 'indicator_lamp', label: 'H1', x: 100, y: 100, rotation: 0, mirrored: false, params: { ratedVoltage: 24 } },
        { id: 'h2', type: 'indicator_lamp', label: 'H2', x: 200, y: 100, rotation: 0, mirrored: false, params: { ratedVoltage: 24 } },
      ],
      [
        { id: 'w1', domain: 'electric', from: { componentId: 'g1', portId: '+' }, to: { componentId: 'h1', portId: 'X1' }, waypoints: [] },
        { id: 'w2', domain: 'electric', from: { componentId: 'g1', portId: '+' }, to: { componentId: 'h2', portId: 'X1' }, waypoints: [] },
      ],
    );
    const netlist = buildNetlist(project);
    expect(netlist.electricPortToNet['g1:+']).toBe(netlist.electricPortToNet['h1:X1']);
    expect(netlist.electricPortToNet['g1:+']).toBe(netlist.electricPortToNet['h2:X1']);
  });
});

describe('Fault Detector Coverage', () => {
  it('detects E-003 when 230 VAC is applied to a 24 VDC relay coil', () => {
    const project = makeBaseProject(
      [
        { id: 'g1', type: 'ac_1ph_source', label: 'G1', x: 0, y: 0, rotation: 0, mirrored: false, params: { voltage: 230 } },
        { id: 'k1', type: 'relay_dpdt', label: 'K1', x: 100, y: 100, rotation: 0, mirrored: false, params: { ratedVoltage: 24, currentType: 'DC' } },
      ],
      [
        { id: 'w1', domain: 'electric', from: { componentId: 'g1', portId: 'L' }, to: { componentId: 'k1', portId: 'A1' }, waypoints: [] },
        { id: 'w2', domain: 'electric', from: { componentId: 'g1', portId: 'N' }, to: { componentId: 'k1', portId: 'A2' }, waypoints: [] },
      ],
    );
    const engine = new SimulationEngine(project);
    const snap = engine.step(20);
    expect(snap.diagnostics.some((d) => d.code === 'E-003')).toBe(true);
    expect(snap.components['k1'].energized).toBe(false);
  });

  it('detects E-006 on 3-phase motor phase loss', () => {
    const project = makeBaseProject(
      [
        { id: 'g1', type: 'ac_3ph_source', label: 'G1', x: 0, y: 0, rotation: 0, mirrored: false, params: { voltage: 400 } },
        { id: 'm1', type: 'motor_3ph', label: 'M1', x: 100, y: 100, rotation: 0, mirrored: false, params: { ratedVoltage: 400, loadFactor: 1 } },
      ],
      [
        { id: 'w1', domain: 'electric', from: { componentId: 'g1', portId: 'L1' }, to: { componentId: 'm1', portId: 'U1' }, waypoints: [] },
        { id: 'w2', domain: 'electric', from: { componentId: 'g1', portId: 'L2' }, to: { componentId: 'm1', portId: 'V1' }, waypoints: [] },
      ],
    );
    const engine = new SimulationEngine(project);
    const snap = engine.step(20);
    expect(snap.diagnostics.some((d) => d.code === 'E-006')).toBe(true);
    expect(snap.components['m1'].motorRpm).toBe(0);
  });

  it('detects P-002 when directional valve supply port 1 is unconnected', () => {
    const project = makeBaseProject(
      [
        { id: 'v1', type: 'valve_32_manual', label: '1V1', x: 0, y: 0, rotation: 0, mirrored: false, params: {} },
      ],
      [],
    );
    const engine = new SimulationEngine(project);
    const snap = engine.step(10);
    expect(snap.diagnostics.some((d) => d.code === 'P-002')).toBe(true);
  });

  it('detects P-003 when exhaust port 3 is plugged', () => {
    const project = makeBaseProject(
      [
        { id: 'z1', type: 'compressor', label: '0Z1', x: 0, y: 0, rotation: 0, mirrored: false, params: { pressureBar: 6 } },
        { id: 'v1', type: 'valve_52_single', label: '1V1', x: 100, y: 0, rotation: 0, mirrored: false, params: { solenoid14: 'Y1' } },
        { id: 'p1', type: 'port_plug', label: 'Z1', x: 100, y: 100, rotation: 0, mirrored: false, params: {} },
        { id: 'a1', type: 'cylinder_double', label: '1A1', x: 100, y: -100, rotation: 0, mirrored: false, params: { strokeMm: 100, boreMm: 32, loadN: 20 } },
      ],
      [
        { id: 'w1', domain: 'pneumatic', from: { componentId: 'z1', portId: '1' }, to: { componentId: 'v1', portId: '1' }, waypoints: [] },
        { id: 'w2', domain: 'pneumatic', from: { componentId: 'v1', portId: '3' }, to: { componentId: 'p1', portId: '1' }, waypoints: [] },
        { id: 'w3', domain: 'pneumatic', from: { componentId: 'v1', portId: '4' }, to: { componentId: 'a1', portId: 'A' }, waypoints: [] },
        { id: 'w4', domain: 'pneumatic', from: { componentId: 'v1', portId: '2' }, to: { componentId: 'a1', portId: 'B' }, waypoints: [] },
      ],
    );
    const engine = new SimulationEngine(project);
    const snap = engine.step(20);
    expect(snap.diagnostics.some((d) => d.code === 'P-003')).toBe(true);
  });

  it('detects P-004 when cylinder pressure exceeds 8 bar rating', () => {
    const project = makeBaseProject(
      [
        { id: 'z1', type: 'compressor', label: '0Z1', x: 0, y: 0, rotation: 0, mirrored: false, params: { pressureBar: 10 } },
        { id: 'a1', type: 'cylinder_single', label: '1A1', x: 100, y: 0, rotation: 0, mirrored: false, params: { strokeMm: 100, boreMm: 32, loadN: 20 } },
      ],
      [
        { id: 'w1', domain: 'pneumatic', from: { componentId: 'z1', portId: '1' }, to: { componentId: 'a1', portId: 'A' }, waypoints: [] },
      ],
    );
    const engine = new SimulationEngine(project);
    const snap = engine.step(20);
    expect(snap.diagnostics.some((d) => d.code === 'P-004')).toBe(true);
  });

  it('operates standalone contact_no and contact_nc when target coil energizes', () => {
    const project = makeBaseProject(
      [
        { id: 'g1', type: 'dc_source', label: 'G1', x: 0, y: 0, rotation: 0, mirrored: false, params: { voltage: 24 } },
        { id: 's1', type: 'toggle_switch', label: 'S1', x: 100, y: 0, rotation: 0, mirrored: false, params: { defaultClosed: false } },
        { id: 'k1', type: 'relay_dpdt', label: 'K1', x: 100, y: 100, rotation: 0, mirrored: false, params: { ratedVoltage: 24, currentType: 'DC' } },
        { id: 'c_no', type: 'contact_no', label: 'K2', x: 240, y: 40, rotation: 0, mirrored: false, params: { targetCoil: 'K1' } },
        { id: 'c_nc', type: 'contact_nc', label: 'K3', x: 340, y: 40, rotation: 0, mirrored: false, params: { targetCoil: 'K1' } },
        { id: 'h1', type: 'indicator_lamp', label: 'H1', x: 240, y: 160, rotation: 0, mirrored: false, params: { ratedVoltage: 24 } },
        { id: 'h2', type: 'indicator_lamp', label: 'H2', x: 340, y: 160, rotation: 0, mirrored: false, params: { ratedVoltage: 24 } },
      ],
      [
        { id: 'w1', domain: 'electric', from: { componentId: 'g1', portId: '+' }, to: { componentId: 's1', portId: '13' }, waypoints: [] },
        { id: 'w2', domain: 'electric', from: { componentId: 's1', portId: '14' }, to: { componentId: 'k1', portId: 'A1' }, waypoints: [] },
        { id: 'w3', domain: 'electric', from: { componentId: 'k1', portId: 'A2' }, to: { componentId: 'g1', portId: '-' }, waypoints: [] },
        { id: 'w4', domain: 'electric', from: { componentId: 'g1', portId: '+' }, to: { componentId: 'c_no', portId: '13' }, waypoints: [] },
        { id: 'w5', domain: 'electric', from: { componentId: 'c_no', portId: '14' }, to: { componentId: 'h1', portId: 'X1' }, waypoints: [] },
        { id: 'w6', domain: 'electric', from: { componentId: 'h1', portId: 'X2' }, to: { componentId: 'g1', portId: '-' }, waypoints: [] },
        { id: 'w7', domain: 'electric', from: { componentId: 'g1', portId: '+' }, to: { componentId: 'c_nc', portId: '11' }, waypoints: [] },
        { id: 'w8', domain: 'electric', from: { componentId: 'c_nc', portId: '12' }, to: { componentId: 'h2', portId: 'X1' }, waypoints: [] },
        { id: 'w9', domain: 'electric', from: { componentId: 'h2', portId: 'X2' }, to: { componentId: 'g1', portId: '-' }, waypoints: [] },
      ],
    );
    const engine = new SimulationEngine(project);
    let snap = engine.step(20);
    // At rest: K1 off -> H1 off (NO), H2 on (NC)
    expect(snap.components['k1'].energized).toBe(false);
    expect(snap.components['h1'].energized).toBe(false);
    expect(snap.components['h2'].energized).toBe(true);

    // Close S1 -> K1 energizes -> NO closes (H1 on), NC opens (H2 off)
    engine.setInput({
      ...createEmptyInput(),
      toggledSwitches: { s1: true },
    });
    for (let i = 0; i < 4; i++) snap = engine.step(10);
    expect(snap.components['k1'].energized).toBe(true);
    expect(snap.components['c_no'].active).toBe(true);
    expect(snap.components['c_nc'].active).toBe(true);
    expect(snap.components['h1'].energized).toBe(true);
    expect(snap.components['h2'].energized).toBe(false);
  });

  it('operates standalone relay_coil (24VDC) and contactor_coil (230VAC) with linked contacts', () => {
    const project = makeBaseProject(
      [
        { id: 'gdc', type: 'dc_source', label: 'G1', x: 0, y: 0, rotation: 0, mirrored: false, params: { voltage: 24 } },
        { id: 'gac', type: 'ac_1ph_source', label: 'G2', x: 0, y: 200, rotation: 0, mirrored: false, params: { voltage: 230 } },
        { id: 'kr', type: 'relay_coil', label: 'K1', x: 100, y: 0, rotation: 0, mirrored: false, params: { ratedVoltage: 24, currentType: 'DC' } },
        { id: 'km', type: 'contactor_coil', label: 'K2', x: 100, y: 200, rotation: 0, mirrored: false, params: { ratedVoltage: 230, currentType: 'AC' } },
        { id: 'c1', type: 'contact_no', label: 'K1_NO', x: 220, y: 0, rotation: 0, mirrored: false, params: { targetCoil: 'K1' } },
        { id: 'c2', type: 'contact_no', label: 'K2_NO', x: 220, y: 200, rotation: 0, mirrored: false, params: { targetCoil: 'K2' } },
        { id: 'h1', type: 'indicator_lamp', label: 'H1', x: 320, y: 0, rotation: 0, mirrored: false, params: { ratedVoltage: 24 } },
        { id: 'h2', type: 'indicator_lamp', label: 'H2', x: 320, y: 200, rotation: 0, mirrored: false, params: { ratedVoltage: 230 } },
      ],
      [
        { id: 'w1', domain: 'electric', from: { componentId: 'gdc', portId: '+' }, to: { componentId: 'kr', portId: 'A1' }, waypoints: [] },
        { id: 'w2', domain: 'electric', from: { componentId: 'kr', portId: 'A2' }, to: { componentId: 'gdc', portId: '-' }, waypoints: [] },
        { id: 'w3', domain: 'electric', from: { componentId: 'gdc', portId: '+' }, to: { componentId: 'c1', portId: '13' }, waypoints: [] },
        { id: 'w4', domain: 'electric', from: { componentId: 'c1', portId: '14' }, to: { componentId: 'h1', portId: 'X1' }, waypoints: [] },
        { id: 'w5', domain: 'electric', from: { componentId: 'h1', portId: 'X2' }, to: { componentId: 'gdc', portId: '-' }, waypoints: [] },
        { id: 'w6', domain: 'electric', from: { componentId: 'gac', portId: 'L' }, to: { componentId: 'km', portId: 'A1' }, waypoints: [] },
        { id: 'w7', domain: 'electric', from: { componentId: 'km', portId: 'A2' }, to: { componentId: 'gac', portId: 'N' }, waypoints: [] },
        { id: 'w8', domain: 'electric', from: { componentId: 'gac', portId: 'L' }, to: { componentId: 'c2', portId: '13' }, waypoints: [] },
        { id: 'w9', domain: 'electric', from: { componentId: 'c2', portId: '14' }, to: { componentId: 'h2', portId: 'X1' }, waypoints: [] },
        { id: 'w10', domain: 'electric', from: { componentId: 'h2', portId: 'X2' }, to: { componentId: 'gac', portId: 'N' }, waypoints: [] },
      ],
    );
    const engine = new SimulationEngine(project);
    let snap = engine.step(10);
    for (let i = 0; i < 4; i++) snap = engine.step(10);
    expect(snap.components['kr'].energized).toBe(true);
    expect(snap.components['km'].energized).toBe(true);
    expect(snap.components['c1'].active).toBe(true);
    expect(snap.components['c2'].active).toBe(true);
    expect(snap.components['h1'].energized).toBe(true);
    expect(snap.components['h2'].energized).toBe(true);
    expect(snap.diagnostics).toHaveLength(0);
  });

  it('provides plain (polos) KKA valves by default and supports dynamic left/right control methods', () => {
    const def52 = getComponentDef('valve_52')!;
    const def32 = getComponentDef('valve_32')!;
    const plain52: ComponentInstance = {
      id: 'v52',
      type: 'valve_52',
      label: '1V1',
      x: 100,
      y: 0,
      rotation: 0,
      mirrored: false,
      params: buildDefaultParams(def52),
    };
    expect(resolveValveControls(plain52, def52)).toEqual({ left: 'none', right: 'none' });
    expect(isValvePortVisible('14', plain52, def52)).toBe(false);
    expect(isValvePortVisible('12', plain52, def52)).toBe(false);
    expect(isValvePortVisible('1', plain52, def52)).toBe(true);

    // Test manual pushbutton + spring on plain valve_32
    const manual32: ComponentInstance = {
      id: 'v32',
      type: 'valve_32',
      label: '1V2',
      x: 0,
      y: 0,
      rotation: 0,
      mirrored: false,
      params: { ...buildDefaultParams(def32), leftControl: 'manual_button', rightControl: 'spring' },
    };
    const manualProject = makeBaseProject(
      [
        { id: 'z1', type: 'compressor', label: '0Z1', x: 0, y: 0, rotation: 0, mirrored: false, params: { pressureBar: 6 } },
        manual32,
        { id: 'a1', type: 'cylinder_single', label: '1A1', x: 200, y: 0, rotation: 0, mirrored: false, params: { strokeMm: 100, boreMm: 32, loadN: 20 } },
      ],
      [
        { id: 'w1', domain: 'pneumatic', from: { componentId: 'z1', portId: '1' }, to: { componentId: 'v32', portId: '1' }, waypoints: [] },
        { id: 'w2', domain: 'pneumatic', from: { componentId: 'v32', portId: '2' }, to: { componentId: 'a1', portId: 'A' }, waypoints: [] },
      ],
    );
    const manualEngine = new SimulationEngine(manualProject);
    let snap = manualEngine.step(20);
    expect(snap.components['v32'].spoolPosition).toBe(0);

    manualEngine.setInput({ ...createEmptyInput(), pressedSwitches: { v32: true } });
    for (let i = 0; i < 6; i++) snap = manualEngine.step(20);
    expect(snap.components['v32'].spoolPosition).toBe(1);
    expect(snap.components['a1'].pistonNorm).toBeGreaterThan(0.1);

    manualEngine.setInput(createEmptyInput());
    snap = manualEngine.step(20);
    expect(snap.components['v32'].spoolPosition).toBe(0);

    // Test pneumatic_pilot + spring on plain valve_52 and pilot port visibility
    const pilot52: ComponentInstance = {
      ...plain52,
      params: { ...plain52.params, leftControl: 'pneumatic_pilot', rightControl: 'spring' },
    };
    expect(isValvePortVisible('14', pilot52, def52)).toBe(true);
    expect(isValvePortVisible('12', pilot52, def52)).toBe(false);

    const pilotProject = makeBaseProject(
      [
        { id: 'z1', type: 'compressor', label: '0Z1', x: 0, y: 0, rotation: 0, mirrored: false, params: { pressureBar: 6 } },
        pilot52,
        { id: 'a2', type: 'cylinder_double', label: '2A1', x: 220, y: 0, rotation: 0, mirrored: false, params: { strokeMm: 100, boreMm: 32, loadN: 20 } },
      ],
      [
        { id: 'w1', domain: 'pneumatic', from: { componentId: 'z1', portId: '1' }, to: { componentId: 'v52', portId: '1' }, waypoints: [] },
        { id: 'w2', domain: 'pneumatic', from: { componentId: 'z1', portId: '1' }, to: { componentId: 'v52', portId: '14' }, waypoints: [] },
        { id: 'w3', domain: 'pneumatic', from: { componentId: 'v52', portId: '4' }, to: { componentId: 'a2', portId: 'A' }, waypoints: [] },
        { id: 'w4', domain: 'pneumatic', from: { componentId: 'v52', portId: '2' }, to: { componentId: 'a2', portId: 'B' }, waypoints: [] },
      ],
    );
    const pilotEngine = new SimulationEngine(pilotProject);
    snap = pilotEngine.step(20); // samples pilot14Bar = 6 bar
    for (let i = 0; i < 6; i++) snap = pilotEngine.step(20); // reacts to pilot14Bar and extends
    expect(snap.components['v52'].spoolPosition).toBe(1);
    expect(snap.components['a2'].pistonNorm).toBeGreaterThan(0.1);
  });

  it('supports plain configurable KKA 4/2 and KKA 4/3 directional valves', () => {
    const visibleValves = ALL_COMPONENTS.filter(
      (c) => c.category === 'pneu_valves' && !c.hiddenInLibrary,
    ).map((c) => c.type);
    expect(visibleValves).toEqual(['valve_32', 'valve_42', 'valve_43', 'valve_52', 'valve_53']);

    const def42 = getComponentDef('valve_42')!;
    const def43 = getComponentDef('valve_43')!;

    const v42: ComponentInstance = {
      id: 'v42',
      type: 'valve_42',
      label: '1V1',
      x: 100,
      y: 0,
      rotation: 0,
      mirrored: false,
      params: { ...buildDefaultParams(def42), leftControl: 'manual_button', rightControl: 'spring' },
    };
    const p42 = makeBaseProject(
      [
        { id: 'z1', type: 'compressor', label: '0Z1', x: 0, y: 0, rotation: 0, mirrored: false, params: { pressureBar: 6 } },
        v42,
        { id: 'a1', type: 'cylinder_double', label: '1A1', x: 240, y: 0, rotation: 0, mirrored: false, params: { strokeMm: 100, boreMm: 32, loadN: 20 } },
      ],
      [
        { id: 'w1', domain: 'pneumatic', from: { componentId: 'z1', portId: '1' }, to: { componentId: 'v42', portId: '1' }, waypoints: [] },
        { id: 'w2', domain: 'pneumatic', from: { componentId: 'v42', portId: '4' }, to: { componentId: 'a1', portId: 'A' }, waypoints: [] },
        { id: 'w3', domain: 'pneumatic', from: { componentId: 'v42', portId: '2' }, to: { componentId: 'a1', portId: 'B' }, waypoints: [] },
      ],
    );
    const e42 = new SimulationEngine(p42);
    let snap = e42.step(20);
    expect(snap.components['v42'].spoolPosition).toBe(0);

    e42.setInput({ ...createEmptyInput(), pressedSwitches: { v42: true } });
    for (let i = 0; i < 6; i++) snap = e42.step(20);
    expect(snap.components['v42'].spoolPosition).toBe(1);
    expect(snap.components['a1'].pistonNorm).toBeGreaterThan(0.1);

    e42.setInput(createEmptyInput());
    for (let i = 0; i < 6; i++) snap = e42.step(20);
    expect(snap.components['v42'].spoolPosition).toBe(0);

    // 4/3 center-closed valve with manual detent on left and right
    const v43: ComponentInstance = {
      id: 'v43',
      type: 'valve_43',
      label: '2V1',
      x: 100,
      y: 0,
      rotation: 0,
      mirrored: false,
      params: { ...buildDefaultParams(def43), leftControl: 'manual_detent', rightControl: 'manual_detent' },
    };
    const p43 = makeBaseProject(
      [
        { id: 'z1', type: 'compressor', label: '0Z1', x: 0, y: 0, rotation: 0, mirrored: false, params: { pressureBar: 6 } },
        v43,
        { id: 'a2', type: 'cylinder_double', label: '2A1', x: 260, y: 0, rotation: 0, mirrored: false, params: { strokeMm: 100, boreMm: 32, loadN: 20 } },
      ],
      [
        { id: 'w1', domain: 'pneumatic', from: { componentId: 'z1', portId: '1' }, to: { componentId: 'v43', portId: '1' }, waypoints: [] },
        { id: 'w2', domain: 'pneumatic', from: { componentId: 'v43', portId: '4' }, to: { componentId: 'a2', portId: 'A' }, waypoints: [] },
        { id: 'w3', domain: 'pneumatic', from: { componentId: 'v43', portId: '2' }, to: { componentId: 'a2', portId: 'B' }, waypoints: [] },
      ],
    );
    const e43 = new SimulationEngine(p43);
    snap = e43.step(20);
    expect(snap.components['v43'].spoolPosition).toBe(2);
    expect(snap.components['a2'].pistonNorm).toBe(0);

    e43.setInput({ ...createEmptyInput(), toggledSwitches: { v43: true } });
    for (let i = 0; i < 6; i++) snap = e43.step(20);
    expect(snap.components['v43'].spoolPosition).toBe(1);
    const midPos = snap.components['a2'].pistonNorm;
    expect(midPos).toBeGreaterThan(0.1);

    // Release to center-closed: spool centers at 2 and holds piston
    e43.setInput(createEmptyInput());
    for (let i = 0; i < 3; i++) snap = e43.step(20);
    expect(snap.components['v43'].spoolPosition).toBe(2);

    // Actuate right side (12): retracts piston toward 0
    e43.setInput({ ...createEmptyInput(), toggledSwitches: { 'v43:right': true } });
    for (let i = 0; i < 6; i++) snap = e43.step(20);
    expect(snap.components['v43'].spoolPosition).toBe(0);
    expect(snap.components['a2'].pistonNorm).toBeLessThan(midPos);
  });

  it('switches NO (13-14) and NC (21-22) simultaneously on push_button_no_nc', () => {
    const project = makeBaseProject(
      [
        { id: 'g1', type: 'dc_source', label: 'G1', x: 0, y: 0, rotation: 0, mirrored: false, params: { voltage: 24 } },
        { id: 'pb', type: 'push_button_no_nc', label: 'S1', x: 100, y: 80, rotation: 0, mirrored: false, params: {} },
        { id: 'h_no', type: 'indicator_lamp', label: 'H1', x: 100, y: 200, rotation: 0, mirrored: false, params: { ratedVoltage: 24 } },
        { id: 'h_nc', type: 'indicator_lamp', label: 'H2', x: 180, y: 200, rotation: 0, mirrored: false, params: { ratedVoltage: 24 } },
      ],
      [
        { id: 'w1', domain: 'electric', from: { componentId: 'g1', portId: '+' }, to: { componentId: 'pb', portId: '13' }, waypoints: [] },
        { id: 'w2', domain: 'electric', from: { componentId: 'pb', portId: '14' }, to: { componentId: 'h_no', portId: 'X1' }, waypoints: [] },
        { id: 'w3', domain: 'electric', from: { componentId: 'h_no', portId: 'X2' }, to: { componentId: 'g1', portId: '-' }, waypoints: [] },
        { id: 'w4', domain: 'electric', from: { componentId: 'g1', portId: '+' }, to: { componentId: 'pb', portId: '21' }, waypoints: [] },
        { id: 'w5', domain: 'electric', from: { componentId: 'pb', portId: '22' }, to: { componentId: 'h_nc', portId: 'X1' }, waypoints: [] },
        { id: 'w6', domain: 'electric', from: { componentId: 'h_nc', portId: 'X2' }, to: { componentId: 'g1', portId: '-' }, waypoints: [] },
      ],
    );
    const engine = new SimulationEngine(project);
    let snap = engine.step(20);
    // Released: NO open (H1 off), NC closed (H2 on)
    expect(snap.components['pb'].closed).toBe(false);
    expect(snap.components['h_no'].energized).toBe(false);
    expect(snap.components['h_nc'].energized).toBe(true);

    // Pressed: NO closes (H1 on), NC opens (H2 off)
    engine.setInput({ ...createEmptyInput(), pressedSwitches: { pb: true } });
    snap = engine.step(20);
    expect(snap.components['pb'].closed).toBe(true);
    expect(snap.components['h_no'].energized).toBe(true);
    expect(snap.components['h_nc'].energized).toBe(false);

    // Released again: springs back to rest
    engine.setInput(createEmptyInput());
    snap = engine.step(20);
    expect(snap.components['pb'].closed).toBe(false);
    expect(snap.components['h_no'].energized).toBe(false);
    expect(snap.components['h_nc'].energized).toBe(true);
    expect(snap.diagnostics).toHaveLength(0);
  });

  it('activates and deactivates unwired power-side contactor_3p when control contactor_coil shares the same address', () => {
    const project = makeBaseProject(
      [
        // Control circuit (230VAC): Start-Stop self-holding driving contactor_coil KM1
        { id: 'g_ctrl', type: 'ac_1ph_source', label: 'G1', x: 0, y: 0, rotation: 0, mirrored: false, params: { voltage: 230 } },
        { id: 's_stop', type: 'push_button_nc', label: 'S0', x: 100, y: 0, rotation: 0, mirrored: false, params: {} },
        { id: 's_start', type: 'push_button_no', label: 'S1', x: 100, y: 100, rotation: 0, mirrored: false, params: {} },
        { id: 'k_hold', type: 'contact_no', label: 'K1', x: 180, y: 100, rotation: 0, mirrored: false, params: { targetCoil: 'KM1' } },
        { id: 'k_coil', type: 'contactor_coil', label: 'KM1', x: 100, y: 200, rotation: 0, mirrored: false, params: { ratedVoltage: 230, currentType: 'AC' } },
        // Power circuit (400VAC 3-phase): contactor_3p labeled km1 (A1/A2 unwired!) -> motor_3ph
        { id: 'g_pwr', type: 'ac_3ph_source', label: 'G2', x: 400, y: 0, rotation: 0, mirrored: false, params: { voltage: 400 } },
        { id: 'k_pwr', type: 'contactor_3p', label: 'km1', x: 400, y: 120, rotation: 0, mirrored: false, params: { ratedVoltage: 230, currentType: 'AC' } },
        { id: 'm1', type: 'motor_3ph', label: 'M1', x: 400, y: 260, rotation: 0, mirrored: false, params: { ratedVoltage: 400, loadFactor: 1 } },
      ],
      [
        // Control wiring
        { id: 'w1', domain: 'electric', from: { componentId: 'g_ctrl', portId: 'L' }, to: { componentId: 's_stop', portId: '11' }, waypoints: [] },
        { id: 'w2', domain: 'electric', from: { componentId: 's_stop', portId: '12' }, to: { componentId: 's_start', portId: '13' }, waypoints: [] },
        { id: 'w3', domain: 'electric', from: { componentId: 's_stop', portId: '12' }, to: { componentId: 'k_hold', portId: '13' }, waypoints: [] },
        { id: 'w4', domain: 'electric', from: { componentId: 's_start', portId: '14' }, to: { componentId: 'k_coil', portId: 'A1' }, waypoints: [] },
        { id: 'w5', domain: 'electric', from: { componentId: 'k_hold', portId: '14' }, to: { componentId: 'k_coil', portId: 'A1' }, waypoints: [] },
        { id: 'w6', domain: 'electric', from: { componentId: 'k_coil', portId: 'A2' }, to: { componentId: 'g_ctrl', portId: 'N' }, waypoints: [] },
        // Power wiring (only 1-2, 3-4, 5-6; A1/A2 left unwired)
        { id: 'wp1', domain: 'electric', from: { componentId: 'g_pwr', portId: 'L1' }, to: { componentId: 'k_pwr', portId: '1' }, waypoints: [] },
        { id: 'wp2', domain: 'electric', from: { componentId: 'g_pwr', portId: 'L2' }, to: { componentId: 'k_pwr', portId: '3' }, waypoints: [] },
        { id: 'wp3', domain: 'electric', from: { componentId: 'g_pwr', portId: 'L3' }, to: { componentId: 'k_pwr', portId: '5' }, waypoints: [] },
        { id: 'wp4', domain: 'electric', from: { componentId: 'k_pwr', portId: '2' }, to: { componentId: 'm1', portId: 'U1' }, waypoints: [] },
        { id: 'wp5', domain: 'electric', from: { componentId: 'k_pwr', portId: '4' }, to: { componentId: 'm1', portId: 'V1' }, waypoints: [] },
        { id: 'wp6', domain: 'electric', from: { componentId: 'k_pwr', portId: '6' }, to: { componentId: 'm1', portId: 'W1' }, waypoints: [] },
      ],
    );

    const engine = new SimulationEngine(project);
    let snap = engine.step(20);
    expect(snap.components['k_coil'].energized).toBe(false);
    expect(snap.components['k_pwr'].energized).toBe(false);
    expect(snap.components['m1'].motorRpm).toBe(0);

    // Press Start -> coil KM1 energizes -> power contactor KM1 closes -> 3-phase motor runs
    engine.setInput({ ...createEmptyInput(), pressedSwitches: { s_start: true } });
    for (let i = 0; i < 4; i++) snap = engine.step(10);
    expect(snap.components['k_coil'].energized).toBe(true);
    expect(snap.components['k_pwr'].energized).toBe(true);
    expect(snap.components['m1'].motorRpm).toBeGreaterThan(1000);

    // Release Start -> self-hold keeps KM1 & motor running
    engine.setInput(createEmptyInput());
    for (let i = 0; i < 4; i++) snap = engine.step(10);
    expect(snap.components['k_coil'].energized).toBe(true);
    expect(snap.components['k_pwr'].energized).toBe(true);
    expect(snap.components['m1'].motorRpm).toBeGreaterThan(1000);

    // Press Stop -> coil KM1 turns off -> power contactor KM1 MUST turn off & motor MUST stop!
    engine.setInput({ ...createEmptyInput(), pressedSwitches: { s_stop: true } });
    for (let i = 0; i < 5; i++) snap = engine.step(10);
    expect(snap.components['k_coil'].energized).toBe(false);
    expect(snap.components['k_pwr'].energized).toBe(false);
    expect(snap.components['m1'].motorRpm).toBe(0);
    expect(snap.diagnostics).toHaveLength(0);
  });

  it('operates standalone contact_3p (1-6) in power circuit from 24VDC control contactor_coil', () => {
    const project = makeBaseProject(
      [
        { id: 'g_dc', type: 'dc_source', label: 'G1', x: 0, y: 0, rotation: 0, mirrored: false, params: { voltage: 24 } },
        { id: 'sw', type: 'toggle_switch', label: 'S1', x: 100, y: 0, rotation: 0, mirrored: false, params: { defaultClosed: false } },
        { id: 'coil', type: 'contactor_coil', label: 'K1', x: 100, y: 120, rotation: 0, mirrored: false, params: { ratedVoltage: 24, currentType: 'DC' } },
        { id: 'g_3p', type: 'ac_3ph_source', label: 'G2', x: 320, y: 0, rotation: 0, mirrored: false, params: { voltage: 400 } },
        { id: 'c3p', type: 'contact_3p', label: 'K1_M', x: 320, y: 120, rotation: 0, mirrored: false, params: { targetCoil: 'K1' } },
        { id: 'm1', type: 'motor_3ph', label: 'M1', x: 320, y: 240, rotation: 0, mirrored: false, params: { ratedVoltage: 400, loadFactor: 1 } },
      ],
      [
        { id: 'w1', domain: 'electric', from: { componentId: 'g_dc', portId: '+' }, to: { componentId: 'sw', portId: '13' }, waypoints: [] },
        { id: 'w2', domain: 'electric', from: { componentId: 'sw', portId: '14' }, to: { componentId: 'coil', portId: 'A1' }, waypoints: [] },
        { id: 'w3', domain: 'electric', from: { componentId: 'coil', portId: 'A2' }, to: { componentId: 'g_dc', portId: '-' }, waypoints: [] },
        { id: 'w4', domain: 'electric', from: { componentId: 'g_3p', portId: 'L1' }, to: { componentId: 'c3p', portId: '1' }, waypoints: [] },
        { id: 'w5', domain: 'electric', from: { componentId: 'g_3p', portId: 'L2' }, to: { componentId: 'c3p', portId: '3' }, waypoints: [] },
        { id: 'w6', domain: 'electric', from: { componentId: 'g_3p', portId: 'L3' }, to: { componentId: 'c3p', portId: '5' }, waypoints: [] },
        { id: 'w7', domain: 'electric', from: { componentId: 'c3p', portId: '2' }, to: { componentId: 'm1', portId: 'U1' }, waypoints: [] },
        { id: 'w8', domain: 'electric', from: { componentId: 'c3p', portId: '4' }, to: { componentId: 'm1', portId: 'V1' }, waypoints: [] },
        { id: 'w9', domain: 'electric', from: { componentId: 'c3p', portId: '6' }, to: { componentId: 'm1', portId: 'W1' }, waypoints: [] },
      ],
    );

    const engine = new SimulationEngine(project);
    let snap = engine.step(20);
    expect(snap.components['m1'].motorRpm).toBe(0);

    engine.setInput({ ...createEmptyInput(), toggledSwitches: { sw: true } });
    for (let i = 0; i < 4; i++) snap = engine.step(10);
    expect(snap.components['coil'].energized).toBe(true);
    expect(snap.components['c3p'].active).toBe(true);
    expect(snap.components['m1'].motorRpm).toBeGreaterThan(1000);

    engine.setInput({ ...createEmptyInput(), toggledSwitches: { sw: false } });
    for (let i = 0; i < 4; i++) snap = engine.step(10);
    expect(snap.components['coil'].energized).toBe(false);
    expect(snap.components['c3p'].active).toBe(false);
    expect(snap.components['m1'].motorRpm).toBe(0);
    expect(snap.diagnostics).toHaveLength(0);
  });

  it('assigns R1.. addresses to relays and K1.. addresses to contactors independently', () => {
    const relayCoilDef = getComponentDef('relay_coil')!;
    const relayDpdtDef = getComponentDef('relay_dpdt')!;
    const contactorCoilDef = getComponentDef('contactor_coil')!;
    const contactor3pDef = getComponentDef('contactor_3p')!;

    const existing: ComponentInstance[] = [];
    const r1Label = generateNextLabel(relayCoilDef, existing);
    existing.push({ id: 'r1', type: 'relay_coil', label: r1Label, x: 0, y: 0, rotation: 0, mirrored: false, params: buildDefaultParams(relayCoilDef) });
    const r2Label = generateNextLabel(relayDpdtDef, existing);
    existing.push({ id: 'r2', type: 'relay_dpdt', label: r2Label, x: 0, y: 100, rotation: 0, mirrored: false, params: buildDefaultParams(relayDpdtDef) });

    const k1Label = generateNextLabel(contactorCoilDef, existing);
    existing.push({ id: 'k1', type: 'contactor_coil', label: k1Label, x: 100, y: 0, rotation: 0, mirrored: false, params: buildDefaultParams(contactorCoilDef) });
    const k2Label = generateNextLabel(contactor3pDef, existing);

    expect(r1Label).toBe('R1');
    expect(r2Label).toBe('R2');
    expect(k1Label).toBe('K1');
    expect(k2Label).toBe('K2');
  });
});

describe('1000-Circuit Fuzz Test (Stability & No Crash/NaN)', () => {
  it('never crashes or produces NaN across 1,000 random circuits', () => {
    // Deterministic PRNG (Mulberry32)
    let seed = 421337;
    const rand = () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    for (let trial = 0; trial < 1000; trial++) {
      const compCount = 2 + Math.floor(rand() * 8);
      const components: ComponentInstance[] = [];
      for (let i = 0; i < compCount; i++) {
        const def = ALL_COMPONENTS[Math.floor(rand() * ALL_COMPONENTS.length)];
        const params: Record<string, number | string | boolean> = {};
        for (const p of def.params) {
          params[p.key] = p.defaultValue;
        }
        components.push({
          id: `c_${i}`,
          type: def.type,
          label: `${def.labelPrefix}${i + 1}`,
          x: i * 100,
          y: 0,
          rotation: 0,
          mirrored: false,
          params,
        });
      }

      const wires: Wire[] = [];
      const wireCount = Math.floor(rand() * 12);
      for (let w = 0; w < wireCount; w++) {
        const ca = components[Math.floor(rand() * components.length)];
        const cb = components[Math.floor(rand() * components.length)];
        const defA = ALL_COMPONENTS.find((d) => d.type === ca.type)!;
        const defB = ALL_COMPONENTS.find((d) => d.type === cb.type)!;
        const pa = defA.ports[Math.floor(rand() * defA.ports.length)];
        const pb = defB.ports[Math.floor(rand() * defB.ports.length)];
        wires.push({
          id: `w_${w}`,
          domain: pa.domain,
          from: { componentId: ca.id, portId: pa.id },
          to: { componentId: cb.id, portId: pb.id },
          waypoints: [],
        });
      }

      const engine = new SimulationEngine(makeBaseProject(components, wires));
      const input = createEmptyInput();
      const snap = engine.step(10);
      expect(Number.isNaN(snap.simTimeMs)).toBe(false);
      for (const comp of components) {
        const st = snap.components[comp.id];
        expect(Number.isNaN(st.currentA)).toBe(false);
        expect(Number.isNaN(st.pistonNorm)).toBe(false);
      }
      engine.setInput(input);
      engine.step(10);
    }
  });
});
