import { describe, expect, it } from 'vitest';
import { CIRCUIT_TEMPLATES } from '../../src/library/templates';
import type { Project } from '../../src/model/types';
import { createEmptyInput, SimulationEngine } from '../../src/sim/SimulationEngine';

function getTemplate(code: string): Project {
  const tpl = CIRCUIT_TEMPLATES.find((t) => t.code === code);
  if (!tpl) throw new Error(`Missing template ${code}`);
  return JSON.parse(JSON.stringify(tpl.project)) as Project;
}

function runTicks(engine: SimulationEngine, ticks: number, dtMs = 10) {
  let snap = engine.getSnapshot();
  for (let i = 0; i < ticks; i++) {
    snap = engine.step(dtMs);
  }
  return snap;
}

describe('Acceptance Circuits — Electromechanical (EM-01 to EM-08)', () => {
  it('EM-01: Direct lamp turns on when toggle switch is closed', () => {
    const project = getTemplate('EM-01');
    const engine = new SimulationEngine(project);
    const input = createEmptyInput();

    let snap = runTicks(engine, 3);
    expect(snap.components['h1'].energized).toBe(false);

    input.toggledSwitches['s1'] = true;
    engine.setInput(input);
    snap = runTicks(engine, 3);
    expect(snap.components['h1'].energized).toBe(true);
  });

  it('EM-02: Start-Stop self-holding relay latches motor M1 and releases on Stop', () => {
    const project = getTemplate('EM-02');
    const engine = new SimulationEngine(project);
    const input = createEmptyInput();

    let snap = runTicks(engine, 4);
    expect(snap.components['k1'].energized).toBe(false);
    expect(snap.components['m1'].motorRpm).toBe(0);

    // Press Start S1 momentarily
    input.pressedSwitches['s1'] = true;
    engine.setInput(input);
    snap = runTicks(engine, 4);
    expect(snap.components['k1'].energized).toBe(true);
    expect(snap.components['m1'].motorRpm).toBeGreaterThan(1000);

    // Release Start S1 -> K1 must self-hold!
    input.pressedSwitches['s1'] = false;
    engine.setInput(input);
    snap = runTicks(engine, 6);
    expect(snap.components['k1'].energized).toBe(true);
    expect(snap.components['m1'].motorRpm).toBeGreaterThan(1000);

    // Press Stop S0 (NC opens when pressed)
    input.pressedSwitches['s0'] = true;
    engine.setInput(input);
    snap = runTicks(engine, 4);
    expect(snap.components['k1'].energized).toBe(false);
    expect(snap.components['m1'].motorRpm).toBe(0);
  });

  it('EM-03: DOL 3-phase motor runs and TOR trips on overload', () => {
    const project = getTemplate('EM-03');
    const engine = new SimulationEngine(project);
    const input = createEmptyInput();

    input.pressedSwitches['s1'] = true;
    engine.setInput(input);
    let snap = runTicks(engine, 5);
    input.pressedSwitches['s1'] = false;
    engine.setInput(input);
    snap = runTicks(engine, 5);

    expect(snap.components['k1'].energized).toBe(true);
    expect(snap.components['m1'].motorRpm).toBeGreaterThan(1000);

    // Trigger overload via loadFactor = 2.5 on motor M1 -> 15 A > TOR 8 A
    const m1 = project.components.find((c) => c.id === 'm1')!;
    m1.params.loadFactor = 2.5;
    engine.setProject(project);
    snap = runTicks(engine, 100); // 1 second thermal trip

    expect(snap.components['f2'].tripped).toBe(true);
    expect(snap.components['k1'].energized).toBe(false);
    expect(snap.components['m1'].motorRpm).toBe(0);
    expect(snap.diagnostics.some((d) => d.code === 'E-005')).toBe(true);
  });

  it('EM-04: Forward-Reverse 3-phase changes direction and enforces NC cross-interlock', () => {
    const project = getTemplate('EM-04');
    const engine = new SimulationEngine(project);
    const input = createEmptyInput();

    // Start Forward S1
    input.pressedSwitches['s1'] = true;
    engine.setInput(input);
    let snap = runTicks(engine, 5);
    input.pressedSwitches['s1'] = false;
    engine.setInput(input);
    snap = runTicks(engine, 3);
    expect(snap.components['k1'].energized).toBe(true);
    expect(snap.components['k2'].energized).toBe(false);
    const fwdDir = snap.components['m1'].motorDirection;
    expect(fwdDir).not.toBe(0);

    // Press Reverse S2 while K1 is active -> K1 NC interlock must block K2!
    input.pressedSwitches['s2'] = true;
    engine.setInput(input);
    snap = runTicks(engine, 5);
    expect(snap.components['k1'].energized).toBe(true);
    expect(snap.components['k2'].energized).toBe(false);
    input.pressedSwitches['s2'] = false;

    // Press Stop S0, release, then start Reverse S2 -> direction flips!
    input.pressedSwitches['s0'] = true;
    engine.setInput(input);
    snap = runTicks(engine, 5);
    input.pressedSwitches['s0'] = false;
    input.pressedSwitches['s2'] = true;
    engine.setInput(input);
    snap = runTicks(engine, 5);
    expect(snap.components['k2'].energized).toBe(true);
    expect(snap.components['m1'].motorDirection).toBe(-fwdDir);
  });

  it('EM-05: Timer ON-delay turns lamp on after delayMs', () => {
    const project = getTemplate('EM-05');
    const engine = new SimulationEngine(project);
    const input = createEmptyInput();

    input.toggledSwitches['s1'] = true;
    engine.setInput(input);

    // After 300ms (delay is 1000ms), lamp must still be off
    let snap = runTicks(engine, 30, 10);
    expect(snap.components['h1'].energized).toBe(false);

    // After another 800ms (total 1100ms), lamp must be ON
    snap = runTicks(engine, 80, 10);
    expect(snap.components['h1'].energized).toBe(true);
  });

  it('EM-06: Star-Delta starter runs in Star (K2) then switches to Delta (K3)', () => {
    const project = getTemplate('EM-06');
    const engine = new SimulationEngine(project);
    const input = createEmptyInput();

    input.toggledSwitches['s1'] = true;
    engine.setInput(input);

    // At 100ms: K1 + K2 active (Star)
    let snap = runTicks(engine, 10, 10);
    expect(snap.components['k1'].energized).toBe(true);
    expect(snap.components['k2'].energized).toBe(true);
    expect(snap.components['k3'].energized).toBe(false);
    expect(snap.components['m1'].motorRpm).toBeGreaterThan(500);

    // After 900ms (delay 800ms elapsed): K1 + K3 active (Delta), K2 off!
    snap = runTicks(engine, 90, 10);
    expect(snap.components['k1'].energized).toBe(true);
    expect(snap.components['k2'].energized).toBe(false);
    expect(snap.components['k3'].energized).toBe(true);
    expect(snap.components['m1'].motorRpm).toBeGreaterThan(1400);
  });

  it('EM-07: Intentional short circuit trips MCB and reports E-001', () => {
    const project = getTemplate('EM-07');
    const engine = new SimulationEngine(project);
    const snap = runTicks(engine, 3);
    expect(snap.components['f1'].tripped).toBe(true);
    expect(snap.diagnostics.some((d) => d.code === 'E-001')).toBe(true);
  });

  it('EM-08: Coil without return path reports E-002 and stays de-energized', () => {
    const project = getTemplate('EM-08');
    const engine = new SimulationEngine(project);
    const snap = runTicks(engine, 3);
    expect(snap.components['k1'].energized).toBe(false);
    expect(snap.diagnostics.some((d) => d.code === 'E-002')).toBe(true);
  });
});

