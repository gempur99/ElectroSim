import type { ComponentInstance, Project, Wire } from '../model/types';

export interface CircuitTemplate {
  id: string;
  code: string;
  group: 'electric' | 'pneumatic';
  titleId: string;
  titleEn: string;
  descId: string;
  descEn: string;
  project: Project;
}

function comp(
  id: string,
  type: string,
  label: string,
  x: number,
  y: number,
  params: Record<string, number | string | boolean> = {},
): ComponentInstance {
  return { id, type, label, x, y, rotation: 0, mirrored: false, params };
}

function wire(
  id: string,
  domain: 'electric' | 'pneumatic',
  fromComp: string,
  fromPort: string,
  toComp: string,
  toPort: string,
  color?: string,
): Wire {
  return {
    id,
    domain,
    from: { componentId: fromComp, portId: fromPort },
    to: { componentId: toComp, portId: toPort },
    waypoints: [],
    style: color ? { color } : undefined,
  };
}

function makeProject(name: string, components: ComponentInstance[], wires: Wire[]): Project {
  return {
    version: '1.0',
    name,
    components,
    wires,
    settings: { gridSnap: true, units: 'metric', layerFilter: 'all' },
  };
}

export const CIRCUIT_TEMPLATES: CircuitTemplate[] = [
  // EM-01: Direct Lamp with Switch
  {
    id: 'EM-01',
    code: 'EM-01',
    group: 'electric',
    titleId: 'Lampu Langsung dengan Sakelar',
    titleEn: 'Direct Lamp with Toggle Switch',
    descId: 'Rangkaian dasar 24 VDC: sakelar toggle S1 menyalakan lampu indikator H1.',
    descEn: 'Basic 24 VDC circuit: toggle switch S1 powers indicator lamp H1.',
    project: makeProject(
      'EM-01',
      [
        comp('g1', 'dc_source', 'G1', 120, 60, { voltage: 24 }),
        comp('s1', 'toggle_switch', 'S1', 120, 200, { defaultClosed: false }),
        comp('h1', 'indicator_lamp', 'H1', 120, 340, { color: 'green', ratedVoltage: 24 }),
      ],
      [
        wire('w1', 'electric', 'g1', '+', 's1', '13', '#dc2626'),
        wire('w2', 'electric', 's1', '14', 'h1', 'X1', '#d97706'),
        wire('w3', 'electric', 'h1', 'X2', 'g1', '-', '#2563eb'),
      ],
    ),
  },

  // EM-02: Start-Stop Self-Holding with Relay + 1-Ph Motor
  {
    id: 'EM-02',
    code: 'EM-02',
    group: 'electric',
    titleId: 'Start-Stop Motor 1 Fasa (Self-Holding)',
    titleEn: 'Start-Stop 1-Ph Motor with Self-Holding',
    descId: 'Tekan S1 untuk mengunci relay K1 secara otomatis dan memutar motor; tekan S0 untuk berhenti.',
    descEn: 'Press S1 to latch relay K1 and run motor M1; press S0 to stop.',
    project: makeProject(
      'EM-02',
      [
        comp('g1', 'dc_source', 'G1', 80, 60, { voltage: 24 }),
        comp('s0', 'push_button_nc', 'S0', 100, 180),
        comp('s1', 'push_button_no', 'S1', 100, 300),
        comp('k1', 'relay_dpdt', 'K1', 260, 260, { ratedVoltage: 24, currentType: 'DC' }),
        comp('g2', 'ac_1ph_source', 'G2', 520, 60, { voltage: 230 }),
        comp('m1', 'motor_1ph', 'M1', 540, 340, { ratedVoltage: 230, loadFactor: 1 }),
      ],
      [
        wire('w1', 'electric', 'g1', '+', 's0', '11', '#dc2626'),
        wire('w2', 'electric', 's0', '12', 's1', '13', '#dc2626'),
        wire('w3', 'electric', 's0', '12', 'k1', '11', '#dc2626'),
        wire('w4', 'electric', 's1', '14', 'k1', 'A1', '#d97706'),
        wire('w5', 'electric', 'k1', '14', 'k1', 'A1', '#d97706'),
        wire('w6', 'electric', 'k1', 'A2', 'g1', '-', '#2563eb'),
        wire('w7', 'electric', 'g2', 'L', 'k1', '21', '#dc2626'),
        wire('w8', 'electric', 'k1', '24', 'm1', 'U1', '#d97706'),
        wire('w9', 'electric', 'm1', 'U2', 'g2', 'N', '#2563eb'),
      ],
    ),
  },

  // EM-03: DOL 3-Phase Motor with MCB + Contactor + TOR
  {
    id: 'EM-03',
    code: 'EM-03',
    group: 'electric',
    titleId: 'DOL Motor 3 Fasa (MCB + Kontaktor + TOR)',
    titleEn: '3-Phase DOL Motor Starter (MCB + Contactor + TOR)',
    descId: 'Starter Direct-On-Line lengkap dengan proteksi MCB, kontak pengunci kontaktor K1, dan overload TOR F2.',
    descEn: 'Complete DOL starter with 3P MCB, self-holding contactor K1, and thermal overload F2.',
    project: makeProject(
      'EM-03',
      [
        comp('g1', 'ac_3ph_source', 'G1', 80, 40, { voltage: 400 }),
        comp('f1', 'mcb_3p', 'F1', 100, 160, { ratedCurrent: 16, closed: true }),
        comp('k1', 'contactor_3p', 'K1', 80, 280, { ratedVoltage: 230, currentType: 'AC' }),
        comp('f2', 'tor_relay', 'F2', 80, 400, { ratedCurrent: 8 }),
        comp('m1', 'motor_3ph', 'M1', 100, 520, { ratedVoltage: 400, loadFactor: 1 }),
        comp('s0', 'push_button_nc', 'S0', 380, 180),
        comp('s1', 'push_button_no', 'S1', 380, 300),
      ],
      [
        // Power wiring
        wire('wp1', 'electric', 'g1', 'L1', 'f1', '1', '#dc2626'),
        wire('wp2', 'electric', 'g1', 'L2', 'f1', '3', '#1e293b'),
        wire('wp3', 'electric', 'g1', 'L3', 'f1', '5', '#64748b'),
        wire('wp4', 'electric', 'f1', '2', 'k1', '1', '#dc2626'),
        wire('wp5', 'electric', 'f1', '4', 'k1', '3', '#1e293b'),
        wire('wp6', 'electric', 'f1', '6', 'k1', '5', '#64748b'),
        wire('wp7', 'electric', 'k1', '2', 'f2', '1', '#dc2626'),
        wire('wp8', 'electric', 'k1', '4', 'f2', '3', '#1e293b'),
        wire('wp9', 'electric', 'k1', '6', 'f2', '5', '#64748b'),
        wire('wp10', 'electric', 'f2', '2', 'm1', 'U1', '#dc2626'),
        wire('wp11', 'electric', 'f2', '4', 'm1', 'V1', '#1e293b'),
        wire('wp12', 'electric', 'f2', '6', 'm1', 'W1', '#64748b'),
        // Control wiring (230V L1-N through TOR 95-96)
        wire('wc1', 'electric', 'f1', '2', 'f2', '95', '#d97706'),
        wire('wc2', 'electric', 'f2', '96', 's0', '11', '#d97706'),
        wire('wc3', 'electric', 's0', '12', 's1', '13', '#d97706'),
        wire('wc4', 'electric', 's0', '12', 'k1', '13', '#d97706'),
        wire('wc5', 'electric', 's1', '14', 'k1', 'A1', '#d97706'),
        wire('wc6', 'electric', 'k1', '14', 'k1', 'A1', '#d97706'),
        wire('wc7', 'electric', 'k1', 'A2', 'g1', 'N', '#2563eb'),
      ],
    ),
  },

  // EM-04: Forward-Reverse 3-Phase with Cross NC Interlock
  {
    id: 'EM-04',
    code: 'EM-04',
    group: 'electric',
    titleId: 'Forward-Reverse 3 Fasa (Interlock NC Silang)',
    titleEn: '3-Phase Forward-Reverse with Cross NC Interlock',
    descId: 'Kontaktor K1 (Maju) dan K2 (Mundur) saling mengunci lewat kontak NC 21-22 sehingga tidak bisa aktif bersamaan.',
    descEn: 'K1 (FWD) and K2 (REV) are cross-interlocked via NC contacts 21-22.',
    project: makeProject(
      'EM-04',
      [
        comp('g1', 'ac_3ph_source', 'G1', 60, 40, { voltage: 400 }),
        comp('k1', 'contactor_3p', 'K1', 40, 180, { ratedVoltage: 230, currentType: 'AC' }),
        comp('k2', 'contactor_3p', 'K2', 280, 180, { ratedVoltage: 230, currentType: 'AC' }),
        comp('m1', 'motor_3ph', 'M1', 160, 340, { ratedVoltage: 400, loadFactor: 1 }),
        comp('s0', 'push_button_nc', 'S0', 540, 80),
        comp('s1', 'push_button_no', 'S1', 500, 200),
        comp('s2', 'push_button_no', 'S2', 620, 200),
      ],
      [
        // Power K1 (L1->U1, L2->V1, L3->W1)
        wire('p1', 'electric', 'g1', 'L1', 'k1', '1', '#dc2626'),
        wire('p2', 'electric', 'g1', 'L2', 'k1', '3', '#1e293b'),
        wire('p3', 'electric', 'g1', 'L3', 'k1', '5', '#64748b'),
        wire('p4', 'electric', 'k1', '2', 'm1', 'U1', '#dc2626'),
        wire('p5', 'electric', 'k1', '4', 'm1', 'V1', '#1e293b'),
        wire('p6', 'electric', 'k1', '6', 'm1', 'W1', '#64748b'),
        // Power K2 (L1->U1, L3->V1, L2->W1 -> reversed sequence!)
        wire('p7', 'electric', 'g1', 'L1', 'k2', '1', '#dc2626'),
        wire('p8', 'electric', 'g1', 'L2', 'k2', '3', '#1e293b'),
        wire('p9', 'electric', 'g1', 'L3', 'k2', '5', '#64748b'),
        wire('p10', 'electric', 'k2', '2', 'm1', 'U1', '#dc2626'),
        wire('p11', 'electric', 'k2', '4', 'm1', 'W1', '#1e293b'),
        wire('p12', 'electric', 'k2', '6', 'm1', 'V1', '#64748b'),
        // Control
        wire('c1', 'electric', 'g1', 'L1', 's0', '11', '#d97706'),
        wire('c2', 'electric', 's0', '12', 's1', '13', '#d97706'),
        wire('c3', 'electric', 's0', '12', 'k1', '13', '#d97706'),
        wire('c4', 'electric', 's0', '12', 's2', '13', '#d97706'),
        wire('c5', 'electric', 's0', '12', 'k2', '13', '#d97706'),
        // FWD interlock via K2 NC 21-22
        wire('c6', 'electric', 's1', '14', 'k2', '21', '#d97706'),
        wire('c7', 'electric', 'k1', '14', 'k2', '21', '#d97706'),
        wire('c8', 'electric', 'k2', '22', 'k1', 'A1', '#d97706'),
        // REV interlock via K1 NC 21-22
        wire('c9', 'electric', 's2', '14', 'k1', '21', '#d97706'),
        wire('c10', 'electric', 'k2', '14', 'k1', '21', '#d97706'),
        wire('c11', 'electric', 'k1', '22', 'k2', 'A1', '#d97706'),
        // Neutral return
        wire('c12', 'electric', 'k1', 'A2', 'g1', 'N', '#2563eb'),
        wire('c13', 'electric', 'k2', 'A2', 'g1', 'N', '#2563eb'),
      ],
    ),
  },

  // EM-05: Timer ON-Delay Lamp
  {
    id: 'EM-05',
    code: 'EM-05',
    group: 'electric',
    titleId: 'Timer ON-Delay Menyalakan Lampu',
    titleEn: 'ON-Delay Timer Controlling Lamp',
    descId: 'Saat sakelar S1 ditutup, timer KT1 menghitung mundur lalu menutup kontak 15-18 untuk menyalakan lampu H1.',
    descEn: 'Closing S1 starts TON timer KT1; after delay, contact 15-18 lights lamp H1.',
    project: makeProject(
      'EM-05',
      [
        comp('g1', 'dc_source', 'G1', 80, 60, { voltage: 24 }),
        comp('s1', 'toggle_switch', 'S1', 100, 180, { defaultClosed: false }),
        comp('kt1', 'timer_ton', 'KT1', 220, 200, { delayMs: 1000, ratedVoltage: 24, currentType: 'DC' }),
        comp('h1', 'indicator_lamp', 'H1', 280, 340, { color: 'amber', ratedVoltage: 24 }),
      ],
      [
        wire('w1', 'electric', 'g1', '+', 's1', '13', '#dc2626'),
        wire('w2', 'electric', 's1', '14', 'kt1', 'A1', '#d97706'),
        wire('w3', 'electric', 'kt1', 'A2', 'g1', '-', '#2563eb'),
        wire('w4', 'electric', 'g1', '+', 'kt1', '15', '#dc2626'),
        wire('w5', 'electric', 'kt1', '18', 'h1', 'X1', '#d97706'),
        wire('w6', 'electric', 'h1', 'X2', 'g1', '-', '#2563eb'),
      ],
    ),
  },

  // EM-06: Star-Delta Automatic Starter
  {
    id: 'EM-06',
    code: 'EM-06',
    group: 'electric',
    titleId: 'Starter Star-Delta Otomatis (3 Kontaktor + Timer)',
    titleEn: 'Automatic Star-Delta Starter (3 Contactors + Timer)',
    descId: 'Motor 6-terminal mulai dalam hubungan Bintang (K1+K2) lalu berpindah otomatis ke Segitiga (K1+K3) oleh KT1.',
    descEn: '6-terminal motor starts in Star (K1+K2), then KT1 switches to Delta (K1+K3).',
    project: makeProject(
      'EM-06',
      [
        comp('g1', 'ac_3ph_source', 'G1', 60, 40, { voltage: 400 }),
        comp('k1', 'contactor_3p', 'K1', 40, 160, { ratedVoltage: 230, currentType: 'AC' }),
        comp('m1', 'motor_3ph_6t', 'M1', 60, 300, { ratedVoltage: 400, loadFactor: 1 }),
        comp('k2', 'contactor_3p', 'K2', 40, 440, { ratedVoltage: 230, currentType: 'AC' }),
        comp('k3', 'contactor_3p', 'K3', 280, 440, { ratedVoltage: 230, currentType: 'AC' }),
        comp('s1', 'toggle_switch', 'S1', 380, 120, { defaultClosed: false }),
        comp('kt1', 'timer_ton', 'KT1', 480, 180, { delayMs: 800, ratedVoltage: 230, currentType: 'AC' }),
      ],
      [
        // Main power K1 -> U1, V1, W1
        wire('p1', 'electric', 'g1', 'L1', 'k1', '1', '#dc2626'),
        wire('p2', 'electric', 'g1', 'L2', 'k1', '3', '#1e293b'),
        wire('p3', 'electric', 'g1', 'L3', 'k1', '5', '#64748b'),
        wire('p4', 'electric', 'k1', '2', 'm1', 'U1', '#dc2626'),
        wire('p5', 'electric', 'k1', '4', 'm1', 'V1', '#1e293b'),
        wire('p6', 'electric', 'k1', '6', 'm1', 'W1', '#64748b'),
        // Star K2 shorts W2-U2-V2
        wire('ps1', 'electric', 'm1', 'W2', 'k2', '1', '#94a3b8'),
        wire('ps2', 'electric', 'm1', 'U2', 'k2', '3', '#94a3b8'),
        wire('ps3', 'electric', 'm1', 'V2', 'k2', '5', '#94a3b8'),
        wire('ps4', 'electric', 'k2', '2', 'k2', '4', '#94a3b8'),
        wire('ps5', 'electric', 'k2', '4', 'k2', '6', '#94a3b8'),
        // Delta K3 bridges L1-W2, L2-U2, L3-V2
        wire('pd1', 'electric', 'k1', '2', 'k3', '1', '#dc2626'),
        wire('pd2', 'electric', 'k1', '4', 'k3', '3', '#1e293b'),
        wire('pd3', 'electric', 'k1', '6', 'k3', '5', '#64748b'),
        wire('pd4', 'electric', 'k3', '2', 'm1', 'W2', '#dc2626'),
        wire('pd5', 'electric', 'k3', '4', 'm1', 'U2', '#1e293b'),
        wire('pd6', 'electric', 'k3', '6', 'm1', 'V2', '#64748b'),
        // Control
        wire('c1', 'electric', 'g1', 'L1', 's1', '13', '#d97706'),
        wire('c2', 'electric', 's1', '14', 'k1', 'A1', '#d97706'),
        wire('c3', 'electric', 's1', '14', 'kt1', 'A1', '#d97706'),
        wire('c4', 'electric', 's1', '14', 'kt1', '15', '#d97706'),
        wire('c5', 'electric', 'kt1', '16', 'k3', '21', '#d97706'),
        wire('c6', 'electric', 'k3', '22', 'k2', 'A1', '#d97706'),
        wire('c7', 'electric', 'kt1', '18', 'k2', '21', '#d97706'),
        wire('c8', 'electric', 'k2', '22', 'k3', 'A1', '#d97706'),
        wire('c9', 'electric', 'k1', 'A2', 'g1', 'N', '#2563eb'),
        wire('c10', 'electric', 'kt1', 'A2', 'g1', 'N', '#2563eb'),
        wire('c11', 'electric', 'k2', 'A2', 'g1', 'N', '#2563eb'),
        wire('c12', 'electric', 'k3', 'A2', 'g1', 'N', '#2563eb'),
      ],
    ),
  },

  // EM-07: Intentional Short Circuit -> E-001 & MCB Trip
  {
    id: 'EM-07',
    code: 'EM-07',
    group: 'electric',
    titleId: 'Uji Korsleting Sengaja (E-001)',
    titleEn: 'Intentional Short Circuit Fault (E-001)',
    descId: 'Fasa L dihubungkan langsung ke N melalui MCB F1 sehingga MCB trip dan diagnostik E-001 muncul.',
    descEn: 'Live L is shorted directly to Neutral N through MCB F1, triggering trip and E-001.',
    project: makeProject(
      'EM-07',
      [
        comp('g1', 'ac_1ph_source', 'G1', 120, 60, { voltage: 230 }),
        comp('f1', 'mcb_1p', 'F1', 120, 200, { ratedCurrent: 10, closed: true }),
      ],
      [
        wire('w1', 'electric', 'g1', 'L', 'f1', '1', '#dc2626'),
        wire('w2', 'electric', 'f1', '2', 'g1', 'N', '#2563eb'),
      ],
    ),
  },

  // EM-08: Coil Without Return Path -> E-002
  {
    id: 'EM-08',
    code: 'EM-08',
    group: 'electric',
    titleId: 'Uji Koil Tanpa Jalur Kembali (E-002)',
    titleEn: 'Coil Missing Return Path (E-002)',
    descId: 'Terminal A1 koil K1 tersambung ke +24V tetapi A2 dibiarkan terbuka; terdeteksi E-002.',
    descEn: 'Relay coil K1 A1 is wired to +24V while A2 is floating; triggers E-002.',
    project: makeProject(
      'EM-08',
      [
        comp('g1', 'dc_source', 'G1', 120, 60, { voltage: 24 }),
        comp('s1', 'toggle_switch', 'S1', 120, 180, { defaultClosed: true }),
        comp('k1', 'relay_dpdt', 'K1', 120, 320, { ratedVoltage: 24, currentType: 'DC' }),
      ],
      [
        wire('w1', 'electric', 'g1', '+', 's1', '13', '#dc2626'),
        wire('w2', 'electric', 's1', '14', 'k1', 'A1', '#d97706'),
      ],
    ),
  },

  // EP-01: Single-Acting Cylinder + 3/2 Solenoid Spring Return
  {
    id: 'EP-01',
    code: 'EP-01',
    group: 'pneumatic',
    titleId: 'Silinder Kerja Tunggal + Katup 3/2 Solenoid',
    titleEn: 'Single-Acting Cylinder + 3/2 Solenoid Valve',
    descId: 'Silinder 1A1 maju saat solenoid Y1 aktif dan kembali oleh pegas saat S1 dibuka.',
    descEn: 'Cylinder 1A1 extends when Y1 is energized and spring-returns when S1 opens.',
    project: makeProject(
      'EP-01',
      [
        comp('g1', 'dc_source', 'G1', 80, 60, { voltage: 24 }),
        comp('s1', 'toggle_switch', 'S1', 80, 180, { defaultClosed: false }),
        comp('y1', 'solenoid_coil', 'Y1', 80, 300, { ratedVoltage: 24, currentType: 'DC' }),
        comp('z1', 'compressor', '0Z1', 360, 340, { pressureBar: 6 }),
        comp('v1', 'valve_32_solenoid', '1V1', 340, 220, { solenoid14: 'Y1' }),
        comp('a1', 'cylinder_single', '1A1', 340, 80, { strokeMm: 100, boreMm: 32, loadN: 20 }),
      ],
      [
        wire('we1', 'electric', 'g1', '+', 's1', '13', '#dc2626'),
        wire('we2', 'electric', 's1', '14', 'y1', 'A1', '#d97706'),
        wire('we3', 'electric', 'y1', 'A2', 'g1', '-', '#2563eb'),
        wire('wp1', 'pneumatic', 'z1', '1', 'v1', '1'),
        wire('wp2', 'pneumatic', 'v1', '2', 'a1', 'A'),
      ],
    ),
  },

  // EP-02: Double-Acting Cylinder + 5/2 Single Solenoid
  {
    id: 'EP-02',
    code: 'EP-02',
    group: 'pneumatic',
    titleId: 'Silinder Kerja Ganda + Katup 5/2 Single Solenoid',
    titleEn: 'Double-Acting Cylinder + 5/2 Single Solenoid',
    descId: 'Katup 5/2 pegas-kembali mengendalikan langkah maju dan mundur silinder kerja ganda 1A1.',
    descEn: '5/2 spring-return valve extends and retracts double-acting cylinder 1A1.',
    project: makeProject(
      'EP-02',
      [
        comp('g1', 'dc_source', 'G1', 80, 60, { voltage: 24 }),
        comp('s1', 'toggle_switch', 'S1', 80, 180, { defaultClosed: false }),
        comp('y1', 'solenoid_coil', 'Y1', 80, 300, { ratedVoltage: 24, currentType: 'DC' }),
        comp('z1', 'compressor', '0Z1', 360, 340, { pressureBar: 6 }),
        comp('v1', 'valve_52_single', '1V1', 340, 220, { solenoid14: 'Y1' }),
        comp('a1', 'cylinder_double', '1A1', 340, 80, { strokeMm: 100, boreMm: 32, loadN: 20 }),
      ],
      [
        wire('we1', 'electric', 'g1', '+', 's1', '13', '#dc2626'),
        wire('we2', 'electric', 's1', '14', 'y1', 'A1', '#d97706'),
        wire('we3', 'electric', 'y1', 'A2', 'g1', '-', '#2563eb'),
        wire('wp1', 'pneumatic', 'z1', '1', 'v1', '1'),
        wire('wp2', 'pneumatic', 'v1', '4', 'a1', 'A'),
        wire('wp3', 'pneumatic', 'v1', '2', 'a1', 'B'),
      ],
    ),
  },

  // EP-03: Double-Acting Cylinder + 5/2 Double Solenoid (Memory)
  {
    id: 'EP-03',
    code: 'EP-03',
    group: 'pneumatic',
    titleId: 'Silinder Kerja Ganda + Katup 5/2 Double Solenoid',
    titleEn: 'Double-Acting Cylinder + 5/2 Double Solenoid',
    descId: 'Katup bistabil menyimpan posisi: impuls S1 (Y1) memajukan piston, impuls S2 (Y2) memundurkan piston.',
    descEn: 'Bistable memory valve: pulse S1 (Y1) extends, pulse S2 (Y2) retracts.',
    project: makeProject(
      'EP-03',
      [
        comp('g1', 'dc_source', 'G1', 80, 60, { voltage: 24 }),
        comp('s1', 'push_button_no', 'S1', 60, 180),
        comp('s2', 'push_button_no', 'S2', 160, 180),
        comp('y1', 'solenoid_coil', 'Y1', 60, 300, { ratedVoltage: 24, currentType: 'DC' }),
        comp('y2', 'solenoid_coil', 'Y2', 160, 300, { ratedVoltage: 24, currentType: 'DC' }),
        comp('z1', 'compressor', '0Z1', 400, 340, { pressureBar: 6 }),
        comp('v1', 'valve_52_double', '1V1', 380, 220, { solenoid14: 'Y1', solenoid12: 'Y2' }),
        comp('a1', 'cylinder_double', '1A1', 380, 80, { strokeMm: 100, boreMm: 32, loadN: 20 }),
      ],
      [
        wire('we1', 'electric', 'g1', '+', 's1', '13', '#dc2626'),
        wire('we2', 'electric', 'g1', '+', 's2', '13', '#dc2626'),
        wire('we3', 'electric', 's1', '14', 'y1', 'A1', '#d97706'),
        wire('we4', 'electric', 's2', '14', 'y2', 'A1', '#d97706'),
        wire('we5', 'electric', 'y1', 'A2', 'g1', '-', '#2563eb'),
        wire('we6', 'electric', 'y2', 'A2', 'g1', '-', '#2563eb'),
        wire('wp1', 'pneumatic', 'z1', '1', 'v1', '1'),
        wire('wp2', 'pneumatic', 'v1', '4', 'a1', 'A'),
        wire('wp3', 'pneumatic', 'v1', '2', 'a1', 'B'),
      ],
    ),
  },

  // EP-04: Indirect Relay Control
  {
    id: 'EP-04',
    code: 'EP-04',
    group: 'pneumatic',
    titleId: 'Kontrol Tak Langsung dengan Relay K1',
    titleEn: 'Indirect Valve Control via Relay K1',
    descId: 'Sakelar S1 mengaktifkan koil relay K1; kontak NO K1 menggerakkan solenoid katup Y1.',
    descEn: 'Switch S1 energizes relay K1; K1 NO contact drives valve solenoid Y1.',
    project: makeProject(
      'EP-04',
      [
        comp('g1', 'dc_source', 'G1', 60, 60, { voltage: 24 }),
        comp('s1', 'toggle_switch', 'S1', 60, 180, { defaultClosed: false }),
        comp('k1', 'relay_dpdt', 'K1', 160, 180, { ratedVoltage: 24, currentType: 'DC' }),
        comp('y1', 'solenoid_coil', 'Y1', 220, 320, { ratedVoltage: 24, currentType: 'DC' }),
        comp('z1', 'compressor', '0Z1', 440, 340, { pressureBar: 6 }),
        comp('v1', 'valve_52_single', '1V1', 420, 220, { solenoid14: 'Y1' }),
        comp('a1', 'cylinder_double', '1A1', 420, 80, { strokeMm: 100, boreMm: 32, loadN: 20 }),
      ],
      [
        wire('we1', 'electric', 'g1', '+', 's1', '13', '#dc2626'),
        wire('we2', 'electric', 's1', '14', 'k1', 'A1', '#d97706'),
        wire('we3', 'electric', 'k1', 'A2', 'g1', '-', '#2563eb'),
        wire('we4', 'electric', 'g1', '+', 'k1', '11', '#dc2626'),
        wire('we5', 'electric', 'k1', '14', 'y1', 'A1', '#d97706'),
        wire('we6', 'electric', 'y1', 'A2', 'g1', '-', '#2563eb'),
        wire('wp1', 'pneumatic', 'z1', '1', 'v1', '1'),
        wire('wp2', 'pneumatic', 'v1', '4', 'a1', 'A'),
        wire('wp3', 'pneumatic', 'v1', '2', 'a1', 'B'),
      ],
    ),
  },

  // EP-05: Automatic Reciprocating Cycle with Reed Sensors 1B1 & 1B2
  {
    id: 'EP-05',
    code: 'EP-05',
    group: 'pneumatic',
    titleId: 'Siklus Otomatis Maju-Mundur (1B1 & 1B2)',
    titleEn: 'Auto-Reciprocating Cylinder (1B1 & 1B2)',
    descId: 'Saat S1 ON, sensor reed 1B1 (pangkal) memicu Y1 maju dan 1B2 (ujung) memicu Y2 mundur berulang.',
    descEn: 'When S1 is ON, reed sensors 1B1 and 1B2 continuously reciprocate cylinder 1A1.',
    project: makeProject(
      'EP-05',
      [
        comp('g1', 'dc_source', 'G1', 40, 60, { voltage: 24 }),
        comp('s1', 'toggle_switch', 'S1', 40, 160, { defaultClosed: true }),
        comp('b1', 'reed_sensor', '1B1', 40, 280, { targetCylinder: '1A1', triggerPosNorm: 0 }),
        comp('b2', 'reed_sensor', '1B2', 160, 280, { targetCylinder: '1A1', triggerPosNorm: 1 }),
        comp('y1', 'solenoid_coil', 'Y1', 40, 400, { ratedVoltage: 24, currentType: 'DC' }),
        comp('y2', 'solenoid_coil', 'Y2', 160, 400, { ratedVoltage: 24, currentType: 'DC' }),
        comp('z1', 'compressor', '0Z1', 420, 340, { pressureBar: 6 }),
        comp('v1', 'valve_52_double', '1V1', 400, 220, { solenoid14: 'Y1', solenoid12: 'Y2' }),
        comp('a1', 'cylinder_double', '1A1', 400, 80, { strokeMm: 100, boreMm: 32, loadN: 20 }),
      ],
      [
        wire('we1', 'electric', 'g1', '+', 's1', '13', '#dc2626'),
        wire('we2', 'electric', 's1', '14', 'b1', '13', '#d97706'),
        wire('we3', 'electric', 'b1', '14', 'y1', 'A1', '#d97706'),
        wire('we4', 'electric', 'g1', '+', 'b2', '13', '#dc2626'),
        wire('we5', 'electric', 'b2', '14', 'y2', 'A1', '#d97706'),
        wire('we6', 'electric', 'y1', 'A2', 'g1', '-', '#2563eb'),
        wire('we7', 'electric', 'y2', 'A2', 'g1', '-', '#2563eb'),
        wire('wp1', 'pneumatic', 'z1', '1', 'v1', '1'),
        wire('wp2', 'pneumatic', 'v1', '4', 'a1', 'A'),
        wire('wp3', 'pneumatic', 'v1', '2', 'a1', 'B'),
      ],
    ),
  },

  // EP-06: Two-Cylinder Sequence A+ B+ B- A-
  {
    id: 'EP-06',
    code: 'EP-06',
    group: 'pneumatic',
    titleId: 'Urutan Dua Silinder A+ B+ B− A−',
    titleEn: 'Two-Cylinder Sequence A+ B+ B− A−',
    descId: 'Rangkaian sekuensial kaskade 2-grup: 1A1 maju, 2A1 maju, 2A1 mundur, lalu 1A1 mundur.',
    descEn: '2-group cascade sequential circuit executing A+ B+ B- A-.',
    project: makeProject(
      'EP-06',
      [
        comp('g1', 'dc_source', 'G1', 40, 40, { voltage: 24 }),
        comp('s1', 'toggle_switch', 'S1', 40, 140, { defaultClosed: true }),
        comp('k1', 'relay_dpdt', 'K1', 260, 160, { ratedVoltage: 24, currentType: 'DC' }),
        comp('b1', 'limit_switch_no', '1B1', 40, 260, { targetCylinder: '1A1', triggerPosNorm: 0 }),
        comp('b1nc', 'limit_switch_nc', '1B1_rst', 260, 40, { targetCylinder: '1A1', triggerPosNorm: 0 }),
        comp('b2', 'limit_switch_no', '1B2', 120, 260, { targetCylinder: '1A1', triggerPosNorm: 1 }),
        comp('b3', 'limit_switch_no', '2B1', 440, 260, { targetCylinder: '2A1', triggerPosNorm: 0 }),
        comp('b4', 'limit_switch_no', '2B2', 200, 260, { targetCylinder: '2A1', triggerPosNorm: 1 }),
        comp('y1', 'solenoid_coil', 'Y1', 40, 400, { ratedVoltage: 24, currentType: 'DC' }),
        comp('y2', 'solenoid_coil', 'Y2', 440, 400, { ratedVoltage: 24, currentType: 'DC' }),
        comp('y3', 'solenoid_coil', 'Y3', 120, 400, { ratedVoltage: 24, currentType: 'DC' }),
        comp('y4', 'solenoid_coil', 'Y4', 360, 400, { ratedVoltage: 24, currentType: 'DC' }),
        comp('z1', 'compressor', '0Z1', 640, 360, { pressureBar: 6 }),
        comp('m1', 'manifold_3', 'Z1', 720, 320),
        comp('v1', 'valve_52_double', '1V1', 600, 200, { solenoid14: 'Y1', solenoid12: 'Y2' }),
        comp('v2', 'valve_52_double', '2V1', 780, 200, { solenoid14: 'Y3', solenoid12: 'Y4' }),
        comp('a1', 'cylinder_double', '1A1', 600, 60, { strokeMm: 100, boreMm: 32, loadN: 20 }),
        comp('a2', 'cylinder_double', '2A1', 780, 60, { strokeMm: 100, boreMm: 32, loadN: 20 }),
      ],
      [
        // Group 1 (K1 11-12 NC): S1 -> 1B1 -> Y1 (A+), 1B2 -> Y3 (B+)
        wire('e1', 'electric', 'g1', '+', 'k1', '11', '#dc2626'),
        wire('e2', 'electric', 'k1', '12', 's1', '13', '#d97706'),
        wire('e3', 'electric', 's1', '14', 'b1', '13', '#d97706'),
        wire('e4', 'electric', 'b1', '14', 'y1', 'A1', '#d97706'),
        wire('e5', 'electric', 'k1', '12', 'b2', '13', '#d97706'),
        wire('e6', 'electric', 'b2', '14', 'y3', 'A1', '#d97706'),
        // Cascade switch K1 coil via 1B1_rst (opens at 1A1=0) and 2B2 or self-hold K1 21-24
        wire('e7', 'electric', 'g1', '+', 'b1nc', '11', '#dc2626'),
        wire('e8', 'electric', 'b1nc', '12', 'b4', '13', '#d97706'),
        wire('e9', 'electric', 'b1nc', '12', 'k1', '21', '#d97706'),
        wire('e10', 'electric', 'b4', '14', 'k1', 'A1', '#d97706'),
        wire('e11', 'electric', 'k1', '24', 'k1', 'A1', '#d97706'),
        // Group 2 (K1 11-14 NO): Y4 (B-), then 2B1 -> Y2 (A-)
        wire('e12', 'electric', 'k1', '14', 'y4', 'A1', '#d97706'),
        wire('e13', 'electric', 'k1', '14', 'b3', '13', '#d97706'),
        wire('e14', 'electric', 'b3', '14', 'y2', 'A1', '#d97706'),
        // Returns
        wire('e15', 'electric', 'k1', 'A2', 'g1', '-', '#2563eb'),
        wire('e16', 'electric', 'y1', 'A2', 'g1', '-', '#2563eb'),
        wire('e17', 'electric', 'y2', 'A2', 'g1', '-', '#2563eb'),
        wire('e18', 'electric', 'y3', 'A2', 'g1', '-', '#2563eb'),
        wire('e19', 'electric', 'y4', 'A2', 'g1', '-', '#2563eb'),
        // Pneumatic supply & actuators
        wire('p1', 'pneumatic', 'z1', '1', 'm1', '1'),
        wire('p2', 'pneumatic', 'm1', '2', 'v1', '1'),
        wire('p3', 'pneumatic', 'm1', '4', 'v2', '1'),
        wire('p4', 'pneumatic', 'v1', '4', 'a1', 'A'),
        wire('p5', 'pneumatic', 'v1', '2', 'a1', 'B'),
        wire('p6', 'pneumatic', 'v2', '4', 'a2', 'A'),
        wire('p7', 'pneumatic', 'v2', '2', 'a2', 'B'),
      ],
    ),
  },

  // EP-07: Meter-Out Flow Control
  {
    id: 'EP-07',
    code: 'EP-07',
    group: 'pneumatic',
    titleId: 'Pengatur Kecepatan Silinder (Meter-Out)',
    titleEn: 'Meter-Out Flow Control Speed Regulation',
    descId: 'Katup flow control 1V2 mencekik udara buang dari ruang B sehingga kecepatan maju 1A1 melambat halus.',
    descEn: 'Flow control 1V2 throttles exhaust from chamber B for smooth speed control.',
    project: makeProject(
      'EP-07',
      [
        comp('g1', 'dc_source', 'G1', 60, 60, { voltage: 24 }),
        comp('s1', 'toggle_switch', 'S1', 60, 180, { defaultClosed: true }),
        comp('y1', 'solenoid_coil', 'Y1', 60, 300, { ratedVoltage: 24, currentType: 'DC' }),
        comp('z1', 'compressor', '0Z1', 360, 380, { pressureBar: 6 }),
        comp('v1', 'valve_52_single', '1V1', 340, 260, { solenoid14: 'Y1' }),
        comp('fc1', 'flow_control', '1V2', 440, 140, { throttlePct: 20, oneWay: true }),
        comp('a1', 'cylinder_double', '1A1', 340, 40, { strokeMm: 100, boreMm: 32, loadN: 20 }),
      ],
      [
        wire('we1', 'electric', 'g1', '+', 's1', '13', '#dc2626'),
        wire('we2', 'electric', 's1', '14', 'y1', 'A1', '#d97706'),
        wire('we3', 'electric', 'y1', 'A2', 'g1', '-', '#2563eb'),
        wire('wp1', 'pneumatic', 'z1', '1', 'v1', '1'),
        wire('wp2', 'pneumatic', 'v1', '4', 'a1', 'A'),
        wire('wp3', 'pneumatic', 'v1', '2', 'fc1', '1'),
        wire('wp4', 'pneumatic', 'fc1', '2', 'a1', 'B'),
      ],
    ),
  },

  // EP-08: Low Pressure Fault P-001
  {
    id: 'EP-08',
    code: 'EP-08',
    group: 'pneumatic',
    titleId: 'Uji Tekanan Di Bawah Minimum (P-001)',
    titleEn: 'Insufficient Air Pressure Fault (P-001)',
    descId: 'Kompresor disetel ke 0.8 bar sehingga silinder 1A1 diam dan terdeteksi peringatan P-001.',
    descEn: 'Compressor set to 0.8 bar stalls cylinder 1A1 and triggers diagnostic P-001.',
    project: makeProject(
      'EP-08',
      [
        comp('g1', 'dc_source', 'G1', 60, 60, { voltage: 24 }),
        comp('s1', 'toggle_switch', 'S1', 60, 180, { defaultClosed: true }),
        comp('y1', 'solenoid_coil', 'Y1', 60, 300, { ratedVoltage: 24, currentType: 'DC' }),
        comp('z1', 'compressor', '0Z1', 360, 340, { pressureBar: 0.8 }),
        comp('v1', 'valve_32_solenoid', '1V1', 340, 220, { solenoid14: 'Y1' }),
        comp('a1', 'cylinder_single', '1A1', 340, 80, { strokeMm: 100, boreMm: 32, loadN: 20 }),
      ],
      [
        wire('we1', 'electric', 'g1', '+', 's1', '13', '#dc2626'),
        wire('we2', 'electric', 's1', '14', 'y1', 'A1', '#d97706'),
        wire('we3', 'electric', 'y1', 'A2', 'g1', '-', '#2563eb'),
        wire('wp1', 'pneumatic', 'z1', '1', 'v1', '1'),
        wire('wp2', 'pneumatic', 'v1', '2', 'a1', 'A'),
      ],
    ),
  },

  // EP-09: Double Solenoid Simultaneous Conflict P-005
  {
    id: 'EP-09',
    code: 'EP-09',
    group: 'pneumatic',
    titleId: 'Uji Konflik Solenoid Ganda (P-005)',
    titleEn: 'Double Solenoid Conflict Fault (P-005)',
    descId: 'Kedua solenoid Y1 dan Y2 katup 5/2 aktif bersamaan sehingga terdeteksi konflik P-005.',
    descEn: 'Both solenoids Y1 and Y2 are energized simultaneously on 5/2 valve, triggering P-005.',
    project: makeProject(
      'EP-09',
      [
        comp('g1', 'dc_source', 'G1', 80, 60, { voltage: 24 }),
        comp('s1', 'toggle_switch', 'S1', 80, 180, { defaultClosed: true }),
        comp('y1', 'solenoid_coil', 'Y1', 40, 300, { ratedVoltage: 24, currentType: 'DC' }),
        comp('y2', 'solenoid_coil', 'Y2', 140, 300, { ratedVoltage: 24, currentType: 'DC' }),
        comp('z1', 'compressor', '0Z1', 380, 340, { pressureBar: 6 }),
        comp('v1', 'valve_52_double', '1V1', 360, 220, { solenoid14: 'Y1', solenoid12: 'Y2' }),
        comp('a1', 'cylinder_double', '1A1', 360, 80, { strokeMm: 100, boreMm: 32, loadN: 20 }),
      ],
      [
        wire('we1', 'electric', 'g1', '+', 's1', '13', '#dc2626'),
        wire('we2', 'electric', 's1', '14', 'y1', 'A1', '#d97706'),
        wire('we3', 'electric', 's1', '14', 'y2', 'A1', '#d97706'),
        wire('we4', 'electric', 'y1', 'A2', 'g1', '-', '#2563eb'),
        wire('we5', 'electric', 'y2', 'A2', 'g1', '-', '#2563eb'),
        wire('wp1', 'pneumatic', 'z1', '1', 'v1', '1'),
        wire('wp2', 'pneumatic', 'v1', '4', 'a1', 'A'),
        wire('wp3', 'pneumatic', 'v1', '2', 'a1', 'B'),
      ],
    ),
  },

  // EP-10: Pressure Switch Coupled Feedback
  {
    id: 'EP-10',
    code: 'EP-10',
    group: 'pneumatic',
    titleId: 'Pressure Switch Memutus Rangkaian Listrik',
    titleEn: 'Pressure Switch Interlocking Electrical Circuit',
    descId: 'Ketika tekanan dari kompresor mencapai ≥ 3.5 bar, pressure switch B1 membuka kontak NC 11-12 untuk mematikan lampu H1.',
    descEn: 'When pneumatic pressure reaches ≥ 3.5 bar, pressure switch B1 opens NC 11-12 to cut lamp H1.',
    project: makeProject(
      'EP-10',
      [
        comp('g1', 'dc_source', 'G1', 80, 60, { voltage: 24 }),
        comp('b1', 'pressure_switch', 'B1', 120, 200, { thresholdBar: 3.5 }),
        comp('h1', 'indicator_lamp', 'H1', 160, 340, { color: 'red', ratedVoltage: 24 }),
        comp('z1', 'compressor', '0Z1', 20, 340, { pressureBar: 6 }),
      ],
      [
        wire('we1', 'electric', 'g1', '+', 'b1', '11', '#dc2626'),
        wire('we2', 'electric', 'b1', '12', 'h1', 'X1', '#d97706'),
        wire('we3', 'electric', 'h1', 'X2', 'g1', '-', '#2563eb'),
        wire('wp1', 'pneumatic', 'z1', '1', 'b1', 'P'),
      ],
    ),
  },
];
