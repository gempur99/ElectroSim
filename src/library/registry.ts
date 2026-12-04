import type { ComponentDef, ComponentInstance } from '../model/types';
import { ELECTRICAL_COMPONENTS } from './electrical';
import { PNEUMATIC_COMPONENTS } from './pneumatic';

export const ALL_COMPONENTS: ComponentDef[] = [
  ...ELECTRICAL_COMPONENTS,
  ...PNEUMATIC_COMPONENTS,
];

export const COMPONENT_REGISTRY: Record<string, ComponentDef> = Object.fromEntries(
  ALL_COMPONENTS.map((def) => [def.type, def]),
);

export function getComponentDef(type: string): ComponentDef | undefined {
  return COMPONENT_REGISTRY[type];
}

export function buildDefaultParams(def: ComponentDef): Record<string, number | string | boolean> {
  const params: Record<string, number | string | boolean> = {};
  for (const param of def.params) {
    params[param.key] = param.defaultValue;
  }
  return params;
}

export function generateNextLabel(
  def: ComponentDef,
  existing: ComponentInstance[],
): string {
  const prefix = def.labelPrefix;
  const used = new Set(existing.map((c) => c.label));
  let idx = 1;
  while (used.has(`${prefix}${idx}`)) {
    idx += 1;
  }
  return `${prefix}${idx}`;
}
