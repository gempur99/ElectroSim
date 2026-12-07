import type { ComponentDef, ComponentInstance, ValveControlMethod } from './types';

const VALID_METHODS = new Set<ValveControlMethod>([
  'none',
  'manual_button',
  'manual_detent',
  'roller_lever',
  'solenoid',
  'pneumatic_pilot',
  'spring',
]);

function parseMethod(raw: unknown): ValveControlMethod | undefined {
  if (typeof raw === 'string' && VALID_METHODS.has(raw as ValveControlMethod)) {
    return raw as ValveControlMethod;
  }
  return undefined;
}

export function resolveValveControls(
  instance: ComponentInstance,
  def?: ComponentDef,
): { left: ValveControlMethod; right: ValveControlMethod } {
  const explicitLeft = parseMethod(instance.params.leftControl);
  const explicitRight = parseMethod(instance.params.rightControl);

  let defaultLeft: ValveControlMethod = 'none';
  let defaultRight: ValveControlMethod = 'none';

  if (def?.behavior.kind === 'directional_valve') {
    switch (def.behavior.actuation) {
      case 'manual':
        defaultLeft = instance.params.momentary ? 'manual_button' : 'manual_detent';
        defaultRight = 'spring';
        break;
      case 'single_solenoid':
        defaultLeft = 'solenoid';
        defaultRight = 'spring';
        break;
      case 'double_solenoid':
        defaultLeft = 'solenoid';
        defaultRight = 'solenoid';
        break;
      case 'center_closed':
        defaultLeft = 'solenoid';
        defaultRight = 'solenoid';
        break;
      case 'plain':
      default:
        defaultLeft = 'none';
        defaultRight = 'none';
        break;
    }
  }

  return {
    left: explicitLeft ?? defaultLeft,
    right: explicitRight ?? defaultRight,
  };
}

export function isManualControlMethod(method: ValveControlMethod): boolean {
  return method === 'manual_button' || method === 'manual_detent' || method === 'roller_lever';
}

export function isValvePortVisible(
  portId: string,
  instance: ComponentInstance,
  def?: ComponentDef,
): boolean {
  if (def?.behavior.kind !== 'directional_valve') return true;
  if (portId === '14') {
    return resolveValveControls(instance, def).left === 'pneumatic_pilot';
  }
  if (portId === '12') {
    return resolveValveControls(instance, def).right === 'pneumatic_pilot';
  }
  return true;
}
