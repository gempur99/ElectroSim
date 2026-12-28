import { ALL_COMPONENTS } from '../library/registry';

export type CutawayControlState = {
  primaryActive: boolean;
  secondaryActive: boolean;
  cutawayOpen: number; // 0 = housing closed, 1 = full cross-section cutaway
  autoDemo: boolean;
};

export interface CutawayPartCallout {
  color: string;
  labelId: string;
  labelEn: string;
}

export interface CutawaySpec {
  type: string;
  primaryLabelId: string;
  primaryLabelEn: string;
  secondaryLabelId?: string;
  secondaryLabelEn?: string;
  summaryId: string;
  summaryEn: string;
  idleStateId: string;
  idleStateEn: string;
  activeStateId: string;
  activeStateEn: string;
  secondaryStateId?: string;
  secondaryStateEn?: string;
  callouts: CutawayPartCallout[];
}

export const CUTAWAY_SPECS: Record<string, CutawaySpec> = {
  dc_source: {
    type: 'dc_source',
    primaryLabelId: 'Aktifkan Output 24V DC',
    primaryLabelEn: 'Enable 24V DC Output',
    summaryId:
      'Irisan PSU DC memperlihatkan transformator penurun tegangan, jembatan penyearah 4 dioda, serta kapasitor perata tegangan menuju terminal +24V dan 0V.',
    summaryEn:
      'The DC PSU cutaway exposes the step-down transformer, 4-diode bridge rectifier, and smoothing filter capacitor feeding +24V and 0V terminals.',
    idleStateId: 'Tidak ada suplai primer; gulungan transformator dan busbar keluaran berada pada 0 V.',
    idleStateEn: 'Primary supply off; transformer windings and output busbars sit at 0 V.',
    activeStateId:
      'Fluks magnet mengalir di inti besi transformator, disearahkan oleh jembatan dioda, dan diratakan kapasitor menjadi tegangan DC stabil.',
    activeStateEn:
      'Magnetic flux couples across the transformer core, rectifies through the diode bridge, and charges the capacitor to regulated DC.',
    callouts: [
      { color: '#b45309', labelId: 'Belitan Transformator', labelEn: 'Transformer Winding' },
      { color: '#334155', labelId: 'Inti Besi Laminasi', labelEn: 'Laminated Iron Core' },
      { color: '#0284c7', labelId: 'Kapasitor Filter DC', labelEn: 'DC Filter Capacitor' },
      { color: '#dc2626', labelId: 'Terminal Output +24V / 0V', labelEn: '+24V / 0V Output Terminals' },
    ],
  },
  ac_1ph_source: {
    type: 'ac_1ph_source',
    primaryLabelId: 'Aktifkan Suplai AC 230V',
    primaryLabelEn: 'Enable 230V AC Supply',
    summaryId:
      'Irisan modul sumber AC 1 fasa menunjukkan rel konduktor fasa L dan netral N beserta isolator pembatas tegangan bolak-balik.',
    summaryEn:
      'The 1-phase AC source cutaway reveals phase L and neutral N copper busbars separated by dielectric barriers.',
    idleStateId: 'Sakelar isolasi sumber terbuka; rel fasa L dan netral N tidak bertegangan.',
    idleStateEn: 'Source isolator open; phase L and neutral N bars are de-energized.',
    activeStateId:
      'Gelombang arus bolak-balik 50 Hz berosilasi pada konduktor fasa L relatif terhadap busbar netral N.',
    activeStateEn:
      '50 Hz alternating potential oscillates along the phase L conductor relative to the neutral N bar.',
    callouts: [
      { color: '#dc2626', labelId: 'Busbar Fasa L', labelEn: 'Phase L Busbar' },
      { color: '#2563eb', labelId: 'Busbar Netral N', labelEn: 'Neutral N Busbar' },
      { color: '#475569', labelId: 'Isolator Polikarbonat', labelEn: 'Dielectric Barrier' },
    ],
  },
  ac_3ph_source: {
    type: 'ac_3ph_source',
    primaryLabelId: 'Aktifkan Suplai 3 Fasa',
    primaryLabelEn: 'Enable 3-Phase Supply',
    summaryId:
      'Irisan panel distribusi 3 fasa menampilkan tiga busbar tembaga L1, L2, L3 dengan pergeseran fasa 120°, netral N, dan rel pentanahan PE.',
    summaryEn:
      'The 3-phase feeder cutaway displays three copper busbars L1, L2, L3 shifted 120° apart, plus neutral N and earth PE.',
    idleStateId: 'Suplai utama mati; ketiga rel fasa L1/L2/L3 tanpa beda potensial.',
    idleStateEn: 'Main feeder off; L1/L2/L3 phase busbars have zero potential.',
    activeStateId:
      'Ketiga busbar L1, L2, L3 berdenyut berurutan tiap 120° listrik untuk menghasilkan medan putar pada beban 3 fasa.',
    activeStateEn:
      'L1, L2, and L3 busbars pulse sequentially 120° out of phase to power balanced 3-phase loads.',
    callouts: [
      { color: '#dc2626', labelId: 'Busbar L1 (Fasa R)', labelEn: 'L1 Busbar' },
      { color: '#d97706', labelId: 'Busbar L2 (Fasa S)', labelEn: 'L2 Busbar' },
      { color: '#0284c7', labelId: 'Busbar L3 (Fasa T)', labelEn: 'L3 Busbar' },
      { color: '#10b981', labelId: 'Rel Ground PE', labelEn: 'Earth PE Bar' },
    ],
  },
  terminal_junction: {
    type: 'terminal_junction',
    primaryLabelId: 'Alirkan Arus Uji',
    primaryLabelEn: 'Inject Test Current',
    summaryId:
      'Irisan terminal blok rel DIN menunjukkan batang penghubung kuningan tunggal dengan dua sekrup penjepit kabel di sisi kiri dan kanan.',
    summaryEn:
      'The DIN-rail terminal block cutaway exposes the solid brass current bar and dual clamping cage screws.',
    idleStateId: 'Tidak ada arus yang melewati jembatan kuningan.',
    idleStateEn: 'No current flowing across the brass bridge bar.',
    activeStateId:
      'Arus listrik mengalir kontinu dari klem 1 melewati batang kuningan menuju klem 2.',
    activeStateEn:
      'Current conducts seamlessly from clamp 1 across the brass bus bridge to clamp 2.',
    callouts: [
      { color: '#d97706', labelId: 'Batang Penghubung Kuningan', labelEn: 'Brass Current Bar' },
      { color: '#64748b', labelId: 'Sekrup Penjepit Klem', labelEn: 'Clamping Cage Screws' },
      { color: '#94a3b8', labelId: 'Rumah Isolasi Rel DIN', labelEn: 'DIN-Rail Insulator' },
    ],
  },
  ground_pe: {
    type: 'ground_pe',
    primaryLabelId: 'Simulasikan Arus Bocor',
    primaryLabelEn: 'Simulate Fault Current',
    summaryId:
      'Irisan elektroda pentanahan menunjukkan klem PE kuning-hijau yang terhubung langsung ke batang tembaga di lapisan tanah konduktif.',
    summaryEn:
      'The earthing cutaway shows the PE clamp bonded to a copper-clad ground rod driven into conductive soil strata.',
    idleStateId: 'Kondisi normal; tidak ada arus gangguan yang dialirkan ke tanah.',
    idleStateEn: 'Normal state; zero fault current dissipating into earth.',
    activeStateId:
      'Arus bocor langsung dibuang melalui batang tembaga ke massa tanah untuk menjaga potensi sentuh aman.',
    activeStateEn:
      'Leakage current safely drains down the copper rod into the surrounding soil mass.',
    callouts: [
      { color: '#10b981', labelId: 'Klem Pentanahan PE', labelEn: 'PE Bonding Clamp' },
      { color: '#b45309', labelId: 'Elektroda Batang Tembaga', labelEn: 'Copper Ground Rod' },
      { color: '#78350f', labelId: 'Lapisan Tanah Konduktif', labelEn: 'Conductive Earth Strata' },
    ],
  },
  mcb_1p: {
    type: 'mcb_1p',
    primaryLabelId: 'Tutup / Buka Tuas MCB',
    primaryLabelEn: 'Toggle MCB ON / OFF',
    secondaryLabelId: 'Uji Trip Hubung Singkat',
    secondaryLabelEn: 'Test Short-Circuit Trip',
    summaryId:
      'Irisan MCB 1 kutub memperlihatkan tuas pengungkit, koil trip magnetik (korsleting), pelat bimetal (beban lebih), kontak bergerak, dan ruang pemadam busur api (arc chute).',
    summaryEn:
      'The 1-pole MCB cutaway reveals the toggle latch, magnetic trip solenoid, thermal bimetallic strip, moving contact arm, and splitter-plate arc chute.',
    idleStateId: 'Tuas pada posisi OFF; kontak utama terbuka memutus jalur konduktor.',
    idleStateEn: 'Handle OFF; moving contact stays open, isolating the downstream circuit.',
    activeStateId:
      'Tuas ON mengunci mekanisme pengungkit dan merapatkan kontak perak; arus melewati koil magnetik serta bimetal.',
    activeStateEn:
      'Handle ON latches the contact arm closed; load current flows through the trip coil and bimetal strip.',
    secondaryStateId:
      'Arus korsleting mendorong plunger koil magnetik seketika melepas pengait, membuka kontak dan memecah busur api di pelat arc chute.',
    secondaryStateEn:
      'Fault current drives the magnetic trip plunger to unlatch the mechanism instantly while splitter plates quench the arc.',
    callouts: [
      { color: '#0284c7', labelId: 'Tuas & Pengait Mekanis', labelEn: 'Toggle & Trip Latch' },
      { color: '#b45309', labelId: 'Koil Trip Magnetik', labelEn: 'Magnetic Trip Coil' },
      { color: '#e11d48', labelId: 'Pelat Bimetal Termal', labelEn: 'Thermal Bimetal Strip' },
      { color: '#64748b', labelId: 'Kisi Pemadam Busur (Arc Chute)', labelEn: 'Arc Chute Plates' },
    ],
  },
  mcb_3p: {
    type: 'mcb_3p',
    primaryLabelId: 'Tutup / Buka MCB 3 Fasa',
    primaryLabelEn: 'Toggle 3-Pole MCB',
    secondaryLabelId: 'Uji Trip Hubung Singkat',
    secondaryLabelEn: 'Test 3-Phase Trip',
    summaryId:
      'Irisan MCB 3 kutub menampilkan poros pengait bersama (common trip bar) yang menghubungkan tiga bilik kontak L1, L2, L3 secara serempak.',
    summaryEn:
      'The 3-pole MCB cutaway shows a common trip bar ganging three independent L1, L2, L3 contact chambers and arc chutes.',
    idleStateId: 'Ketiga kutub L1, L2, L3 terbuka serempak.',
    idleStateEn: 'All three poles L1, L2, L3 stay open simultaneously.',
    activeStateId:
      'Poros mekanis mengunci ketiga kontak fasa tertutup secara sinkron untuk suplai motor 3 fasa.',
    activeStateEn:
      'Common linkage closes all three phase contacts in unison for 3-phase power feed.',
    secondaryStateId:
      'Gangguan pada satu fasa memicu batang trip bersama sehingga ketiga fasa langsung terputus bersamaan.',
    secondaryStateEn:
      'A fault in any pole drives the common trip bar, isolating all three phases simultaneously.',
    callouts: [
      { color: '#0284c7', labelId: 'Tuas Gabungan 3 Kutub', labelEn: 'Ganged 3-Pole Handle' },
      { color: '#b45309', labelId: '3× Koil & Bimetal Fasa', labelEn: '3× Phase Trip Coils' },
      { color: '#64748b', labelId: 'Ruang Arc Chute', labelEn: 'Arc Chute Chambers' },
    ],
  },
  tor_relay: {
    type: 'tor_relay',
    primaryLabelId: 'Alirkan Arus Motor Normal',
    primaryLabelEn: 'Run Normal Motor Current',
    secondaryLabelId: 'Simulasikan Beban Lebih (Trip)',
    secondaryLabelEn: 'Simulate Overload Trip',
    summaryId:
      'Irisan Thermal Overload Relay menampilkan 3 lilitan pemanas di sekitar strip bimetal, batang penggeser diferensial, kontak bantu 95-96 (NC) & 97-98 (NO), serta tombol reset.',
    summaryEn:
      'The TOR cutaway exposes 3 heater windings around bimetallic strips, the differential trip bar, 95-96 NC & 97-98 NO auxiliary contacts, and reset plunger.',
    idleStateId: 'Bimetal dingin dan lurus; kontak 95-96 (NC) tertutup dan 97-98 (NO) terbuka.',
    idleStateEn: 'Bimetallic strips cool and straight; 95-96 NC stays closed while 97-98 NO stays open.',
    activeStateId:
      'Arus nominal menghangatkan bimetal sedikit namun belum cukup menggerakkan tuas trip; kontak kontrol tetap normal.',
    activeStateEn:
      'Rated current gently warms the heaters without tripping; auxiliary contacts hold normal state.',
    secondaryStateId:
      'Arus lebih memanaskan bimetal hingga melengkung, mendorong batang penggeser untuk membuka 95-96 (memutus koil kontaktor) dan menutup 97-98.',
    secondaryStateEn:
      'Overcurrent bends the bimetallic strips to push the trip bar, opening 95-96 NC and closing 97-98 NO alarm contact.',
    callouts: [
      { color: '#b45309', labelId: 'Elemen Pemanas 3 Fasa', labelEn: '3-Phase Heater Coils' },
      { color: '#e11d48', labelId: 'Strip Bimetal Melengkung', labelEn: 'Bending Bimetal Strips' },
      { color: '#d97706', labelId: 'Kontak Bantu 95-96 / 97-98', labelEn: '95-96 / 97-98 Aux Contacts' },
    ],
  },
  e_stop: {
    type: 'e_stop',
    primaryLabelId: 'Tekan / Putar Lepas E-Stop',
    primaryLabelEn: 'Press / Twist-Release E-Stop',
    summaryId:
      'Irisan Emergency Stop memperlihatkan kepala jamur merah dengan alur pengunci putar (latch cam), pegas balik, serta blok kontak NC pemutus paksa (positive opening).',
    summaryEn:
      'The E-Stop cutaway shows the red mushroom actuator with twist-release bayonet cam, return spring, and positive-opening NC contact bridge.',
    idleStateId: 'Posisi normal siap kerja; jembatan kontak tembaga menghubungkan terminal 11–12 (NC).',
    idleStateEn: 'Ready position; copper bridge connects NC terminals 11–12.',
    activeStateId:
      'Menekan kepala jamur mendorong batang pengunci dan memaksa kontak 11–12 terbuka serta terkunci hingga diputar kembali.',
    activeStateEn:
      'Pressing the mushroom head latches the cam and positively forces NC contacts 11–12 open until twisted back.',
    callouts: [
      { color: '#dc2626', labelId: 'Kepala Jamur & Cam Pengunci', labelEn: 'Mushroom Head & Latch Cam' },
      { color: '#94a3b8', labelId: 'Pegas Pengembali', labelEn: 'Return Coil Spring' },
      { color: '#d97706', labelId: 'Jembatan Kontak NC 11–12', labelEn: 'NC Contact Bridge 11–12' },
    ],
  },
  push_button_no: {
    type: 'push_button_no',
    primaryLabelId: 'Tekan Tombol Start (NO)',
    primaryLabelEn: 'Press Start Button (NO)',
    summaryId:
      'Irisan Push Button NO menunjukkan plunger hijau, pegas balik baja, dan blok kontak dengan jembatan tembaga yang terpisah dari terminal 13–14 saat idle.',
    summaryEn:
      'The NO push button cutaway shows the green plunger, steel return spring, and moving copper bridge resting clear of 13–14 stationary contacts.',
    idleStateId: 'Pegas menahan plunger di atas; kontak 13–14 terbuka sehingga arus terputus.',
    idleStateEn: 'Spring holds plunger up; contacts 13–14 remain open.',
    activeStateId:
      'Tekanan jari menekan pegas dan menjembatani kontak 13–14 sehingga arus kontrol mengalir.',
    activeStateEn:
      'Pressing compresses the return spring and bridges stationary contacts 13–14.',
    callouts: [
      { color: '#16a34a', labelId: 'Plunger Aktuator', labelEn: 'Actuator Plunger' },
      { color: '#94a3b8', labelId: 'Pegas Pengembali', labelEn: 'Return Spring' },
      { color: '#d97706', labelId: 'Jembatan Kontak NO 13–14', labelEn: 'NO Bridge 13–14' },
    ],
  },
  push_button_nc: {
    type: 'push_button_nc',
    primaryLabelId: 'Tekan Tombol Stop (NC)',
    primaryLabelEn: 'Press Stop Button (NC)',
    summaryId:
      'Irisan Push Button NC menampilkan jembatan kontak yang secara alami menempel pada terminal 11–12 akibat dorongan pegas.',
    summaryEn:
      'The NC push button cutaway displays a spring-loaded contact bridge resting closed against stationary terminals 11–12.',
    idleStateId: 'Kontak 11–12 tertutup normal oleh tekanan pegas, mengalirkan sinyal kontrol.',
    idleStateEn: 'Contacts 11–12 sit normally closed under spring force.',
    activeStateId:
      'Saat tombol ditekan, batang dorong memisahkan jembatan tembaga dari terminal 11–12 untuk memutus rangkaian.',
    activeStateEn:
      'Pressing drives the plunger downward, lifting the copper bridge off 11–12 to break the circuit.',
    callouts: [
      { color: '#dc2626', labelId: 'Plunger Tombol Stop', labelEn: 'Stop Plunger' },
      { color: '#94a3b8', labelId: 'Pegas Penekan Kontak', labelEn: 'Contact Spring' },
      { color: '#d97706', labelId: 'Jembatan Kontak NC 11–12', labelEn: 'NC Bridge 11–12' },
    ],
  },
  push_button_no_nc: {
    type: 'push_button_no_nc',
    primaryLabelId: 'Tekan Push Button (NO + NC)',
    primaryLabelEn: 'Press Push Button (NO + NC)',
    summaryId:
      'Irisan Push Button 1NO + 1NC menampilkan satu poros plunger dengan dua jembatan kontak bertingkat: kontak NC (21–22) di atas yang tertutup normal dan kontak NO (13–14) di bawah yang terbuka normal.',
    summaryEn:
      'The 1NO + 1NC push button cutaway shows a single plunger shaft carrying two stacked copper contact bridges: upper NC contacts (21–22) closed at rest and lower NO contacts (13–14) open at rest.',
    idleStateId:
      'Tombol bebas: jembatan atas menutup kontak NC 21–22 (arus hijau mengalir), sedangkan kontak NO 13–14 di bawah terbuka.',
    idleStateEn:
      'Released: upper bridge holds NC 21–22 closed (green current conducts) while lower NO 13–14 stays open.',
    activeStateId:
      'Menekan tombol menurunkan poros: kontak NC 21–22 langsung terputus dan kontak NO 13–14 menutup secara bersamaan (kuning).',
    activeStateEn:
      'Pressing drives the shaft down: NC 21–22 breaks open first and NO 13–14 closes (amber current) simultaneously.',
    callouts: [
      { color: '#34d399', labelId: 'Jembatan Kontak NC Atas (21–22)', labelEn: 'Upper NC Bridge (21–22)' },
      { color: '#fbbf24', labelId: 'Jembatan Kontak NO Bawah (13–14)', labelEn: 'Lower NO Bridge (13–14)' },
      { color: '#94a3b8', labelId: 'Poros Plunger & Pegas Pengembali', labelEn: 'Plunger Shaft & Return Spring' },
    ],
  },
  toggle_switch: {
    type: 'toggle_switch',
    primaryLabelId: 'Balikkan Tuas Sakelar',
    primaryLabelEn: 'Flip Toggle Lever',
    summaryId:
      'Irisan sakelar toggle memperlihatkan mekanisme pegas over-center yang membuat bilah kontak berpindah cepat (snap-action) tanpa ragu.',
    summaryEn:
      'The toggle switch cutaway reveals the over-center snap spring mechanism driving a pivoting copper contact blade.',
    idleStateId: 'Tuas miring ke posisi OFF; bilah kontak terpisah dari terminal beban.',
    idleStateEn: 'Lever tilted OFF; contact blade rests open.',
    activeStateId:
      'Membalik tuas melewati titik tengah menekan pegas snap dan mengunci bilah kontak menutup terminal 1–2.',
    activeStateEn:
      'Flipping past center snaps the over-center spring to lock the contact blade closed across 1–2.',
    callouts: [
      { color: '#cbd5e1', labelId: 'Tuas & Poros Ayun', labelEn: 'Toggle Lever Pivot' },
      { color: '#94a3b8', labelId: 'Pegas Over-Center', labelEn: 'Over-Center Snap Spring' },
      { color: '#d97706', labelId: 'Bilah Kontak Bergerak', labelEn: 'Moving Contact Blade' },
    ],
  },
  limit_switch_no: {
    type: 'limit_switch_no',
    primaryLabelId: 'Gerakkan Aktuator ke Cam',
    primaryLabelEn: 'Trigger Roller Lever',
    summaryId:
      'Irisan Limit Switch NO menunjukkan tuas rol baja, poros cam berputar, plunger mikro-sakelar, dan kontak snap-action NO (13–14).',
    summaryEn:
      'The NO limit switch cutaway displays the steel roller arm, rotating cam shaft, micro-plunger, and NO snap-action contacts (13–14).',
    idleStateId: 'Tuas rol bebas; cam tidak menekan plunger sehingga kontak 13–14 terbuka.',
    idleStateEn: 'Roller lever free; cam sits clear and NO contacts 13–14 remain open.',
    activeStateId:
      'Aktuator mendorong rol berputar, cam menekan plunger ke bawah hingga kontak 13–14 menutup cepat.',
    activeStateEn:
      'Actuator deflects the roller, rotating the cam to depress the plunger and snap contacts 13–14 closed.',
    callouts: [
      { color: '#64748b', labelId: 'Tuas Rol & Poros Cam', labelEn: 'Roller Lever & Cam' },
      { color: '#e2e8f0', labelId: 'Plunger Sakelar Mikro', labelEn: 'Microswitch Plunger' },
      { color: '#d97706', labelId: 'Kontak Snap-Action NO', labelEn: 'NO Snap Contact' },
    ],
  },
  limit_switch_nc: {
    type: 'limit_switch_nc',
    primaryLabelId: 'Gerakkan Aktuator ke Cam',
    primaryLabelEn: 'Trigger Roller Lever',
    summaryId:
      'Irisan Limit Switch NC memperlihatkan mekanisme tuas rol dan cam yang membuka kontak NC (11–12) saat batas langkah mekanik tercapai.',
    summaryEn:
      'The NC limit switch cutaway shows the roller lever and cam mechanism opening NC contacts 11–12 at end of travel.',
    idleStateId: 'Tuas bebas; pegas internal menjaga kontak 11–12 tertutup normal.',
    idleStateEn: 'Roller free; internal leaf spring holds NC contacts 11–12 closed.',
    activeStateId:
      'Saat rol terdorong silinder atau meja mesin, cam menekan plunger dan memutus kontak 11–12.',
    activeStateEn:
      'When pushed by a moving machine stop, the cam lifts the NC contact blade open.',
    callouts: [
      { color: '#64748b', labelId: 'Tuas Rol & Cam', labelEn: 'Roller Arm & Cam' },
      { color: '#d97706', labelId: 'Kontak Snap-Action NC 11–12', labelEn: 'NC Snap Contact 11–12' },
    ],
  },
  reed_sensor: {
    type: 'reed_sensor',
    primaryLabelId: 'Dekatkan Magnet Piston',
    primaryLabelEn: 'Move Piston Magnet Close',
    summaryId:
      'Irisan sensor reed menunjukkan kapsul kaca berisi dua bilah feromagnetik tipis tumpang-tindih yang merespons magnet cincin pada piston silinder.',
    summaryEn:
      'The reed switch cutaway shows a glass capsule housing two overlapping ferromagnetic reeds that respond to a cylinder piston magnet.',
    idleStateId: 'Magnet jauh; elastisitas kedua bilah menjaga celah udara tetap terbuka.',
    idleStateEn: 'Magnet away; blade elasticity holds a clean gap between the two reeds.',
    activeStateId:
      'Medan magnet piston memagnetisasi kedua bilah dengan kutub berlawanan sehingga saling tarik-menarik dan menutup kontak.',
    activeStateEn:
      'Piston magnet flux induces opposite poles on the overlapping reeds, snapping them together.',
    callouts: [
      { color: '#38bdf8', labelId: 'Kapsul Kaca Hermetik', labelEn: 'Hermetic Glass Capsule' },
      { color: '#d97706', labelId: '2× Bilah Feromagnetik', labelEn: 'Ferromagnetic Reeds' },
      { color: '#dc2626', labelId: 'Magnet Cincin Piston', labelEn: 'Piston Ring Magnet' },
    ],
  },
  proximity_pnp: {
    type: 'proximity_pnp',
    primaryLabelId: 'Dekatkan Target Logam',
    primaryLabelEn: 'Approach Metal Target',
    summaryId:
      'Irisan sensor proximity induktif PNP memperlihatkan inti ferit, koil osilator frekuensi tinggi, rangkaian detektor solid-state, dan LED indikator.',
    summaryEn:
      'The PNP inductive proximity cutaway exposes the ferrite cup core, high-frequency oscillator coil, solid-state PNP driver, and status LED.',
    idleStateId: 'Koil menghasilkan medan elektromagnetik bebas di depan muka sensor; output PNP OFF.',
    idleStateEn: 'Oscillator emits an undisturbed field in front of the sensing face; PNP output stays OFF.',
    activeStateId:
      'Target logam meredam osilasi melalui arus pusar (eddy current), memicu transistor PNP mengalirkan +24V ke pin output.',
    activeStateEn:
      'Metal target induces eddy currents that damp oscillation, switching the PNP output transistor ON.',
    callouts: [
      { color: '#334155', labelId: 'Inti Ferit Terbuka', labelEn: 'Open Ferrite Core' },
      { color: '#b45309', labelId: 'Koil Osilator Frekuensi Tinggi', labelEn: 'HF Oscillator Coil' },
      { color: '#0284c7', labelId: 'Zona Medan Induktif', labelEn: 'Inductive Field Zone' },
    ],
  },
  pressure_switch: {
    type: 'pressure_switch',
    primaryLabelId: 'Beri Tekanan > Ambang',
    primaryLabelEn: 'Apply Pressure > Setpoint',
    summaryId:
      'Irisan pressure switch pneumatik-elektrik memperlihatkan membran diafragma karet, pegas kalibrasi berulir, dan mikro-sakelar kontak bantu.',
    summaryEn:
      'The pressure switch cutaway shows the elastomeric diaphragm, calibrated adjustment spring, and snap microswitch assembly.',
    idleStateId: 'Tekanan di bawah setelan pegas; diafragma rata dan kontak microswitch berada di posisi istirahat.',
    idleStateEn: 'Pressure below spring setpoint; diaphragm sits flat and microswitch stays at rest.',
    activeStateId:
      'Udara bertekanan menggembungkan diafragma melawan pegas kalibrasi hingga mendorong pin microswitch berpindah.',
    activeStateEn:
      'Compressed air flexes the diaphragm against the setpoint spring, actuating the microswitch plunger.',
    callouts: [
      { color: '#0284c7', labelId: 'Ruang & Diafragma Pneumatik', labelEn: 'Pneumatic Diaphragm' },
      { color: '#94a3b8', labelId: 'Pegas Kalibrasi Ambang', labelEn: 'Calibration Spring' },
      { color: '#d97706', labelId: 'Mikro-Sakelar Kontak', labelEn: 'Microswitch Contacts' },
    ],
  },
  contact_no: {
    type: 'contact_no',
    primaryLabelId: 'Aktifkan Koil Penggerak',
    primaryLabelEn: 'Energize Driver Coil',
    summaryId:
      'Irisan blok kontak bantu NO menampilkan pembawa berisolasi (carrier) yang digerakkan koil relay/kontaktor untuk menutup terminal 13–14.',
    summaryEn:
      'The NO auxiliary contact cutaway shows the insulated carrier driven by the parent coil to bridge terminals 13–14.',
    idleStateId: 'Pembawa kontak berada di posisi balik; celah antara bilah gerak dan terminal 13–14 terbuka.',
    idleStateEn: 'Carrier at rest; air gap separates moving bridge from 13–14 terminals.',
    activeStateId:
      'Saat koil induk aktif, tuas pembawa tertarik ke bawah dan menempelkan jembatan tembaga menutup 13–14.',
    activeStateEn:
      'When the parent coil energizes, the carrier pulls the moving bridge flush across 13–14.',
    callouts: [
      { color: '#d97706', labelId: 'Kontak Tetap 13 & 14', labelEn: 'Stationary Contacts 13 & 14' },
      { color: '#b45309', labelId: 'Jembatan Kontak Bergerak', labelEn: 'Moving Contact Bridge' },
      { color: '#475569', labelId: 'Tuas Pembawa Mekanis', labelEn: 'Insulated Carrier Link' },
    ],
  },
  contact_nc: {
    type: 'contact_nc',
    primaryLabelId: 'Aktifkan Koil Penggerak',
    primaryLabelEn: 'Energize Driver Coil',
    summaryId:
      'Irisan blok kontak bantu NC menampilkan jembatan kontak yang ditekan pegas menutup terminal 11–12 pada kondisi koil padam, dan ditarik turun membuka celah saat koil aktif.',
    summaryEn:
      'The NC auxiliary contact cutaway shows the spring-loaded bridge pressed closed against upper terminals 11–12 at rest, then pulled downward to open the gap when energized.',
    idleStateId: 'Koil induk mati; pegas mendorong jembatan menempel rapat ke 11–12 sehingga arus (hijau) mengalir terus.',
    idleStateEn: 'Parent coil off; bottom spring presses the bridge flush against 11–12 so current (green) conducts.',
    activeStateId:
      'Koil induk menarik pembawa kontak ke bawah, memisahkan jembatan tembaga dari terminal 11–12 dan memutus aliran arus.',
    activeStateEn:
      'Parent coil pulls the carrier downward, breaking the bridge away from 11–12 to interrupt current flow.',
    callouts: [
      { color: '#34d399', labelId: 'Aliran Arus Kontak NC (11–12)', labelEn: 'NC Contact Current Path (11–12)' },
      { color: '#c2591a', labelId: 'Jembatan Kontak NC Bergerak', labelEn: 'Moving NC Contact Bridge' },
      { color: '#94a3b8', labelId: 'Pegas Penekan Ke Atas', labelEn: 'Upward Contact Spring' },
    ],
  },
  contact_3p: {
    type: 'contact_3p',
    primaryLabelId: 'Aktifkan Koil Penggerak',
    primaryLabelEn: 'Energize Driver Coil',
    summaryId:
      'Irisan kontak utama 3 kutub (1–2, 3–4, 5–6) memperlihatkan tiga ruang pemadam busur api terisolasi dengan batang pembawa bersama untuk mengalirkan daya 3 fasa ke motor.',
    summaryEn:
      'The 3-pole main power contact cutaway (1–2, 3–4, 5–6) shows three isolated arc-chute chambers with a shared insulated carrier bridging 3-phase power to the motor.',
    idleStateId: 'Koil kontaktor padam; pegas menahan ketiga jembatan kontak daya terbuka.',
    idleStateEn: 'Contactor coil de-energized; return spring holds all three main power bridges open.',
    activeStateId:
      'Saat koil kontaktor bertegangan, pembawa menarik ketiga jembatan tembaga menutup L1–T1, L2–T2, dan L3–T3 serempak.',
    activeStateEn:
      'When the contactor coil energizes, the carrier pulls all three copper bridges closed across L1–T1, L2–T2, and L3–T3 simultaneously.',
    callouts: [
      { color: '#d97706', labelId: '3 Kutub Daya (1–2, 3–4, 5–6)', labelEn: '3 Power Poles (1–2, 3–4, 5–6)' },
      { color: '#b45309', labelId: 'Jembatan Tembaga Bergerak', labelEn: 'Moving Copper Bridges' },
      { color: '#475569', labelId: 'Pembawa Berisolasi Bersama', labelEn: 'Shared Insulated Carrier' },
    ],
  },
  relay_coil: {
    type: 'relay_coil',
    primaryLabelId: 'Aliri Koil A1–A2',
    primaryLabelEn: 'Energize Coil A1–A2',
    summaryId:
      'Irisan koil relay A1–A2 memperlihatkan kumparan tembaga, inti besi, jangkar penggerak, serta contoh pasangan kontak NC (kiri) dan kontak NO (kanan) yang digerakkan bersamaan.',
    summaryEn:
      'The relay coil cutaway shows the copper winding, iron core, armature, plus coupled NC (left) and NO (right) contacts actuated simultaneously.',
    idleStateId: 'Kumparan mati: kontak NC (kiri, hijau) tertutup dan mengalir, sedangkan kontak NO (kanan) terbuka.',
    idleStateEn: 'Coil unpowered: NC contact (left, green) stays closed and conducting while NO (right) remains open.',
    activeStateId:
      'Arus A1–A2 menarik jangkar ke bawah: kontak NC (kiri) langsung TERBUKA dan kontak NO (kanan, kuning) MENUTUP.',
    activeStateEn:
      'A1–A2 current pulls the armature down: NC contact (left) OPENS and NO contact (right, amber) CLOSES.',
    callouts: [
      { color: '#b45309', labelId: 'Kumparan Tembaga A1–A2', labelEn: 'A1–A2 Copper Winding' },
      { color: '#34d399', labelId: 'Kontak NC Kiri (21–22)', labelEn: 'Left NC Contact (21–22)' },
      { color: '#fbbf24', labelId: 'Kontak NO Kanan (13–14)', labelEn: 'Right NO Contact (13–14)' },
      { color: '#94a3b8', labelId: 'Inti Besi & Pegas Balik', labelEn: 'Iron Core & Return Spring' },
    ],
  },
  contactor_coil: {
    type: 'contactor_coil',
    primaryLabelId: 'Aliri Koil Kontaktor A1–A2',
    primaryLabelEn: 'Energize Contactor Coil',
    summaryId:
      'Irisan koil kontaktor menampilkan inti laminasi E-I dan kumparan A1–A2 yang menarik crossbar pembawa kontak NC (kiri) dan NO (kanan).',
    summaryEn:
      'The contactor coil cutaway shows the E-I iron core and A1–A2 coil driving a crossbar with paired NC (left) and NO (right) contacts.',
    idleStateId: 'Pegas mengangkat crossbar ke atas: jalur NC (hijau) tersambung, sedangkan jalur NO terbuka.',
    idleStateEn: 'Springs lift the crossbar: NC path (green) conducts while NO path remains open.',
    activeStateId:
      'Medan magnet menarik inti menutup celah udara sehingga kontak NC terputus dan kontak NO tersambung kuat.',
    activeStateEn:
      'Magnetic flux pulls the armature closed, breaking the NC contact and clamping the NO contact shut.',
    callouts: [
      { color: '#b45309', labelId: 'Kumparan Koil Kontaktor', labelEn: 'Contactor Magnet Coil' },
      { color: '#34d399', labelId: 'Kontak NC (21–22)', labelEn: 'NC Contact (21–22)' },
      { color: '#fbbf24', labelId: 'Kontak NO (13–14)', labelEn: 'NO Contact (13–14)' },
      { color: '#334155', labelId: 'Inti Laminasi E-I', labelEn: 'Laminated E-I Core' },
    ],
  },
  relay_dpdt: {
    type: 'relay_dpdt',
    primaryLabelId: 'Aliri Koil Relay 24V DC',
    primaryLabelEn: 'Energize 24V DC Relay Coil',
    summaryId:
      'Bedah 3D realistis relay DC DPDT (2C): geser tuas Irisan / Exploded untuk memisahkan Penutup Transparan berlabel skema 24VDC, Armature & Pegas Kontak, Pegas Pengembali, Kontak NC (atas) & NO (bawah) 2 kutub, Koil tembaga & Inti Magnet bentuk-U, hingga Base Soket rel DIN dengan terminal sekrup.',
    summaryEn:
      'Realistic 3D exploded view of a 24V DC DPDT relay: slide the Section control to separate the clear polycarbonate cover with 24VDC schematic, brushed-steel armature & leaf springs, helical return spring, 2-pole upper NC & lower NO contacts, wound copper coil & U-yoke core, and DIN-rail screw socket base.',
    idleStateId:
      'Koil mati: pegas pengembali menahan armature miring ke atas sehingga kedua bilah kontak menekan terminal NC atas (hijau, 11–12 & 21–22), sementara NO bawah terbuka.',
    idleStateEn:
      'Coil off: return spring holds the armature tilted up so both leaf blades press flush against upper NC pads (green, 11–12 & 21–22) while lower NO pads stay open.',
    activeStateId:
      'Koil 24V DC menarik armature menempel ke inti magnet: kedua bilah kontak terangkat dari NC atas lalu menutup rapat ke NO bawah (kuning, 11–14 & 21–24).',
    activeStateEn:
      '24V DC coil pulls the armature flush onto the magnetic pole: both blades lift off upper NC pads and snap closed onto lower NO pads (amber, 11–14 & 21–24).',
    callouts: [
      { color: '#cbd5e1', labelId: 'Penutup Transparan & Skema 24VDC', labelEn: 'Transparent Cover & 24VDC Diagram' },
      { color: '#94a3b8', labelId: 'Armature & Pegas Kontak (COM)', labelEn: 'Armature & Moving Leaf Springs' },
      { color: '#e2e8f0', labelId: 'Pegas Pengembali & Pin Pemandu', labelEn: 'Return Spring & Guide Pin' },
      { color: '#34d399', labelId: 'Kontak NC Atas (12, 22) & NO Bawah (14, 24)', labelEn: 'Upper NC (12, 22) & Lower NO (14, 24)' },
      { color: '#c85b18', labelId: 'Koil Tembaga 24V DC & Inti Magnet U', labelEn: '24V DC Copper Coil & U-Yoke Core' },
      { color: '#d4a448', labelId: 'Base / Soket DIN-Rail & Terminal Sekrup', labelEn: 'DIN-Rail Socket Base & Screw Terminals' },
    ],
  },
  contactor_3p: {
    type: 'contactor_3p',
    primaryLabelId: 'Aliri Koil 220V AC (A1–A2)',
    primaryLabelEn: 'Energize 220V AC Coil (A1–A2)',
    summaryId:
      'Bedah 3D realistis kontaktor magnetik 3 fasa tipe MC-9b: geser tuas Irisan / Exploded untuk memisahkan Cover Depan, Terminal Cover & Klem Baut atas/bawah, Modul Kontak Utama (3 Pole) + Aktuator Oranye + Bantu NO/NC, Koil Tembaga & Inti E-I, hingga Body Belakang berlabel spesifikasi.',
    summaryEn:
      'Realistic 3D exploded view of an MC-9b 3-phase magnetic contactor: slide the Section control to separate the front faceplate, top/bottom terminal shrouds & saddle clamps, 3-pole main contacts + orange H-actuator + aux NO/NC, wound copper coil & laminated E-core, and DIN-rail rear body.',
    idleStateId:
      'Pegas menahan pembawa kontak & indikator oranye di depan: 3 kutub daya NO (L1–T1, L2–T2, L3–T3) dan bantu NO (43–44) terbuka, sedangkan bantu NC (31–32, hijau) tertutup normal.',
    idleStateEn:
      'Return springs push the carrier and orange H-flag forward: 3 main NO poles and aux NO (43–44) remain open while aux NC (31–32, green) stays closed.',
    activeStateId:
      'Koil 220V AC menarik inti E-I dan indikator oranye masuk ke dalam: 3 kutub daya utama & bantu NO (43–44, kuning) menutup rapat, sementara bantu NC (31–32) langsung terbuka.',
    activeStateEn:
      '220V AC coil pulls the armature and orange H-flag inward: 3 main poles and aux NO (43–44, amber) snap closed while aux NC (31–32) opens.',
    callouts: [
      { color: '#e2e8f0', labelId: 'Cover Depan & Terminal Cover (4 Lubang)', labelEn: 'Front Panel & Terminal Covers' },
      { color: '#f97316', labelId: 'Sistem Aktuator / Indikator Oranye', labelEn: 'Orange H-Shape Actuator' },
      { color: '#c97b36', labelId: 'Kontak Utama 3 Pole (L1–T1, L2–T2, L3–T3)', labelEn: '3-Pole Main Contacts' },
      { color: '#34d399', labelId: 'Kontak Bantu NC (31–32) & NO (43–44)', labelEn: 'Aux NC (31–32) & NO (43–44)' },
      { color: '#c85b18', labelId: 'Koil Tembaga 220V AC & Inti E-I Laminasi', labelEn: '220V AC Coil & Laminated E-Core' },
      { color: '#3b424c', labelId: 'Body Belakang, Klip DIN & Nameplate MC-9b', labelEn: 'Rear Housing, DIN Clip & Nameplate' },
    ],
  },
  timer_ton: {
    type: 'timer_ton',
    primaryLabelId: 'Beri Tegangan Timer (TON)',
    primaryLabelEn: 'Energize TON Timer',
    summaryId:
      'Irisan Timer ON-Delay (TON) menampilkan modul pewaktu elektronik, jarum tunda, serta relay keluaran berisi kontak NC (15–16, kiri) dan NO (15–18, kanan).',
    summaryEn:
      'The TON timer cutaway exposes the timing PCB, delay needle, and output relay driving paired NC (15–16, left) and NO (15–18, right) contacts.',
    idleStateId: 'Selama mati atau saat waktu tunda belum tercapai, kontak NC 15–16 (hijau) tetap tertutup dan NO 15–18 terbuka.',
    idleStateEn: 'While off or counting down, NC contact 15–16 (green) stays closed and NO 15–18 stays open.',
    activeStateId:
      'Setelah tunda T_on tercapai, relay internal menarik armature: kontak NC 15–16 terbuka dan kontak NO 15–18 (kuning) menutup.',
    activeStateEn:
      'Once T_on elapses, internal relay pulls down: NC 15–16 opens and NO 15–18 (amber) closes.',
    callouts: [
      { color: '#34d399', labelId: 'Kontak Keluaran NC (15–16)', labelEn: 'Output NC Contact (15–16)' },
      { color: '#fbbf24', labelId: 'Kontak Keluaran NO (15–18)', labelEn: 'Output NO Contact (15–18)' },
      { color: '#059669', labelId: 'PCB Pewaktu & Jarum Tunda', labelEn: 'Timing PCB & Dial' },
    ],
  },
  timer_tof: {
    type: 'timer_tof',
    primaryLabelId: 'Beri Sinyal / Putus Suplai (TOF)',
    primaryLabelEn: 'Energize / Cut Supply (TOF)',
    summaryId:
      'Irisan Timer OFF-Delay (TOF) memperlihatkan rangkaian penahan waktu yang memindahkan kontak dari NC (15–16) ke NO (15–18) dan menahannya sesaat setelah suplai diputus.',
    summaryEn:
      'The TOF timer cutaway highlights the hold-up timing circuit switching NC (15–16) to NO (15–18) and holding it briefly after power loss.',
    idleStateId: 'Suplai mati dan waktu tunda habis: kontak NC 15–16 (hijau) menutup kembali, NO 15–18 terbuka.',
    idleStateEn: 'Supply off and off-delay expired: NC 15–16 (green) re-closes and NO 15–18 opens.',
    activeStateId:
      'Saat aktif hingga masa tunda OFF berakhir, kontak NC 15–16 tetap terbuka dan kontak NO 15–18 (kuning) tetap menutup.',
    activeStateEn:
      'While powered and during off-delay countdown, NC 15–16 stays open and NO 15–18 (amber) remains closed.',
    callouts: [
      { color: '#34d399', labelId: 'Kontak Keluaran NC (15–16)', labelEn: 'Output NC Contact (15–16)' },
      { color: '#fbbf24', labelId: 'Kontak Keluaran NO (15–18)', labelEn: 'Output NO Contact (15–18)' },
      { color: '#0284c7', labelId: 'PCB & Kapasitor Penahan', labelEn: 'PCB & Hold-Up Capacitor' },
    ],
  },
  indicator_lamp: {
    type: 'indicator_lamp',
    primaryLabelId: 'Nyalakan Lampu Indikator',
    primaryLabelEn: 'Illuminate Indicator Lamp',
    summaryId:
      'Irisan pilot lamp panel menunjukkan kubah lensa diffuser, modul LED/filamen pusat, resistor penurun tegangan, dan terminal X1–X2.',
    summaryEn:
      'The pilot lamp cutaway reveals the Fresnel lens dome, central LED emitter assembly, ballast board, and X1–X2 terminals.',
    idleStateId: 'Terminal X1–X2 tanpa tegangan; emitor LED gelap.',
    idleStateEn: 'X1–X2 unpowered; emitter remains dark.',
    activeStateId:
      'Tegangan X1–X2 menyalakan chip LED sehingga cahaya dipancarkan merata menembus kubah diffuser.',
    activeStateEn:
      'Voltage across X1–X2 drives the LED emitter, illuminating the Fresnel dome brightly.',
    callouts: [
      { color: '#16a34a', labelId: 'Kubah Lensa Diffuser', labelEn: 'Diffuser Lens Dome' },
      { color: '#f59e0b', labelId: 'Chip Emitor LED', labelEn: 'LED Emitter Core' },
      { color: '#059669', labelId: 'PCB Driver X1–X2', labelEn: 'Driver Board X1–X2' },
    ],
  },
  buzzer: {
    type: 'buzzer',
    primaryLabelId: 'Bunyikan Buzzer',
    primaryLabelEn: 'Activate Buzzer',
    summaryId:
      'Irisan buzzer elektromagnetik memperlihatkan kumparan osilator, membran diafragma bergetar, dan rongga resonansi suara.',
    summaryEn:
      'The buzzer cutaway displays the driver coil, oscillating metallic diaphragm, and acoustic resonance chamber.',
    idleStateId: 'Diafragma diam rata; tidak ada gelombang bunyi dipancarkan.',
    idleStateEn: 'Diaphragm rests still; no acoustic waves emitted.',
    activeStateId:
      'Kumparan menggetarkan diafragma pada frekuensi audio sehingga merambatkan gelombang suara keluar melalui kisi depan.',
    activeStateEn:
      'Coil excites the diaphragm at audio frequency, radiating acoustic waves through the grille.',
    callouts: [
      { color: '#b45309', labelId: 'Kumparan Penggerak', labelEn: 'Exciter Coil' },
      { color: '#cbd5e1', labelId: 'Diafragma Bergetar', labelEn: 'Vibrating Diaphragm' },
      { color: '#f59e0b', labelId: 'Gelombang Akustik', labelEn: 'Acoustic Waves' },
    ],
  },
  solenoid_coil: {
    type: 'solenoid_coil',
    primaryLabelId: 'Aliri Koil Solenoid',
    primaryLabelEn: 'Energize Solenoid Coil',
    summaryId:
      'Irisan koil solenoid katup menunjukkan selongsong besi luar (yoke), kumparan kawat berisolasi, tabung pemandu non-magnetik, plunger bergerak, dan pegas balik.',
    summaryEn:
      'The valve solenoid cutaway exposes the outer magnetic yoke, encapsulated copper coil, non-magnetic guide tube, sliding plunger, and return spring.',
    idleStateId: 'Pegas mendorong plunger keluar sehingga katup pneumatik belum terdorong.',
    idleStateEn: 'Return spring extends the plunger away from the core pole piece.',
    activeStateId:
      'Medan magnet menarik plunger masuk ke pusat kumparan untuk menekan pin pilot katup.',
    activeStateEn:
      'Magnetic flux pulls the armature plunger inward against the pole piece to shift the pilot valve.',
    callouts: [
      { color: '#b45309', labelId: 'Kumparan Solenoid', labelEn: 'Solenoid Copper Coil' },
      { color: '#64748b', labelId: 'Plunger Armature Bergerak', labelEn: 'Sliding Armature Plunger' },
      { color: '#94a3b8', labelId: 'Pegas Balik Plunger', labelEn: 'Plunger Return Spring' },
    ],
  },
  motor_dc: {
    type: 'motor_dc',
    primaryLabelId: 'Putar Motor DC',
    primaryLabelEn: 'Spin DC Motor',
    secondaryLabelId: 'Balik Polaritas (Putar Balik)',
    secondaryLabelEn: 'Reverse Polarity',
    summaryId:
      'Irisan motor DC menampilkan kutub magnet permanen stator, rotor jangkar berlilitan tembaga, komutator bersegmen, sikat karbon, dan poros keluaran.',
    summaryEn:
      'The DC motor cutaway shows permanent stator magnets, wound slotted armature rotor, segmented copper commutator, carbon brushes, and shaft.',
    idleStateId: 'Tidak ada arus masuk lewat sikat karbon; rotor diam.',
    idleStateEn: 'Zero current through the brushes; rotor remains stationary.',
    activeStateId:
      'Arus DC melewati sikat karbon ke segmen komutator menghasilkan gaya Lorentz yang memutar rotor searah jarum jam.',
    activeStateEn:
      'DC current through carbon brushes and commutator segments induces Lorentz torque spinning the armature clockwise.',
    secondaryStateId:
      'Membalik polaritas + / − membalik arah arus di jangkar sehingga poros berputar ke arah sebaliknya.',
    secondaryStateEn:
      'Reversing DC polarity flips armature current direction, spinning the shaft counter-clockwise.',
    callouts: [
      { color: '#dc2626', labelId: 'Magnet Stator Utara/Selatan', labelEn: 'Stator Magnet Poles' },
      { color: '#b45309', labelId: 'Rotor & Komutator Tembaga', labelEn: 'Armature & Commutator' },
      { color: '#1e293b', labelId: 'Sikat Karbon', labelEn: 'Carbon Brushes' },
    ],
  },
  motor_1ph: {
    type: 'motor_1ph',
    primaryLabelId: 'Putar Motor 1 Fasa',
    primaryLabelEn: 'Run 1-Phase Motor',
    summaryId:
      'Irisan motor induksi 1 fasa memperlihatkan belitan stator utama & bantu, kapasitor start/run di boks atas, rotor sangkar tupai (squirrel cage), dan kipas pendingin.',
    summaryEn:
      'The 1-phase induction motor cutaway reveals main & auxiliary stator windings, top-mounted start/run capacitor, squirrel-cage rotor, and cooling fan.',
    idleStateId: 'Motor berhenti; tidak ada medan magnet berputar pada inti stator.',
    idleStateEn: 'Motor stopped; no rotating magnetic field inside the stator.',
    activeStateId:
      'Kapasitor menggeser fasa belitan bantu ~90° dari belitan utama sehingga tercipta torsi putar yang memutar rotor sangkar tupai.',
    activeStateEn:
      'The phase-shift capacitor creates a ~90° quadrature field in the auxiliary winding to spin the squirrel-cage rotor.',
    callouts: [
      { color: '#b45309', labelId: 'Belitan Stator & Kapasitor', labelEn: 'Stator Winding & Capacitor' },
      { color: '#94a3b8', labelId: 'Rotor Sangkar Tupai', labelEn: 'Squirrel-Cage Rotor' },
      { color: '#475569', labelId: 'Kipas Pendingin Belakang', labelEn: 'Rear Cooling Fan' },
    ],
  },
  motor_3ph: {
    type: 'motor_3ph',
    primaryLabelId: 'Putar Motor 3 Fasa',
    primaryLabelEn: 'Run 3-Phase Motor',
    secondaryLabelId: 'Tukar Fasa L1–L2 (Balik Arah)',
    secondaryLabelEn: 'Swap L1–L2 (Reverse)',
    summaryId:
      'Irisan motor induksi 3 fasa memperlihatkan rangka bersirip aluminium, tiga grup belitan stator U/V/W, rotor sangkar tupai dengan cincin hubung singkat, serta kipas belakang.',
    summaryEn:
      'The 3-phase motor cutaway exposes the finned frame, 3-phase U/V/W stator windings, aluminum squirrel-cage rotor, and rear cooling fan.',
    idleStateId: 'Ketiga fasa mati; rotor dan kipas diam.',
    idleStateEn: 'All 3 phases off; rotor and fan stationary.',
    activeStateId:
      'Arus 3 fasa membentuk medan magnet putar halus yang menginduksi arus rotor sehingga poros berputar stabil.',
    activeStateEn:
      'Balanced 3-phase currents generate a smooth rotating magnetic field driving the squirrel-cage rotor.',
    secondaryStateId:
      'Menukar dua fasa (mis. L1 dan L2) membalik urutan medan putar stator sehingga motor berputar terbalik.',
    secondaryStateEn:
      'Swapping any two phases (L1–L2) reverses stator field rotation and shaft spin direction.',
    callouts: [
      { color: '#b45309', labelId: 'Belitan Stator 3 Fasa U/V/W', labelEn: '3-Phase U/V/W Windings' },
      { color: '#94a3b8', labelId: 'Rotor Sangkar Tupai', labelEn: 'Squirrel-Cage Rotor' },
      { color: '#475569', labelId: 'Sirip & Kipas Pendingin', labelEn: 'Cooling Fins & Fan' },
    ],
  },
  motor_3ph_6t: {
    type: 'motor_3ph_6t',
    primaryLabelId: 'Jalankan Mode Bintang (Y)',
    primaryLabelEn: 'Run Star (Y) Mode',
    secondaryLabelId: 'Pindah ke Mode Delta (Δ)',
    secondaryLabelEn: 'Switch to Delta (Δ)',
    summaryId:
      'Irisan motor 3 fasa 6 terminal menonjolkan papan terminal U1-V1-W1 & W2-U2-V2 di bagian atas serta 3 gulungan stator terpisah untuk konfigurasi Star (Y) atau Delta (Δ).',
    summaryEn:
      'The 6-terminal 3-phase motor cutaway highlights the U1-V1-W1 / W2-U2-V2 terminal block jumper bars alongside the 3 independent stator phase windings.',
    idleStateId: 'Suplai terbuka; rotor diam dan kumparan U/V/W belum berenergi.',
    idleStateEn: 'Supply open; rotor stopped and U/V/W phase coils unpowered.',
    activeStateId:
      'Jumper horizontal menghubungkan W2–U2–V2 menjadi titik Bintang (Y): arus start rendah dengan tegangan 1/√3 per belitan.',
    activeStateEn:
      'Horizontal bridge shorts W2–U2–V2 in Star (Y): reduced starting current with 1/√3 voltage per phase winding.',
    secondaryStateId:
      'Jumper vertikal membentuk rangkaian tertutup Delta (Δ): tiap belitan mendapat tegangan penuh untuk torsi dan kecepatan maksimal.',
    secondaryStateEn:
      'Vertical links connect U1–W2, V1–U2, W1–V2 in Delta (Δ) for full line voltage and rated torque.',
    callouts: [
      { color: '#d97706', labelId: 'Jembatan Terminal 6-Pin (Y / Δ)', labelEn: '6-Terminal Star/Delta Links' },
      { color: '#b45309', labelId: '3× Belitan Stator Terpisah', labelEn: '3× Independent Stator Coils' },
      { color: '#94a3b8', labelId: 'Rotor Sangkar Tupai', labelEn: 'Squirrel-Cage Rotor' },
    ],
  },
  compressor: {
    type: 'compressor',
    primaryLabelId: 'Jalankan Kompresor',
    primaryLabelEn: 'Run Compressor',
    summaryId:
      'Irisan kompresor torak memperlihatkan poros engkol berputar, batang penghubung (connecting rod), piston kompresi, serta katup isap dan buang menuju tangki udara.',
    summaryEn:
      'The reciprocating compressor cutaway displays the rotating crankshaft, connecting rod, compression piston, and intake/discharge reed valves.',
    idleStateId: 'Motor penggerak kompresor mati; piston diam di dalam silinder.',
    idleStateEn: 'Drive motor off; compression piston rests idle.',
    activeStateId:
      'Poros engkol menggerakkan piston naik-turun memampatkan udara atmosfer melalui katup satu arah menuju saluran bertekanan.',
    activeStateEn:
      'Crankshaft drives piston reciprocation, compressing intake air past the discharge valve into the air line.',
    callouts: [
      { color: '#64748b', labelId: 'Poros Engkol & Roda Gila', labelEn: 'Crankshaft & Flywheel' },
      { color: '#cbd5e1', labelId: 'Piston & Batang Penghubung', labelEn: 'Piston & Con-Rod' },
      { color: '#0284c7', labelId: 'Katup Buang Bertekanan', labelEn: 'Discharge Air Port' },
    ],
  },
  frl_unit: {
    type: 'frl_unit',
    primaryLabelId: 'Alirkan Udara ke FRL',
    primaryLabelEn: 'Pressurize FRL Unit',
    summaryId:
      'Irisan unit FRL (Filter-Regulator) menampilkan mangkuk polikarbonat transparan, elemen filter perunggu sinter, pegas penyetel tekanan, diafragma, dan jarum manometer.',
    summaryEn:
      'The FRL cutaway displays the filter bowl, sintered bronze filter element, regulator spring, sensing diaphragm, poppet valve, and gauge needle.',
    idleStateId: 'Tidak ada suplai udara masuk; jarum manometer menunjuk 0 bar.',
    idleStateEn: 'No supply pressure; gauge needle reads 0 bar.',
    activeStateId:
      'Udara berputar melewati elemen filter menyaring air & partikel, lalu ditekan pegas diafragma agar tekanan keluar stabil pada setelan regulator.',
    activeStateEn:
      'Inlet air swirls past the bronze filter element while the spring-diaphragm poppet regulates steady downstream pressure.',
    callouts: [
      { color: '#b45309', labelId: 'Elemen Filter Perunggu', labelEn: 'Sintered Bronze Filter' },
      { color: '#94a3b8', labelId: 'Pegas & Diafragma Regulator', labelEn: 'Regulator Spring & Diaphragm' },
      { color: '#0284c7', labelId: 'Mangkuk Filter & Manometer', labelEn: 'Filter Bowl & Gauge' },
    ],
  },
  manifold_3: {
    type: 'manifold_3',
    primaryLabelId: 'Beri Tekanan ke Manifold',
    primaryLabelEn: 'Pressurize Manifold',
    summaryId:
      'Irisan blok distributor manifold memperlihatkan rongga plenum aluminium bersama yang membagi satu saluran suplai P menjadi beberapa cabang keluar.',
    summaryEn:
      'The manifold cutaway reveals the shared drilled aluminum plenum gallery splitting a single air inlet into parallel branch outlets.',
    idleStateId: 'Rongga plenum kosong tanpa tekanan.',
    idleStateEn: 'Internal plenum chamber unpressurized.',
    activeStateId:
      'Udara masuk memenuhi rongga utama dan terdistribusi merata dengan tekanan sama ke seluruh port cabang.',
    activeStateEn:
      'Compressed air fills the common gallery, feeding equal pressure simultaneously to all outlet ports.',
    callouts: [
      { color: '#64748b', labelId: 'Blok Plenum Aluminium', labelEn: 'Drilled Aluminum Plenum' },
      { color: '#0284c7', labelId: 'Saluran Masuk & Cabang', labelEn: 'Inlet & Branch Galleries' },
    ],
  },
  exhaust_vent: {
    type: 'exhaust_vent',
    primaryLabelId: 'Buang Udara Lewat Silencer',
    primaryLabelEn: 'Exhaust Air Flow',
    summaryId:
      'Irisan peredam buang (silencer) memperlihatkan inti perunggu berpori (sintered bronze) yang memecah kecepatan jet udara buang agar suara bising mereda.',
    summaryEn:
      'The pneumatic silencer cutaway exposes the porous sintered bronze diffuser core that slows and quiets high-velocity exhaust air.',
    idleStateId: 'Tidak ada aliran udara buang.',
    idleStateEn: 'No exhaust flow exiting the diffuser.',
    activeStateId:
      'Udara bertekanan menyebar melewati ribuan pori-pori perunggu sehingga keluar perlahan dan senyap ke atmosfer.',
    activeStateEn:
      'Pressurized exhaust diffuses radially through porous bronze granules, reducing turbulence noise.',
    callouts: [
      { color: '#b45309', labelId: 'Konus Perunggu Berpori', labelEn: 'Sintered Bronze Diffuser' },
      { color: '#38bdf8', labelId: 'Aliran Buang Terdifusi', labelEn: 'Diffused Exhaust Flow' },
    ],
  },
  port_plug: {
    type: 'port_plug',
    primaryLabelId: 'Uji Tekanan Buntu (Plug)',
    primaryLabelEn: 'Test Sealed Pressure',
    summaryId:
      'Irisan penutup port (plug) berulir menunjukkan kepala segi enam baja dan cincin O-ring karet nitril yang menyumbat rapat saluran pneumatik.',
    summaryEn:
      'The threaded port plug cutaway displays the machined hex body and nitrile O-ring sealing against internal line pressure.',
    idleStateId: 'Saluran terpasang sumbat dalam keadaan tanpa tekanan.',
    idleStateEn: 'Port physically capped with zero internal pressure.',
    activeStateId:
      'O-ring menekan dinding lubang dan menahan udara bertekanan agar tidak bocor keluar.',
    activeStateEn:
      'The elastomer O-ring compresses against the seat, holding back pressurized air with zero leakage.',
    callouts: [
      { color: '#64748b', labelId: 'Badan Plug Berulir', labelEn: 'Threaded Steel Plug' },
      { color: '#1e293b', labelId: 'Cincin Seal O-Ring', labelEn: 'Nitrile O-Ring Seal' },
    ],
  },
  pressure_gauge: {
    type: 'pressure_gauge',
    primaryLabelId: 'Beri Tekanan Kerja (6 bar)',
    primaryLabelEn: 'Apply Pressure (6 bar)',
    summaryId:
      'Irisan manometer memperlihatkan tabung Bourdon kuningan berbentuk huruf C, engsel link, roda gigi sektor, pinion, dan jarum penunjuk dial.',
    summaryEn:
      'The pressure gauge cutaway exposes the C-shaped brass Bourdon tube, link arm, toothed sector gear, pinion shaft, and dial pointer.',
    idleStateId: 'Tabung Bourdon melingkar rapat; pegas rambut menjaga jarum pada angka 0 bar.',
    idleStateEn: 'Bourdon tube stays coiled; hairspring holds pointer at 0 bar.',
    activeStateId:
      'Tekanan udara mencoba meluruskan tabung Bourdon sehingga ujungnya menarik link dan memutar sektor gigi -> pinion -> jarum.',
    activeStateEn:
      'Internal air pressure slightly uncoils the C-tube, pulling the link and sector gear to rotate the dial needle.',
    callouts: [
      { color: '#d97706', labelId: 'Tabung Bourdon Kuningan', labelEn: 'Brass Bourdon Tube' },
      { color: '#94a3b8', labelId: 'Roda Gigi Sektor & Pinion', labelEn: 'Sector Gear & Pinion' },
      { color: '#dc2626', labelId: 'Jarum Penunjuk Bar', labelEn: 'Pressure Dial Needle' },
    ],
  },
  valve_32: {
    type: 'valve_32',
    primaryLabelId: 'Aktifkan Kontrol Sisi 14',
    primaryLabelEn: 'Actuate Side 14 Control',
    summaryId:
      'Irisan Katup 3/2 (KKA) memperlihatkan badan 3-port (1 Suplai, 2 Keluaran, 3 Buang) dan spool geser O-ring yang dapat dipasangi berbagai aktuator di sisi kiri maupun kanan.',
    summaryEn:
      'The 3/2 directional valve cutaway exposes the 3-port gallery (1 Supply, 2 Outlet, 3 Exhaust) and O-ring spool driven by configurable left and right control operators.',
    idleStateId: 'Posisi istirahat: port 1 tertutup, port keluaran 2 membuang ke port 3.',
    idleStateEn: 'At rest: supply port 1 is blocked while outlet 2 vents to exhaust 3.',
    activeStateId:
      'Sinyal kontrol sisi 14 menggeser spool sehingga udara bertekanan mengalir dari port 1 ke port 2.',
    activeStateEn:
      'Side-14 actuation shifts the spool so compressed air flows from supply 1 to outlet 2.',
    callouts: [
      { color: '#cbd5e1', labelId: 'Spool Geser & Seal O-Ring', labelEn: 'Sliding Spool & O-Rings' },
      { color: '#0284c7', labelId: 'Rongga Port 1, 2, 3', labelEn: 'Ports 1, 2, 3 Galleries' },
      { color: '#94a3b8', labelId: 'Pegas / Aktuator Samping', labelEn: 'Spring / Side Actuator' },
    ],
  },
  valve_42: {
    type: 'valve_42',
    primaryLabelId: 'Aktifkan Kontrol Sisi 14',
    primaryLabelEn: 'Actuate Side 14 Control',
    summaryId:
      'Irisan Katup 4/2 (KKA) memperlihatkan rumah 4 saluran (1 Suplai, 3 Buang bersama, 2 & 4 Keluaran) serta spool geser dengan konfigurasi kontrol kiri dan kanan yang dapat diubah bebas.',
    summaryEn:
      'The 4/2 directional valve cutaway exposes the 4-port housing (1 Supply, 3 Shared Exhaust, 2 & 4 Outlets) and spool with user-configurable left and right control operators.',
    idleStateId: 'Posisi istirahat: suplai 1 mengarah ke port 2 dan port 4 membuang ke port 3.',
    idleStateEn: 'At rest: supply 1 connects to port 2 while port 4 vents to shared exhaust 3.',
    activeStateId:
      'Aktuasi sisi 14 menggeser spool: suplai 1 berpindah ke port 4 dan port 2 membuang ke port 3.',
    activeStateEn:
      'Side-14 actuation shifts the spool so supply 1 feeds port 4 while port 2 vents to exhaust 3.',
    callouts: [
      { color: '#cbd5e1', labelId: 'Spool 4-Port & Cincin O-Ring', labelEn: '4-Port Spool & O-Rings' },
      { color: '#0284c7', labelId: 'Rongga Port 1, 2, 3, 4', labelEn: 'Ports 1, 2, 3, 4 Galleries' },
      { color: '#94a3b8', labelId: 'Operator Kontrol Kiri & Kanan', labelEn: 'Left & Right Operators' },
    ],
  },
  valve_43: {
    type: 'valve_43',
    primaryLabelId: 'Aktifkan Kontrol Sisi 14',
    primaryLabelEn: 'Actuate Side 14 Control',
    secondaryLabelId: 'Aktifkan Kontrol Sisi 12',
    secondaryLabelEn: 'Actuate Side 12 Control',
    summaryId:
      'Irisan Katup 4/3 Pusat Tertutup menampilkan spool 3-posisi 4-port dengan dua pegas pemusat yang menutup seluruh port 1–4 pada posisi tengah serta mendukung kontrol kiri dan kanan fleksibel.',
    summaryEn:
      'The 4/3 closed-center valve cutaway displays a 3-position 4-port spool with dual centering springs sealing all ports 1–4 at center and configurable left and right operators.',
    idleStateId: 'Posisi tengah tertutup: kedua pegas pemusat mengunci seluruh port 1, 2, 3, dan 4.',
    idleStateEn: 'Center-closed position: dual centering springs seal all ports 1, 2, 3, and 4.',
    activeStateId: 'Aktuator sisi 14 menggeser spool membuka jalur maju (1 -> 4, 2 -> 3).',
    activeStateEn: 'Side-14 actuator shifts spool to open forward routing (1 -> 4, 2 -> 3).',
    secondaryStateId: 'Aktuator sisi 12 menggeser spool membuka jalur mundur (1 -> 2, 4 -> 3).',
    secondaryStateEn: 'Side-12 actuator shifts spool to open reverse routing (1 -> 2, 4 -> 3).',
    callouts: [
      { color: '#94a3b8', labelId: '2× Pegas Pemusat (Centering)', labelEn: 'Dual Centering Springs' },
      { color: '#cbd5e1', labelId: 'Spool 4-Port Pusat Tertutup', labelEn: 'Closed-Center 4-Port Spool' },
      { color: '#0284c7', labelId: 'Rongga Port 1–4', labelEn: 'Ports 1–4 Galleries' },
    ],
  },
  valve_52: {
    type: 'valve_52',
    primaryLabelId: 'Aktifkan Kontrol Sisi 14',
    primaryLabelEn: 'Actuate Side 14 Control',
    summaryId:
      'Irisan Katup 5/2 (KKA) menampilkan spool multi-land 5 saluran (1, 2, 3, 4, 5) yang kompatibel dengan kontrol manual, rol, solenoid, pilot udara, atau pegas.',
    summaryEn:
      'The 5/2 directional valve cutaway reveals a 5-port multi-land spool (1, 2, 3, 4, 5) configurable with manual, roller, solenoid, air pilot, or spring operators.',
    idleStateId: 'Posisi awal: suplai 1 terhubung ke port 2 dan port 4 membuang lewat port 5.',
    idleStateEn: 'Rest position: supply 1 routes to port 2 while port 4 exhausts through 5.',
    activeStateId:
      'Aktuasi sisi 14 menggeser spool ke kanan: suplai 1 pindah ke port 4 dan port 2 membuang ke port 3.',
    activeStateEn:
      'Side-14 actuation shifts the spool right: supply 1 feeds port 4 while port 2 exhausts through 3.',
    callouts: [
      { color: '#cbd5e1', labelId: 'Spool Multi-Land 5-Port', labelEn: '5-Port Multi-Land Spool' },
      { color: '#0284c7', labelId: 'Saluran Kerja 2 & 4', labelEn: 'Working Ports 2 & 4' },
      { color: '#94a3b8', labelId: 'Operator Kontrol Kiri & Kanan', labelEn: 'Left & Right Operators' },
    ],
  },
  valve_53: {
    type: 'valve_53',
    primaryLabelId: 'Aktifkan Kontrol Sisi 14',
    primaryLabelEn: 'Actuate Side 14 Control',
    secondaryLabelId: 'Aktifkan Kontrol Sisi 12',
    secondaryLabelEn: 'Actuate Side 12 Control',
    summaryId:
      'Irisan Katup 5/3 Pusat Tertutup menampilkan spool 3-posisi dengan dua pegas pemusat yang menutup kelima saluran saat netral, dengan kontrol kiri dan kanan yang dapat dipilih pengguna.',
    summaryEn:
      'The 5/3 closed-center valve cutaway displays a 3-position spool with dual centering springs sealing all five ports at center, with user-configurable left and right operators.',
    idleStateId: 'Posisi tengah tertutup: kedua pegas pemusat mengunci seluruh port 1–5.',
    idleStateEn: 'Center-closed position: dual centering springs block all five ports 1–5.',
    activeStateId: 'Aktuator sisi 14 menggeser spool membuka jalur maju (1 -> 4, 2 -> 3).',
    activeStateEn: 'Side-14 actuator shifts spool to open forward path (1 -> 4, 2 -> 3).',
    secondaryStateId: 'Aktuator sisi 12 menggeser spool membuka jalur mundur (1 -> 2, 4 -> 5).',
    secondaryStateEn: 'Side-12 actuator shifts spool to open return path (1 -> 2, 4 -> 5).',
    callouts: [
      { color: '#94a3b8', labelId: '2× Pegas Pemusat (Centering)', labelEn: 'Dual Centering Springs' },
      { color: '#cbd5e1', labelId: 'Spool Pusat Tertutup', labelEn: 'Closed-Center Spool' },
      { color: '#0284c7', labelId: 'Rongga Port 1–5', labelEn: 'Ports 1–5 Galleries' },
    ],
  },
  valve_32_manual: {
    type: 'valve_32_manual',
    primaryLabelId: 'Tekan Tombol Katup 3/2',
    primaryLabelEn: 'Press 3/2 Valve Button',
    summaryId:
      'Irisan Katup 3/2 Manual menunjukkan tombol tekan, spool geser dengan cincin O-ring, pegas pengembali, serta rongga saluran port 1 (Suplai), port 2 (Keluaran), dan port 3 (Buang).',
    summaryEn:
      'The 3/2 manual valve cutaway displays the pushbutton stem, O-ring sealed spool, return spring, and cross-drilled ports 1 (Supply), 2 (Outlet), and 3 (Exhaust).',
    idleStateId: 'Pegas mendorong spool ke kiri: jalur 1 tertutup, port keluaran 2 terhubung ke pembuangan 3.',
    idleStateEn: 'Spring holds spool at rest: port 1 blocked while port 2 vents to exhaust 3.',
    activeStateId:
      'Menekan tombol menggeser spool melawan pegas sehingga jalur 1–2 terbuka mengalirkan udara kerja dan port 3 tertutup.',
    activeStateEn:
      'Pressing shifts the spool against the spring, opening supply 1 to outlet 2 while sealing exhaust 3.',
    callouts: [
      { color: '#cbd5e1', labelId: 'Spool Geser & Cincin O-Ring', labelEn: 'Sliding Spool & O-Rings' },
      { color: '#94a3b8', labelId: 'Pegas Pengembali Kanan', labelEn: 'Return Spring' },
      { color: '#0284c7', labelId: 'Rongga Port 1, 2, 3', labelEn: 'Ports 1, 2, 3 Galleries' },
    ],
  },
  valve_32_solenoid: {
    type: 'valve_32_solenoid',
    primaryLabelId: 'Aktifkan Solenoid 14',
    primaryLabelEn: 'Energize Solenoid 14',
    summaryId:
      'Irisan Katup 3/2 Solenoid menggabungkan kepala solenoid elektromagnet di sisi kiri dengan spool geser utama dan pegas pengembali di sisi kanan.',
    summaryEn:
      'The 3/2 solenoid valve cutaway couples the left electromagnetic pilot coil & plunger directly to the 3-port spool and right return spring.',
    idleStateId: 'Solenoid mati; pegas mendorong spool menahan port 1 dan membuang port 2 ke port 3.',
    idleStateEn: 'Solenoid off; spring centers spool to block port 1 and vent 2 -> 3.',
    activeStateId:
      'Koil solenoid menarik plunger dan mendorong spool ke kanan sehingga udara bertekanan mengalir dari port 1 ke port 2.',
    activeStateEn:
      'Energized coil drives the pilot plunger, shifting the spool right to route supply 1 -> 2.',
    callouts: [
      { color: '#b45309', labelId: 'Koil Solenoid & Plunger', labelEn: 'Solenoid Coil & Plunger' },
      { color: '#cbd5e1', labelId: 'Spool Katup 3-Port', labelEn: '3-Port Valve Spool' },
      { color: '#94a3b8', labelId: 'Pegas Balik', labelEn: 'Return Spring' },
    ],
  },
  valve_52_single: {
    type: 'valve_52_single',
    primaryLabelId: 'Aktifkan Solenoid 14',
    primaryLabelEn: 'Energize Solenoid 14',
    summaryId:
      'Irisan Katup 5/2 Single Solenoid memperlihatkan spool multi-land presisi di dalam rumah port 1, 2, 3, 4, 5 dengan penggerak solenoid 14 di kiri dan pegas balik di kanan.',
    summaryEn:
      'The 5/2 single solenoid cutaway exposes the precision multi-land spool across ports 1, 2, 3, 4, 5 driven by solenoid 14 against a return spring.',
    idleStateId: 'Posisi pegas: suplai 1 terhubung ke port 2 (mendorong silinder masuk), sedangkan port 4 membuang ke port 5.',
    idleStateEn: 'Spring position: supply 1 routes to port 2 while port 4 exhausts through 5.',
    activeStateId:
      'Solenoid 14 menggeser spool ke kanan: suplai 1 berpindah ke port 4 (mendorong silinder keluar), dan port 2 membuang lewat port 3.',
    activeStateEn:
      'Solenoid 14 shifts the spool right: supply 1 routes to port 4 while port 2 exhausts through 3.',
    callouts: [
      { color: '#b45309', labelId: 'Solenoid Pilot 14', labelEn: 'Pilot Solenoid 14' },
      { color: '#cbd5e1', labelId: 'Spool Multi-Land (Port 1–5)', labelEn: '5-Port Multi-Land Spool' },
      { color: '#94a3b8', labelId: 'Pegas Pengembali', labelEn: 'Return Spring' },
    ],
  },
  valve_52_double: {
    type: 'valve_52_double',
    primaryLabelId: 'Pulsa Solenoid 14 (Maju)',
    primaryLabelEn: 'Pulse Solenoid 14',
    secondaryLabelId: 'Pulsa Solenoid 12 (Mundur)',
    secondaryLabelEn: 'Pulse Solenoid 12',
    summaryId:
      'Irisan Katup 5/2 Double Solenoid (katup memori) menunjukkan dua koil solenoid di kedua ujung tanpa pegas balik sehingga spool bertahan di posisi terakhir.',
    summaryEn:
      'The 5/2 double solenoid (bistable memory) cutaway features opposing pilot solenoids at each end with no return spring, holding the last switched state.',
    idleStateId: 'Tanpa pegas balik; spool diam mengunci aliran terakhir (1 -> 2, 4 -> 5).',
    idleStateEn: 'No return spring; spool holds last bistable position (1 -> 2, 4 -> 5).',
    activeStateId:
      'Pulsa solenoid 14 mendorong spool ke kanan (1 -> 4, 2 -> 3) dan tetap terkunci meski sinyal dilepas.',
    activeStateEn:
      'Solenoid 14 shifts spool right (1 -> 4, 2 -> 3) and latches there magnetically/mechanically.',
    secondaryStateId:
      'Pulsa solenoid 12 mendorong spool kembali ke kiri (1 -> 2, 4 -> 5) untuk langkah balik.',
    secondaryStateEn:
      'Solenoid 12 shifts the spool back left (1 -> 2, 4 -> 5) for retract stroke.',
    callouts: [
      { color: '#b45309', labelId: 'Solenoid Ganda 14 & 12', labelEn: 'Opposing Solenoids 14 & 12' },
      { color: '#cbd5e1', labelId: 'Spool Bistabil (Memori)', labelEn: 'Bistable Memory Spool' },
      { color: '#0284c7', labelId: 'Rongga Port 1–5', labelEn: 'Ports 1–5 Chambers' },
    ],
  },
  valve_53_center: {
    type: 'valve_53_center',
    primaryLabelId: 'Aktifkan Solenoid 14',
    primaryLabelEn: 'Energize Solenoid 14',
    secondaryLabelId: 'Aktifkan Solenoid 12',
    secondaryLabelEn: 'Energize Solenoid 12',
    summaryId:
      'Irisan Katup 5/3 Pusat Tertutup menampilkan dua pegas penyeimbang di kedua sisi spool yang selalu mengembalikan spool ke tengah (semua port diblok) saat kedua koil mati.',
    summaryEn:
      'The 5/3 closed-center valve cutaway displays dual centering springs on both ends returning the spool to mid-position (all ports blocked) when de-energized.',
    idleStateId: 'Posisi tengah netral: kedua pegas menahan spool menutup seluruh port 1, 2, 3, 4, 5.',
    idleStateEn: 'Spring-centered mid-position: all ports 1, 2, 3, 4, 5 remain sealed to hold load.',
    activeStateId:
      'Solenoid 14 menggeser spool ke kanan (1 -> 4, 2 -> 3) untuk menggerakkan aktuator maju.',
    activeStateEn:
      'Solenoid 14 pushes spool right (1 -> 4, 2 -> 3) against the opposite centering spring.',
    secondaryStateId:
      'Solenoid 12 menggeser spool ke kiri (1 -> 2, 4 -> 5) untuk menggerakkan aktuator mundur.',
    secondaryStateEn:
      'Solenoid 12 pushes spool left (1 -> 2, 4 -> 5) against the left centering spring.',
    callouts: [
      { color: '#94a3b8', labelId: '2× Pegas Pemusat (Centering)', labelEn: 'Dual Centering Springs' },
      { color: '#b45309', labelId: 'Solenoid 14 & 12', labelEn: 'Solenoids 14 & 12' },
      { color: '#cbd5e1', labelId: 'Spool Pusat Tertutup', labelEn: 'Closed-Center Spool' },
    ],
  },
  flow_control: {
    type: 'flow_control',
    primaryLabelId: 'Aliran Tercekik (Meter-Out)',
    primaryLabelEn: 'Metered Flow Direction',
    secondaryLabelId: 'Aliran Balik Bebas (Bypass Check)',
    secondaryLabelEn: 'Free Return via Check Seal',
    summaryId:
      'Irisan One-Way Flow Control memperlihatkan dua jalur paralel: jarum tirus berulir (throttle needle) untuk membatasi laju aliran dan klep satu arah (check seal) untuk aliran balik bebas.',
    summaryEn:
      'The one-way flow control cutaway reveals parallel paths: an adjustable tapered needle screw for throttling and a lip check seal allowing free reverse flow.',
    idleStateId: 'Tidak ada perbedaan tekanan antara port 1 dan port 2.',
    idleStateEn: 'Zero pressure differential across ports 1 and 2.',
    activeStateId:
      'Arah tercekik menutup katup check sehingga udara terpaksa melewati celah sempit jarum tirus guna memperlambat laju piston.',
    activeStateEn:
      'Metered flow presses the check seal shut, forcing air through the narrow needle gap to slow cylinder speed.',
    secondaryStateId:
      'Pada arah sebaliknya, tekanan udara membuka bibir klep check sehingga aliran lewat leluasa tanpa hambatan.',
    secondaryStateEn:
      'Reverse flow pushes the check lip open, bypassing the throttle needle cleanly.',
    callouts: [
      { color: '#d97706', labelId: 'Jarum Pengatur Tirus', labelEn: 'Tapered Throttle Needle' },
      { color: '#1e293b', labelId: 'Klep Check Satu Arah', labelEn: 'One-Way Check Seal' },
      { color: '#0284c7', labelId: 'Jalur Tercekik & Bypass', labelEn: 'Metered & Bypass Ducts' },
    ],
  },
  check_valve: {
    type: 'check_valve',
    primaryLabelId: 'Beri Aliran Maju (Port 1 → 2)',
    primaryLabelEn: 'Apply Forward Flow (1 → 2)',
    secondaryLabelId: 'Uji Tekanan Balik (Tertahan)',
    secondaryLabelEn: 'Test Reverse Blocking',
    summaryId:
      'Irisan Check Valve memperlihatkan dudukan tirus kuningan, bola/poppet penyumbat, dan pegas tekan ringan yang hanya mengizinkan aliran satu arah.',
    summaryEn:
      'The check valve cutaway exposes the conical brass seat, sealing ball/poppet, and light compression spring permitting unidirectional flow.',
    idleStateId: 'Pegas menekan bola menutup dudukan tirus.',
    idleStateEn: 'Spring seats the ball tightly against the conical orifice.',
    activeStateId:
      'Tekanan dari port 1 mendorong bola mundur melawan pegas sehingga udara mengalir bebas ke port 2.',
    activeStateEn:
      'Forward inlet pressure lifts the ball off the seat against the light spring, letting air pass to port 2.',
    secondaryStateId:
      'Tekanan balik dari port 2 justru menekan bola semakin rapat ke dudukan sehingga aliran balik terblokir total.',
    secondaryStateEn:
      'Reverse pressure forces the ball even tighter into the cone seat, blocking backflow completely.',
    callouts: [
      { color: '#cbd5e1', labelId: 'Bola / Poppet Penutup', labelEn: 'Sealing Ball / Poppet' },
      { color: '#94a3b8', labelId: 'Pegas Dudukan', labelEn: 'Seat Spring' },
      { color: '#d97706', labelId: 'Dudukan Tirus Kuningan', labelEn: 'Conical Brass Seat' },
    ],
  },
  shuttle_or: {
    type: 'shuttle_or',
    primaryLabelId: 'Beri Sinyal Masuk Kiri (1)',
    primaryLabelEn: 'Pressurize Left Input (1)',
    secondaryLabelId: 'Beri Sinyal Masuk Kanan (1b)',
    secondaryLabelEn: 'Pressurize Right Input (1b)',
    summaryId:
      'Irisan Katup Logika OR (Shuttle Valve) memperlihatkan bola/shuttle bebas di dalam rongga T yang menutup salah satu lubang masuk sambil mengalirkan tekanan ke lubang keluaran 2.',
    summaryEn:
      'The shuttle OR valve cutaway reveals a free-sliding shuttle ball inside a T-bore sealing the inactive inlet while passing higher pressure to outlet 2.',
    idleStateId: 'Kedua port masuk tanpa tekanan; shuttle berada bebas di tengah.',
    idleStateEn: 'Both inlets unpressurized; shuttle rests free in the bore.',
    activeStateId:
      'Tekanan dari kiri mendorong shuttle ke kanan menutup port 1b agar udara keluar melalui port 2 tanpa bocor.',
    activeStateEn:
      'Left pressure pushes the shuttle right to seal port 1b while feeding outlet 2.',
    secondaryStateId:
      'Tekanan dari kanan mendorong shuttle ke kiri menutup port 1 sambil mengalirkan udara ke port 2.',
    secondaryStateEn:
      'Right pressure drives the shuttle left to seal port 1 while feeding outlet 2.',
    callouts: [
      { color: '#cbd5e1', labelId: 'Bola Shuttle Bebas', labelEn: 'Free-Sliding Shuttle' },
      { color: '#0284c7', labelId: 'Port Masuk 1 & 1b → Keluaran 2', labelEn: 'Inlets 1 & 1b → Outlet 2' },
    ],
  },
  dual_pressure_and: {
    type: 'dual_pressure_and',
    primaryLabelId: 'Beri Hanya 1 Input (Tertutup)',
    primaryLabelEn: 'Apply Single Input (Blocked)',
    secondaryLabelId: 'Beri Kedua Input 1 + 1b (AND)',
    secondaryLabelEn: 'Apply Both Inputs 1 + 1b (AND)',
    summaryId:
      'Irisan Katup Logika AND (Dual-Pressure) memperlihatkan piston spool berbentuk huruf H di rongga tengah: jika hanya 1 input aktif, spool justru menutup saluran keluaran 2.',
    summaryEn:
      'The dual-pressure AND valve cutaway reveals the H-shaped differential spool: a single active inlet forces the spool shut, blocking outlet 2.',
    idleStateId: 'Tidak ada input bertekanan; keluaran 2 tidak bertekanan.',
    idleStateEn: 'No pressurized inputs; outlet 2 remains at zero pressure.',
    activeStateId:
      'Hanya satu input masuk: tekanan langsung mendorong spool H menutup dudukan sehingga keluaran 2 tetap TERTUTUP!',
    activeStateEn:
      'Single inlet only: pressure slides the H-spool directly onto its opposite seat, sealing outlet 2 shut!',
    secondaryStateId:
      'Kedua input 1 dan 1b aktif bersamaan: gaya yang berlawanan menyeimbangkan posisi spool sehingga udara mengalir keluar ke port 2.',
    secondaryStateEn:
      'Both inputs 1 & 1b pressurized: opposing forces balance the H-spool open, passing air to outlet 2.',
    callouts: [
      { color: '#cbd5e1', labelId: 'Spool H Diferensial', labelEn: 'Differential H-Spool' },
      { color: '#0284c7', labelId: '2× Masukan 1, 1b & Keluaran 2', labelEn: 'Inlets 1, 1b & Outlet 2' },
    ],
  },
  cylinder_single: {
    type: 'cylinder_single',
    primaryLabelId: 'Beri Udara Tekan (Maju)',
    primaryLabelEn: 'Pressurize Inlet (Extend)',
    summaryId:
      'Irisan Silinder Kerja Tunggal memperlihatkan tabung terbelah, kepala piston dengan cincin seal O-ring, batang piston baja, serta pegas pengembali besar di ruang depan.',
    summaryEn:
      'The single-acting cylinder cutaway exposes the honed barrel bore, sealed piston head, stainless rod, and heavy internal return spring.',
    idleStateId: 'Port A dibuang ke atmosfer; pegas pengembali mendorong piston kembali penuh ke posisi mundur.',
    idleStateEn: 'Inlet port vented; internal spring holds piston fully retracted.',
    activeStateId:
      'Udara bertekanan memasuki ruang belakang dan mendorong piston maju sambil memampatkan pegas internal.',
    activeStateEn:
      'Compressed air fills the cap chamber, driving the piston & rod outward while compressing the return spring.',
    callouts: [
      { color: '#cbd5e1', labelId: 'Piston & Batang Baja', labelEn: 'Piston & Steel Rod' },
      { color: '#94a3b8', labelId: 'Pegas Pengembali Internal', labelEn: 'Internal Return Spring' },
      { color: '#0284c7', labelId: 'Ruang Tekan Belakang', labelEn: 'Rear Pressure Chamber' },
    ],
  },
  cylinder_double: {
    type: 'cylinder_double',
    primaryLabelId: 'Tekan Port A (Langkah Maju)',
    primaryLabelEn: 'Pressurize Port A (Extend)',
    secondaryLabelId: 'Tekan Port B (Langkah Mundur)',
    secondaryLabelEn: 'Pressurize Port B (Retract)',
    summaryId:
      'Irisan Silinder Kerja Ganda menampilkan tabung berpenampang U, piston bermagnet & dual-seal, batang piston melalui bantalan perunggu depan, serta dua ruang port A dan B.',
    summaryEn:
      'The double-acting cylinder cutaway exposes the honed barrel, magnet-equipped dual-seal piston, bronze front rod bushing, and separate A & B chambers.',
    idleStateId: 'Tidak ada perbedaan tekanan di ruang A dan B; piston bertahan di posisinya.',
    idleStateEn: 'Equal pressure across chambers A & B; piston holds position.',
    activeStateId:
      'Udara masuk lewat Port A mendorong piston maju penuh sementara udara di ruang B keluar melalui Port B.',
    activeStateEn:
      'Compressed air entering Port A drives the piston outward as Chamber B exhausts through Port B.',
    secondaryStateId:
      'Udara bertekanan berpindah ke Port B untuk menarik piston kembali masuk sementara ruang A dibuang lewat Port A.',
    secondaryStateEn:
      'Supply pressure switches to Port B, retracting the rod smoothly while Chamber A vents.',
    callouts: [
      { color: '#cbd5e1', labelId: 'Piston & Cincin Seal Ganda', labelEn: 'Piston & Dual Seals' },
      { color: '#d97706', labelId: 'Bantalan Batang Perunggu', labelEn: 'Bronze Rod Bushing' },
      { color: '#0284c7', labelId: 'Ruang Port A & Port B', labelEn: 'Chambers A & B' },
    ],
  },
};

export function getCutawaySpec(type: string): CutawaySpec {
  return (
    CUTAWAY_SPECS[type] ?? {
      type,
      primaryLabelId: 'Aktifkan Komponen',
      primaryLabelEn: 'Activate Component',
      summaryId: 'Tampilan irisan 3D komponen industri.',
      summaryEn: 'Interactive 3D component cutaway view.',
      idleStateId: 'Komponen dalam keadaan diam.',
      idleStateEn: 'Component is idle.',
      activeStateId: 'Komponen aktif bekerja.',
      activeStateEn: 'Component is operating.',
      callouts: [],
    }
  );
}

export function getGroupedCutawayComponents() {
  const grouped: Record<string, typeof ALL_COMPONENTS> = {};
  for (const def of ALL_COMPONENTS) {
    if (!grouped[def.category]) {
      grouped[def.category] = [];
    }
    grouped[def.category].push(def);
  }
  return grouped;
}
