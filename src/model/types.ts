import { z } from 'zod';

export type Domain = 'electric' | 'pneumatic';

export type PortKind =
  | 'power_ac'
  | 'power_dc'
  | 'signal'
  | 'coil'
  | 'contact'
  | 'air';

export interface PortDef {
  id: string;
  label: string;
  domain: Domain;
  kind: PortKind;
  x: number;
  y: number;
}

export type ParamType = 'number' | 'string' | 'boolean' | 'select';

export interface ParamOption {
  value: string;
  labelKey: string;
}

export interface ParamDef {
  key: string;
  labelKey: string;
  type: ParamType;
  defaultValue: number | string | boolean;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  options?: ParamOption[];
}

export interface ContactPair {
  common: string;
  no?: string;
  nc?: string;
}

export type CurrentType = 'DC' | 'AC' | 'ANY';

export type BehaviorSpec =
  | {
      kind: 'electrical_source';
      mode: 'dc' | 'ac_1ph' | 'ac_3ph';
      terminals: {
        pos?: string;
        neg?: string;
        l?: string;
        n?: string;
        pe?: string;
        l1?: string;
        l2?: string;
        l3?: string;
      };
      voltageParam: string;
    }
  | {
      kind: 'ground_pe';
      port: string;
    }
  | {
      kind: 'passive_conductor';
      groups: string[][];
    }
  | {
      kind: 'manual_switch';
      contacts: ContactPair[];
      momentary: boolean;
      defaultClosed?: boolean;
    }
  | {
      kind: 'coil_driven_switch';
      coil: {
        a: string;
        b: string;
        ratedVParam: string;
        currentType: CurrentType;
        pullInRatio: number;
        dropOutRatio: number;
        delayMs: number;
      };
      contacts: ContactPair[];
    }
  | {
      kind: 'linked_contact';
      targetCoilParam: string;
      contacts: ContactPair[];
    }
  | {
      kind: 'timer';
      mode: 'TON' | 'TOF';
      coil: {
        a: string;
        b: string;
        ratedVParam: string;
        currentType: CurrentType;
      };
      delayMsParam: string;
      contacts: ContactPair[];
    }
  | {
      kind: 'protection';
      mode: 'mcb' | 'tor' | 'fuse';
      poles: Array<{ a: string; b: string }>;
      ratedCurrentParam: string;
      auxContacts?: ContactPair[];
    }
  | {
      kind: 'sensor';
      sensorType: 'limit_switch' | 'reed' | 'proximity_pnp' | 'pressure_switch';
      contacts?: ContactPair[];
      pnp?: {
        vPlus: string;
        vMinus: string;
        out: string;
      };
      pneumaticPort?: string;
    }
  | {
      kind: 'load';
      loadType: 'lamp' | 'buzzer' | 'solenoid' | 'resistor';
      a: string;
      b: string;
      ratedVParam: string;
      currentType: CurrentType;
      resistanceOhm: number;
      polar?: boolean;
    }
  | {
      kind: 'motor';
      motorType: 'dc' | 'ac_1ph' | 'ac_3ph' | 'ac_3ph_6t';
      ports: string[];
      ratedVParam: string;
      nominalCurrentA: number;
    }
  | {
      kind: 'pneumatic_source';
      port: string;
      pressureBarParam: string;
    }
  | {
      kind: 'pneumatic_regulator';
      inPort: string;
      outPort: string;
      maxPressureParam: string;
    }
  | {
      kind: 'pneumatic_vent';
      port: string;
      plugged?: boolean;
    }
  | {
      kind: 'pneumatic_manifold';
      ports: string[];
    }
  | {
      kind: 'directional_valve';
      valveType: '3_2' | '4_2' | '4_3' | '5_2' | '5_3';
      actuation: 'plain' | 'manual' | 'single_solenoid' | 'double_solenoid' | 'center_closed';
      ports: {
        p1: string;
        p2: string;
        p3: string;
        p4?: string;
        p5?: string;
        p14?: string;
        p12?: string;
      };
    }
  | {
      kind: 'flow_element';
      mode: 'throttle_check' | 'check' | 'shuttle_or' | 'and_dual';
      ports: string[];
    }
  | {
      kind: 'cylinder';
      acting: 'single' | 'double';
      portA: string;
      portB?: string;
      strokeParam: string;
      boreParam: string;
      loadNParam: string;
      maxPressureBar: number;
    }
  | {
      kind: 'pneumatic_gauge';
      port: string;
    };

export type ComponentCategory =
  | 'elec_sources'
  | 'elec_protection'
  | 'elec_switches'
  | 'elec_control'
  | 'elec_loads'
  | 'pneu_supply'
  | 'pneu_valves'
  | 'pneu_flow'
  | 'pneu_actuators';

