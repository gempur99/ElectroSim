import { getComponentDef } from '../../library/registry';
import type { DiagnosticItem, Project } from '../../model/types';
import type { ElectricalSolveOutput } from '../electrical/solveElectrical';
import type { NetlistResult } from '../netlist/buildNetlist';
import type { PneumaticSolveOutput } from '../pneumatic/solvePneumatic';

export function detectFaults(
  project: Project,
  netlist: NetlistResult,
  elec: ElectricalSolveOutput,
  pneu: PneumaticSolveOutput,
): DiagnosticItem[] {
  const diagnostics: DiagnosticItem[] = [...netlist.domainMismatchWires];

  // E-001: Direct short circuit or MCB short-circuit trip
  const shortSources = new Set(elec.shortedSourceComponentIds);
  for (const comp of project.components) {
    const eState = elec.componentStates[comp.id];
    const pState = pneu.componentStates[comp.id];
    const def = getComponentDef(comp.type);
    if (!def) continue;

    if (shortSources.has(comp.id)) {
      diagnostics.push({
        id: `diag_e001_${comp.id}`,
        code: 'E-001',
        severity: 'error',
        domain: 'electric',
        titleKey: 'diag.E001.title',
        messageKey: 'diag.E001.msg',
        messageParams: { label: comp.label },
        componentIds: [comp.id],
        wireIds: [],
      });
    }

    if (eState) {
      if (def.behavior.kind === 'protection' && eState.tripped) {
        if (eState.tripReason === 'short_circuit') {
          diagnostics.push({
            id: `diag_e001_trip_${comp.id}`,
            code: 'E-001',
            severity: 'error',
            domain: 'electric',
            titleKey: 'diag.E001.title',
            messageKey: 'diag.E001_mcb.msg',
            messageParams: { label: comp.label },
            componentIds: [comp.id],
            wireIds: [],
          });
        } else {
          diagnostics.push({
            id: `diag_e005_${comp.id}`,
            code: 'E-005',
            severity: 'error',
            domain: 'electric',
            titleKey: 'diag.E005.title',
            messageKey: 'diag.E005.msg',
            messageParams: {
              label: comp.label,
              rated: Number(comp.params[def.behavior.ratedCurrentParam] ?? 8),
            },
            componentIds: [comp.id],
            wireIds: [],
          });
        }
      }

      if (eState.missingReturn) {
        diagnostics.push({
          id: `diag_e002_${comp.id}`,
          code: 'E-002',
          severity: 'error',
          domain: 'electric',
          titleKey: 'diag.E002.title',
          messageKey: 'diag.E002.msg',
          messageParams: { label: comp.label },
          componentIds: [comp.id],
          wireIds: [],
        });
      }

      if (eState.wrongSupply) {
        diagnostics.push({
          id: `diag_e003_${comp.id}`,
          code: 'E-003',
          severity: 'error',
          domain: 'electric',
          titleKey: 'diag.E003.title',
          messageKey: 'diag.E003.msg',
          messageParams: {
            label: comp.label,
            actual: Math.round(eState.voltageDropV),
          },
          componentIds: [comp.id],
          wireIds: [],
        });
      }

      if (eState.reversePolarity) {
        diagnostics.push({
          id: `diag_e004_${comp.id}`,
          code: 'E-004',
          severity: 'warning',
          domain: 'electric',
          titleKey: 'diag.E004.title',
          messageKey: 'diag.E004.msg',
          messageParams: { label: comp.label },
          componentIds: [comp.id],
          wireIds: [],
        });
      }

      if (eState.phaseLoss) {
        diagnostics.push({
          id: `diag_e006_${comp.id}`,
          code: 'E-006',
          severity: 'error',
          domain: 'electric',
          titleKey: 'diag.E006.title',
          messageKey: 'diag.E006.msg',
          messageParams: { label: comp.label },
          componentIds: [comp.id],
          wireIds: [],
        });
      }
    }

    if (pState) {
      if (pState.lowPressure) {
        diagnostics.push({
          id: `diag_p001_${comp.id}`,
          code: 'P-001',
          severity: 'warning',
          domain: 'pneumatic',
          titleKey: 'diag.P001.title',
          messageKey: 'diag.P001.msg',
          messageParams: {
            label: comp.label,
            pressure: Math.round(pState.portPressureBar * 10) / 10,
          },
          componentIds: [comp.id],
          wireIds: [],
        });
      }

      if (pState.supplyMissing) {
        diagnostics.push({
          id: `diag_p002_${comp.id}`,
          code: 'P-002',
          severity: 'warning',
          domain: 'pneumatic',
          titleKey: 'diag.P002.title',
          messageKey: 'diag.P002.msg',
          messageParams: { label: comp.label },
          componentIds: [comp.id],
          wireIds: [],
        });
      }

      if (pState.exhaustBlocked) {
        diagnostics.push({
          id: `diag_p003_${comp.id}`,
          code: 'P-003',
          severity: 'error',
          domain: 'pneumatic',
          titleKey: 'diag.P003.title',
          messageKey: 'diag.P003.msg',
          messageParams: { label: comp.label },
          componentIds: [comp.id],
          wireIds: [],
        });
      }

      if (pState.overPressure) {
        diagnostics.push({
          id: `diag_p004_${comp.id}`,
          code: 'P-004',
          severity: 'error',
          domain: 'pneumatic',
          titleKey: 'diag.P004.title',
          messageKey: 'diag.P004.msg',
          messageParams: {
            label: comp.label,
            pressure: Math.round(pState.portPressureBar * 10) / 10,
          },
          componentIds: [comp.id],
          wireIds: [],
        });
      }

      if (pState.doubleSolenoidConflict) {
        diagnostics.push({
          id: `diag_p005_${comp.id}`,
          code: 'P-005',
          severity: 'error',
          domain: 'coupled',
          titleKey: 'diag.P005.title',
          messageKey: 'diag.P005.msg',
          messageParams: { label: comp.label },
          componentIds: [comp.id],
          wireIds: [],
        });
      }
    }
  }

  return diagnostics;
}
