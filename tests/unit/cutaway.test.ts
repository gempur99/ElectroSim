import { describe, expect, it } from 'vitest';
import { enTranslations } from '../../src/i18n/en';
import { idTranslations } from '../../src/i18n/id';
import { ALL_COMPONENTS } from '../../src/library/registry';
import { buildCutawayModel } from '../../src/viz3d/buildCutawayModel';
import { CUTAWAY_SPECS, getCutawaySpec } from '../../src/viz3d/cutawaySpecs';
import { disposeObject3D } from '../../src/viz3d/materials3d';

describe('3D Cutaway Catalog & Builders', () => {
  it('covers 100% of ALL_COMPONENTS in CUTAWAY_SPECS with bilingual descriptions', () => {
    expect(ALL_COMPONENTS.length).toBeGreaterThanOrEqual(49);
    for (const def of ALL_COMPONENTS) {
      const spec = CUTAWAY_SPECS[def.type];
      expect(spec, `Missing CUTAWAY_SPECS entry for ${def.type}`).toBeDefined();
      expect(spec.primaryLabelId.length).toBeGreaterThan(2);
      expect(spec.primaryLabelEn.length).toBeGreaterThan(2);
      expect(spec.summaryId.length).toBeGreaterThan(15);
      expect(spec.summaryEn.length).toBeGreaterThan(15);
      expect(spec.idleStateId.length).toBeGreaterThan(5);
      expect(spec.idleStateEn.length).toBeGreaterThan(5);
      expect(spec.activeStateId.length).toBeGreaterThan(5);
      expect(spec.activeStateEn.length).toBeGreaterThan(5);
      expect(spec.callouts.length).toBeGreaterThanOrEqual(2);
      expect(getCutawaySpec(def.type)).toEqual(spec);
    }
  });

  it('constructs, animates, and disposes multi-part 3D cutaway models for every component type', () => {
    for (const def of ALL_COMPONENTS) {
      const assembly = buildCutawayModel(def.type);
      expect(assembly.root.children.length, `${def.type} should have >= 3 3D parts`).toBeGreaterThanOrEqual(3);

      // Step through idle, primary, secondary, and closed-cover transitions
      assembly.update(0.016, 0.5, {
        primaryActive: false,
        secondaryActive: false,
        cutawayOpen: 1,
        autoDemo: false,
      });
      assembly.update(0.016, 1.0, {
        primaryActive: true,
        secondaryActive: false,
        cutawayOpen: 0.5,
        autoDemo: false,
      });
      assembly.update(0.016, 1.5, {
        primaryActive: false,
        secondaryActive: true,
        cutawayOpen: 0,
        autoDemo: true,
      });

      disposeObject3D(assembly.root);
    }
  });

  it('provides matching id and en i18n keys for the 3D cutaway menu and controls', () => {
    expect(idTranslations.app.cutaway3d).toBeTruthy();
    expect(enTranslations.app.cutaway3d).toBeTruthy();
    expect(idTranslations.editor.inspect3d).toBeTruthy();
    expect(enTranslations.editor.inspect3d).toBeTruthy();
    expect(Object.keys(idTranslations.cutaway)).toEqual(Object.keys(enTranslations.cutaway));
  });

  it('includes NC contact callouts and behavior across relay, contactor, timer, and contact_nc', () => {
    const ncAwareTypes = [
      'contact_nc',
      'relay_coil',
      'contactor_coil',
      'relay_dpdt',
      'contactor_3p',
      'timer_ton',
      'timer_tof',
    ];
    for (const type of ncAwareTypes) {
      const spec = getCutawaySpec(type);
      const hasNcCallout = spec.callouts.some(
        (c) => c.labelId.includes('NC') && c.labelEn.includes('NC'),
      );
      expect(hasNcCallout, `${type} should list an NC contact callout`).toBe(true);

      const assembly = buildCutawayModel(type);
      // Run idle frames so NC current track fades ON while NO track fades OFF
      for (let i = 0; i < 15; i += 1) {
        assembly.update(0.05, i * 0.05, {
          primaryActive: false,
          secondaryActive: false,
          cutawayOpen: 1,
          autoDemo: false,
        });
      }
      disposeObject3D(assembly.root);
    }
  });
});