export type ValveControlMethod =
  | 'none'
  | 'manual_button'
  | 'manual_detent'
  | 'roller_lever'
  | 'solenoid'
  | 'pneumatic_pilot'
  | 'spring';

export interface ComponentDef {
  type: string;
  domain: Domain | 'hybrid';
  category: ComponentCategory;
  nameKey: string;
  labelPrefix: string;
  width: number;
  height: number;
  ports: PortDef[];
  params: ParamDef[];
  behavior: BehaviorSpec;
  hiddenInLibrary?: boolean;
}

export type RotationDeg = 0 | 90 | 180 | 270;

export interface Point2D {
  x: number;
  y: number;
}

export interface ComponentInstance {
  id: string;
  type: string;
  x: number;
  y: number;
  rotation: RotationDeg;
  mirrored: boolean;
  label: string;
  params: Record<string, number | string | boolean>;
}

export interface WireEndpoint {
  componentId: string;
  portId: string;
}

export interface WireStyle {
  color?: string;
  gauge?: number;
}

export interface Wire {
  id: string;
  domain: Domain;
  from: WireEndpoint;
  to: WireEndpoint;
  waypoints: Point2D[];
  style?: WireStyle;
}

export type LayerFilter = 'all' | 'electric' | 'pneumatic';

export interface ProjectSettings {
  gridSnap: boolean;
  units: 'metric';
  layerFilter: LayerFilter;
}

export interface Project {
  version: string;
  name: string;
  components: ComponentInstance[];
  wires: Wire[];
  settings: ProjectSettings;
}

export type DiagnosticSeverity = 'error' | 'warning' | 'info';

export interface DiagnosticItem {
  id: string;
  code: string;
  severity: DiagnosticSeverity;
  domain: Domain | 'coupled';
  titleKey: string;
  messageKey: string;
  messageParams?: Record<string, string | number>;
  componentIds: string[];
  wireIds: string[];
  netId?: string;
}

export interface PortRuntimeState {
  voltageDc: number;
  voltageAcRms: number;
  phaseDeg: number;
  energized: boolean;
  pressureBar: number;
  netId?: string;
}

export interface ComponentRuntimeState {
  energized: boolean;
  active: boolean;
  tripped: boolean;
  closed: boolean;
  spoolPosition: 0 | 1 | 2;
  timerElapsedMs: number;
  timerProgress: number;
  motorRpm: number;
  motorDirection: -1 | 0 | 1;
  currentA: number;
  voltageDropV: number;
  pistonNorm: number;
  pistonMm: number;
  pistonVelocityMmS: number;
  pressureBar: number;
  chamberAPressureBar: number;
  chamberBPressureBar: number;
  faulted: boolean;
}

export interface WireRuntimeState {
  energized: boolean;
  voltageV: number;
  currentA: number;
  pressureBar: number;
  flowRate: number;
  faulted: boolean;
}

export interface SimulationSnapshot {
  tickCount: number;
  simTimeMs: number;
  running: boolean;
  speedMultiplier: number;
  components: Record<string, ComponentRuntimeState>;
  ports: Record<string, PortRuntimeState>;
  wires: Record<string, WireRuntimeState>;
  diagnostics: DiagnosticItem[];
}

export interface UserInteractionInput {
  pressedSwitches: Record<string, boolean>;
  toggledSwitches: Record<string, boolean>;
  selectorPositions: Record<string, number>;
  resetProtections: string[];
  tripTestProtections: string[];
}

export const Point2DSchema = z.object({
  x: z.number().finite(),
  y: z.number().finite(),
});

export const ComponentInstanceSchema = z.object({
  id: z.string().min(1),
  type: z.string().min(1),
  x: z.number().finite(),
  y: z.number().finite(),
  rotation: z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]),
  mirrored: z.boolean(),
  label: z.string(),
  params: z.record(z.string(), z.union([z.number(), z.string(), z.boolean()])),
});

export const WireEndpointSchema = z.object({
  componentId: z.string().min(1),
  portId: z.string().min(1),
});

export const WireSchema = z.object({
  id: z.string().min(1),
  domain: z.union([z.literal('electric'), z.literal('pneumatic')]),
  from: WireEndpointSchema,
  to: WireEndpointSchema,
  waypoints: z.array(Point2DSchema),
  style: z
    .object({
      color: z.string().optional(),
      gauge: z.number().positive().optional(),
    })
    .optional(),
});

export const ProjectSchema = z.object({
  version: z.string().min(1),
  name: z.string().min(1),
  components: z.array(ComponentInstanceSchema),
  wires: z.array(WireSchema),
  settings: z.object({
    gridSnap: z.boolean(),
    units: z.literal('metric'),
    layerFilter: z.union([z.literal('all'), z.literal('electric'), z.literal('pneumatic')]),
  }),
});
