import { getComponentDef } from '../library/registry';
import { buildElectricalCutaway } from './builders/electricalBuilders';
import { buildPneumaticCutaway } from './builders/pneumaticBuilders';
import type { CutawayAssembly } from './cutawayTypes';

export function buildCutawayModel(type: string): CutawayAssembly {
  const def = getComponentDef(type);
  if (def?.domain === 'pneumatic') {
    return buildPneumaticCutaway(type);
  }
  return buildElectricalCutaway(type);
}