describe('Acceptance Circuits — Electropneumatic (EP-01 to EP-10)', () => {
  it('EP-01: Single-acting cylinder extends with Y1 and spring-returns when off', () => {
    const project = getTemplate('EP-01');
    const engine = new SimulationEngine(project);
    const input = createEmptyInput();

    input.toggledSwitches['s1'] = true;
    engine.setInput(input);
    let snap = runTicks(engine, 100, 10);
    expect(snap.components['a1'].pistonNorm).toBeGreaterThan(0.9);

    input.toggledSwitches['s1'] = false;
    engine.setInput(input);
    snap = runTicks(engine, 120, 10);
    expect(snap.components['a1'].pistonNorm).toBeLessThan(0.1);
  });

  it('EP-02: Double-acting cylinder follows 5/2 single solenoid valve', () => {
    const project = getTemplate('EP-02');
    const engine = new SimulationEngine(project);
    const input = createEmptyInput();

    input.toggledSwitches['s1'] = true;
    engine.setInput(input);
    let snap = runTicks(engine, 100, 10);
    expect(snap.components['a1'].pistonNorm).toBeGreaterThan(0.95);

    input.toggledSwitches['s1'] = false;
    engine.setInput(input);
    snap = runTicks(engine, 100, 10);
    expect(snap.components['a1'].pistonNorm).toBeLessThan(0.05);
  });

  it('EP-03: 5/2 double solenoid holds position after Y1 impulse until Y2 impulse', () => {
    const project = getTemplate('EP-03');
    const engine = new SimulationEngine(project);
    const input = createEmptyInput();

    // Impulse Y1 via S1
    input.pressedSwitches['s1'] = true;
    engine.setInput(input);
    let snap = runTicks(engine, 5, 10);
    input.pressedSwitches['s1'] = false;
    engine.setInput(input);
    snap = runTicks(engine, 100, 10);
    expect(snap.components['a1'].pistonNorm).toBeGreaterThan(0.95);

    // Impulse Y2 via S2
    input.pressedSwitches['s2'] = true;
    engine.setInput(input);
    snap = runTicks(engine, 5, 10);
    input.pressedSwitches['s2'] = false;
    engine.setInput(input);
    snap = runTicks(engine, 100, 10);
    expect(snap.components['a1'].pistonNorm).toBeLessThan(0.05);
  });

  it('EP-04: Indirect control via relay K1 actuates valve Y1 and extends cylinder', () => {
    const project = getTemplate('EP-04');
    const engine = new SimulationEngine(project);
    const input = createEmptyInput();

    input.toggledSwitches['s1'] = true;
    engine.setInput(input);
    const snap = runTicks(engine, 100, 10);
    expect(snap.components['k1'].energized).toBe(true);
    expect(snap.components['y1'].energized).toBe(true);
    expect(snap.components['a1'].pistonNorm).toBeGreaterThan(0.95);
  });

  it('EP-05: Automatic reciprocating cycle reaches both limits repeatedly', () => {
    const project = getTemplate('EP-05');
    const engine = new SimulationEngine(project);
    let reachedMax = false;
    let returnedAfterMax = false;

    for (let i = 0; i < 300; i++) {
      const snap = engine.step(10);
      const pos = snap.components['a1'].pistonNorm;
      if (pos > 0.94) reachedMax = true;
      if (reachedMax && pos < 0.06) returnedAfterMax = true;
    }

    expect(reachedMax).toBe(true);
    expect(returnedAfterMax).toBe(true);
  });

  it('EP-06: Two-cylinder sequence executes A+ B+ B- A-', () => {
    const project = getTemplate('EP-06');
    const engine = new SimulationEngine(project);
    const events: string[] = [];
    let aOut = false;
    let bOut = false;
    let bIn = false;

    for (let i = 0; i < 500; i++) {
      const snap = engine.step(10);
      const pA = snap.components['a1'].pistonNorm;
      const pB = snap.components['a2'].pistonNorm;

      if (!aOut && pA > 0.94) {
        aOut = true;
        events.push('A+');
      } else if (aOut && !bOut && pB > 0.94) {
        bOut = true;
        events.push('B+');
      } else if (bOut && !bIn && pB < 0.06) {
        bIn = true;
        events.push('B-');
      } else if (bIn && pA < 0.06) {
        events.push('A-');
        break;
      }
    }

    expect(events).toEqual(['A+', 'B+', 'B-', 'A-']);
  });

  it('EP-07: Flow control meter-out slows cylinder extension proportionally', () => {
    const pSlow = getTemplate('EP-07');
    const pFast = getTemplate('EP-07');
    pFast.components.find((c) => c.id === 'fc1')!.params.throttlePct = 100;

    const eSlow = new SimulationEngine(pSlow);
    const eFast = new SimulationEngine(pFast);

    const sSlow = runTicks(eSlow, 40, 10);
    const sFast = runTicks(eFast, 40, 10);

    expect(sFast.components['a1'].pistonNorm).toBeGreaterThan(
      sSlow.components['a1'].pistonNorm + 0.25,
    );
  });

  it('EP-08: Pressure below minimum triggers P-001 and cylinder remains retracted', () => {
    const project = getTemplate('EP-08');
    const engine = new SimulationEngine(project);
    const snap = runTicks(engine, 50, 10);
    expect(snap.components['a1'].pistonNorm).toBe(0);
    expect(snap.diagnostics.some((d) => d.code === 'P-001')).toBe(true);
  });

  it('EP-09: Simultaneous Y1 + Y2 on 5/2 double solenoid triggers P-005', () => {
    const project = getTemplate('EP-09');
    const engine = new SimulationEngine(project);
    const snap = runTicks(engine, 5, 10);
    expect(snap.diagnostics.some((d) => d.code === 'P-005')).toBe(true);
  });

  it('EP-10: Pressure switch opens NC contact above threshold to turn off lamp', () => {
    const project = getTemplate('EP-10');
    const engine = new SimulationEngine(project);

    // At 6 bar (>= 3.5 bar threshold), pressure switch opens 11-12 -> lamp OFF
    let snap = runTicks(engine, 5, 10);
    expect(snap.components['b1'].active).toBe(true);
    expect(snap.components['h1'].energized).toBe(false);

    // Lower compressor pressure to 2 bar (< 3.5 bar) -> NC closes -> lamp ON
    project.components.find((c) => c.id === 'z1')!.params.pressureBar = 2;
    engine.setProject(project);
    snap = runTicks(engine, 5, 10);
    expect(snap.components['b1'].active).toBe(false);
    expect(snap.components['h1'].energized).toBe(true);
  });
});
