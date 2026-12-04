import type { Project, SimulationSnapshot, UserInteractionInput } from '../model/types';
import { DEFAULT_DT_MS, SimulationEngine } from './SimulationEngine';

export type WorkerInboundMessage =
  | { type: 'INIT'; project: Project }
  | { type: 'SET_PROJECT'; project: Project }
  | { type: 'SET_INPUT'; input: UserInteractionInput }
  | { type: 'START' }
  | { type: 'PAUSE' }
  | { type: 'STEP' }
  | { type: 'RESET' }
  | { type: 'SET_SPEED'; speed: number };

export type WorkerOutboundMessage = {
  type: 'SNAPSHOT';
  snapshot: SimulationSnapshot;
};

let engine: SimulationEngine | null = null;
let timerId: ReturnType<typeof setInterval> | null = null;
let speedMultiplier = 1;

function emit(snapshot: SimulationSnapshot): void {
  const msg: WorkerOutboundMessage = { type: 'SNAPSHOT', snapshot };
  self.postMessage(msg);
}

function stopLoop(): void {
  if (timerId !== null) {
    clearInterval(timerId);
    timerId = null;
  }
}

function startLoop(): void {
  stopLoop();
  if (!engine) return;
  engine.setRunning(true);
  // 20 Hz UI tick rate; inside each 50ms real-time tick, run fixed 10ms simulation sub-steps
  timerId = setInterval(() => {
    if (!engine) return;
    const steps = Math.max(1, Math.round(5 * speedMultiplier));
    let snapshot = engine.getSnapshot();
    for (let i = 0; i < steps; i++) {
      snapshot = engine.step(DEFAULT_DT_MS);
    }
    emit(snapshot);
  }, 50);
}

self.onmessage = (event: MessageEvent<WorkerInboundMessage>) => {
  const data = event.data;
  switch (data.type) {
    case 'INIT':
      engine = new SimulationEngine(data.project);
      emit(engine.step(0));
      break;
    case 'SET_PROJECT':
      if (!engine) {
        engine = new SimulationEngine(data.project);
      } else {
        engine.setProject(data.project);
      }
      emit(engine.step(0));
      break;
    case 'SET_INPUT':
      engine?.setInput(data.input);
      if (engine && timerId === null) {
        emit(engine.step(0));
      }
      break;
    case 'START':
      startLoop();
      if (engine) emit(engine.getSnapshot());
      break;
    case 'PAUSE':
      stopLoop();
      engine?.setRunning(false);
      if (engine) emit(engine.getSnapshot());
      break;
    case 'STEP':
      stopLoop();
      if (engine) {
        engine.setRunning(false);
        emit(engine.step(DEFAULT_DT_MS));
      }
      break;
    case 'RESET':
      stopLoop();
      if (engine) {
        engine.setRunning(false);
        emit(engine.reset());
      }
      break;
    case 'SET_SPEED':
      speedMultiplier = Math.max(0.1, Math.min(10, data.speed));
      engine?.setSpeed(speedMultiplier);
      if (engine) emit(engine.getSnapshot());
      break;
  }
};
