# PRD & Prompt Pack — Simulator Elektromekanik & Elektropneumatik

> Dokumen ini berisi dua bagian:
> **Bagian A — Product Requirements Document (PRD)** sebagai acuan lengkap produk.
> **Bagian B — Prompt Pack** untuk membangun aplikasi secara bertahap dengan AI coding tool (Claude Code, Cursor, Windsurf, Bolt, Lovable, dll).
>
> Cara pakai: simpan file ini di root proyek (mis. `docs/PRD.md`), lalu minta AI membacanya sebelum mengerjakan setiap fase.

---

# BAGIAN A — PRODUCT REQUIREMENTS DOCUMENT

## 1. Ringkasan Produk

**Nama kerja:** `ElektroSim` (bisa diganti)

**Deskripsi:** Aplikasi web untuk merancang dan mensimulasikan rangkaian **elektromekanik** (kontaktor, relay, motor, timer, dsb.) dan **elektropneumatik** (kompresor, katup solenoid, silinder, sensor) dalam satu kanvas. Pengguna memilih komponen dari pustaka, menaruhnya bebas, menyambungkan kabel dan selang secara bebas, lalu menjalankan simulasi untuk melihat perilaku sistem secara real-time.

**Pembeda utama (vs. simulator berbasis pelajaran terpandu):**
Tidak ada rangkaian yang "ditentukan". Pengguna bebas memilih sumber tenaga, komponen, dan sambungan sendiri. Simulator harus menilai rangkaian **apa adanya** (termasuk salah sambung) dan memberi umpan balik yang jujur, bukan hanya menjalankan skenario yang sudah disiapkan.

## 2. Tujuan & Non-Tujuan

### Tujuan
1. Pengguna dapat membangun rangkaian apa pun dari komponen yang tersedia tanpa batasan skenario.
2. Simulasi listrik dan pneumatik berjalan **terkopel** (solenoid menggerakkan katup, sensor posisi silinder memberi sinyal balik ke rangkaian listrik).
3. Simbol dan penomoran mengikuti standar (IEC 60617 / ISO 1219 / penomoran terminal IEC).
4. Mendeteksi dan menjelaskan kesalahan (korsleting, tanpa common, tekanan kurang, dll).
5. Dapat dipakai untuk belajar (mahasiswa, siswa SMK, teknisi) maupun merancang/memverifikasi logika sederhana.

### Non-Tujuan (tahap awal)
- Bukan simulasi fisika presisi (tidak ada transient elektromagnetik, CFD, atau dinamika fluida penuh).
- Bukan pengganti perangkat lunak industri bersertifikat (FluidSIM, EPLAN, dll).
- Bukan pemrograman PLC penuh (PLC/ladder masuk fase lanjutan).
- Tidak ada kolaborasi multi-pengguna real-time pada MVP.

## 3. Target Pengguna

| Persona | Kebutuhan | Tingkat |
|---|---|---|
| Siswa SMK / mahasiswa teknik | Belajar kontrol motor, pneumatik, praktikum virtual | Pemula |
| Guru / dosen | Membuat soal rangkaian, memeriksa jawaban, demo di kelas | Menengah |
| Teknisi / hobiis | Memverifikasi logika sebelum merakit | Menengah–mahir |

## 4. Prinsip Desain

1. **Bebas tapi jujur:** semua sambungan diizinkan secara visual; kebenaran dinilai oleh engine, bukan dicegah oleh UI.
2. **Satu sumber kebenaran:** model data (netlist) adalah sumber kebenaran; tampilan hanya render dari model.
3. **Simulasi terpisah dari UI:** engine berjalan di Web Worker, dapat diuji tanpa UI.
4. **Standar dulu:** label terminal dan simbol mengikuti standar agar ilmunya dapat dipindahkan ke dunia nyata.
5. **Umpan balik yang menjelaskan:** setiap error menunjuk lokasi masalah dan alasannya.

## 5. Ruang Lingkup Fitur

### 5.1 Kanvas Editor (inti)

| ID | Persyaratan | Prioritas |
|---|---|---|
| ED-01 | Kanvas 2D tak terbatas dengan pan, zoom, dan grid snap (dapat dimatikan) | P0 |
| ED-02 | Pustaka komponen berkategori + pencarian; drag-and-drop ke kanvas | P0 |
| ED-03 | Pilih, pindah, putar (90°), cermin, duplikat, hapus komponen; multi-select dan box-select | P0 |
| ED-04 | Setiap komponen memiliki **terminal/port** yang dapat disambungkan | P0 |
| ED-05 | Menyambung kabel: drag dari terminal ke terminal; kabel dapat dibelokkan (waypoint) dan dipindah | P0 |
| ED-06 | Satu terminal dapat menerima banyak kabel (junction otomatis) | P0 |
| ED-07 | Kabel listrik dan selang pneumatik **tidak dapat saling tersambung** (validasi tipe port), tetapi bebas di dalam domain masing-masing | P0 |
| ED-08 | Warna/ketebalan kabel dapat diatur (L1/L2/L3, N, PE, 24V, 0V); selang berwarna per tekanan/fungsi | P1 |
| ED-09 | Undo/redo tak terbatas (command pattern) | P0 |
| ED-10 | Panel properti: ubah parameter komponen terpilih (tegangan koil, waktu timer, diameter silinder, langkah, dll) | P0 |
| ED-11 | Beri label/nama komponen (mis. K1, S1, Y1, 1A1) otomatis sesuai standar, dapat diedit | P1 |
| ED-12 | Simpan/muat proyek (JSON), ekspor gambar (PNG/SVG), impor/ekspor via file | P0 |
| ED-13 | Autosave lokal (IndexedDB/localStorage) | P1 |
| ED-14 | Template rangkaian siap pakai (opsional dimuat pengguna) | P1 |
| ED-15 | Tampilan dua mode: **Diagram Daya/Kontrol** (listrik) dan **Diagram Pneumatik**, atau satu kanvas dengan layer yang dapat disembunyikan | P1 |

### 5.2 Pustaka Komponen

Semua komponen didefinisikan secara **deklaratif** (data JSON), bukan hardcode, agar mudah ditambah (lihat bagian 8).

#### A. Sumber Tenaga & Distribusi (Listrik)
- Sumber AC 1 fasa (220/230 V) dengan L, N, PE
- Sumber AC 3 fasa (380/400 V) dengan L1, L2, L3, N, PE
- Catu daya DC (5/12/24 V, polaritas +/−), tegangan dapat diatur
- Baterai DC
- Busbar / terminal blok / junction
- Ground/PE

#### B. Proteksi
- MCB 1P/2P/3P (dengan trip, kapasitas arus dapat diatur)
- Sekering
- Thermal Overload Relay (TOR) dengan kontak 95-96 (NC) dan 97-98 (NO), setelan arus
- Pemutus darurat (E-Stop) berkait

#### C. Sakelar & Input
- Push button NO, NC, dan kombinasi NO+NC (start/stop)
- Selector switch 2 posisi dan 3 posisi (maintained)
- Toggle/saklar tuas
- Limit switch mekanik (NO/NC, diaktifkan oleh posisi silinder/benda)
- Sensor proximity induktif/kapasitif (PNP/NPN, 3 kawat)
- Sensor reed magnetik (pada silinder)
- Pressure switch (NO/NC, setelan tekanan)

#### D. Kontrol & Switching
- Relay kontrol (koil A1-A2; kontak NO/NC/CO banyak kutub; tegangan koil diatur)
- Kontaktor 3 kutub (koil + kontak utama 1-2, 3-4, 5-6 + kontak bantu NO/NC)
- Kontak bantu tambahan (blok kontak)
- Timer ON-delay (TON) dan OFF-delay (TOF), dengan kontak NO/NC
- Timer multi-fungsi (opsional)
- Counter (opsional)

#### E. Beban & Indikator
- Lampu indikator (warna R/G/Y/B/W)
- Buzzer / sirene
- Motor DC
- Motor induksi 1 fasa
- Motor induksi 3 fasa (rotor berputar; arah mengikuti urutan fasa)
- Solenoid / koil katup (dihubungkan ke katup pneumatik)
- Resistor pemanas / beban resistif generik

#### F. Pneumatik — Pasokan
- Kompresor (dengan tekanan kerja dan kapasitas)
- Tangki udara
- Unit FRL (filter-regulator-lubricator) dengan regulator tekanan yang dapat diatur
- Katup penutup (shut-off), manifold distributor
- Pressure gauge
- Vent / exhaust ke atmosfer, silencer

#### G. Pneumatik — Katup Arah
- 3/2 NC dan 3/2 NO — solenoid pegas-kembali, tuas, pedal, roller
- 5/2 — single solenoid (pegas-kembali) dan **double solenoid** (impulse/memori)
- 5/3 — pusat tertutup, pusat buka, pusat tekan
- Katup pilot pneumatik
- Penomoran port standar: 1 (supply), 2/4 (kerja), 3/5 (exhaust), 12/14 (pilot)

#### H. Pneumatik — Pengatur Aliran & Logika
- Katup satu arah (check valve)
- Katup pengatur aliran satu arah (flow control, throttle-check) — kecepatan silinder
- Katup OR (shuttle) dan AND (dual pressure)
- Katup pembuangan cepat (quick exhaust)

#### I. Pneumatik — Aktuator
- Silinder kerja tunggal (single acting, pegas-kembali)
- Silinder kerja ganda (double acting)
- Parameter: diameter piston, diameter batang, langkah, beban, gesekan
- Motor pneumatik (opsional, fase lanjut)
- Gripper / vacuum generator (opsional)

#### J. Perangkat Pembantu
- Multimeter virtual (ukur tegangan/kontinuitas/arus pada dua titik)
- Probe tekanan
- Voltmeter/ammeter panel
- Papan nama/label teks bebas

### 5.3 Sistem Koneksi (Kabel & Selang)

- Tipe konektor: `electric`, `pneumatic`. Port hanya cocok dengan tipe yang sama.
- Setiap port memiliki: `id`, `label` (mis. A1, A2, 13, 14, 1, 2, 4, 3/5), `type`, `posisi relatif`, `arah` (in/out/bidirectional), `net` (hasil resolusi).
- Port listrik dapat bertipe: `power_ac`, `power_dc`, `signal`, `coil`, `contact` (agar validasi dan pesan error lebih bermakna).
- Resolusi **net**: gabungan semua port yang tersambung konduktif membentuk satu node listrik (union-find). Hal yang sama untuk node pneumatik.
- Kabel bebas dibelokkan, di-reroute otomatis jika komponen dipindah.
- Pengguna bebas memilih jenis/warna kabel; tidak membatasi sambungan yang "salah" (engine yang menilai).

### 5.4 Engine Simulasi

#### 5.4.1 Arsitektur Umum
- Fixed timestep (mis. 5–10 ms), dijalankan di Web Worker.
- Kontrol: Run, Pause, Step (satu tick), Reset, kecepatan simulasi (0.1×–10×).
- Pemisahan modul: `ElectricalSolver`, `PneumaticSolver`, `MechanicalSolver` (posisi silinder/kontak), `CouplingLayer` (menghubungkan ketiganya), `FaultDetector`.
- Deterministik: input yang sama menghasilkan output yang sama (penting untuk pengujian).

#### 5.4.2 Solver Listrik

**Tahap 1 (MVP) — Solver logika/konektivitas (energized-state):**
1. Bangun graf dari netlist.
2. Tentukan node bertegangan dari setiap sumber; propagasi lewat komponen konduktif (kontak tertutup, saklar tertutup, kabel).
3. Koil/beban "aktif" bila kedua terminalnya berada pada node dengan beda potensial yang cukup dan arah sesuai (untuk DC), atau fasa-netral/fasa-fasa yang sesuai (untuk AC).
4. Perbarui status relay/kontaktor/timer, lalu ulangi propagasi sampai stabil (iterasi hingga fixed point, dengan batas iterasi untuk mendeteksi osilasi).

**Tahap 2 — Solver analog (MNA) untuk DC & AC resistif sederhana:**
- Modified Nodal Analysis untuk menghitung tegangan node dan arus cabang.
- Dibutuhkan untuk: arus beban, MCB/TOR trip berdasarkan arus, drop tegangan, deteksi korsleting kuantitatif.
- Dapat dijalankan bersama Tahap 1 (digital state menentukan topologi, MNA menghitung nilai).

**Perilaku yang wajib didukung:**
- Koil relay/kontaktor: pull-in dan drop-out dengan histeresis tegangan dan penundaan mekanis kecil (mis. 10–30 ms).
- Kontak NO/NC/CO berganti sesuai status koil (kontak dengan *break-before-make* untuk CO).
- Self-holding (pengunci) berfungsi secara alami dari topologi, tanpa logika khusus.
- Interlock kontak NC silang berfungsi dari topologi.
- Timer TON/TOF: waktu dapat diatur, berjalan sesuai waktu simulasi.
- Motor 3 fasa: arah putar ditentukan dari urutan fasa yang tersambung; kehilangan satu fasa = motor tidak berputar normal / peringatan.
- TOR: trip bila arus beban melebihi setelan selama waktu tertentu (karakteristik invers sederhana), kontak 95-96 membuka; reset manual.
- MCB: trip pada overcurrent/korsleting.

#### 5.4.3 Solver Pneumatik

**Model yang disederhanakan (cukup untuk pembelajaran):**
- Node pneumatik membawa **tekanan** (bar) dan, bila perlu, volume (untuk ruang silinder/tangki).
- Sumber: kompresor/tangki menetapkan tekanan; regulator menurunkan tekanan ke setelan.
- Katup arah: menentukan koneksi antar port (mis. 5/2: 1→2 & 4→5, atau 1→4 & 2→3), berpindah saat solenoid dialiri atau pilot bertekanan cukup, kembali oleh pegas atau solenoid lawan.
- Aliran: laju aliran antar node ~ fungsi perbedaan tekanan dan koefisien aliran (Cv/Kv) tiap elemen (katup, throttle, selang). Throttle mengurangi koefisien.
- Silinder: gaya = tekanan efektif × luas (dikurangi tekanan sisi lawan, gesekan, pegas, beban). Jika gaya > beban, piston bergerak; kecepatan ~ aliran masuk / luas piston, dibatasi flow control.
- Sisi exhaust: tekanan turun ke atmosfer melalui port 3/5 (throttle di exhaust mengendalikan kecepatan).
- Titik akhir langkah: piston berhenti di ujung; posisi 0.0–1.0 (normalisasi) dan mm.

**Validasi kondisi:**
- Silinder tidak bergerak jika tekanan < ambang (mis. tekanan kerja minimal 1–2 bar), tampilkan alasan.
- Dua sisi bertekanan (5/2 salah sambung) → tidak ada gerak/gaya menahan, beri peringatan.
- Port tertutup tidak dihubungkan (dead-end) → tekanan terperangkap, ditampilkan.
- Kebocoran: port terbuka ke atmosfer yang tidak sengaja → tekanan turun.

#### 5.4.4 Kopling Listrik ↔ Pneumatik ↔ Mekanik
- Solenoid Y1/Y2 (listrik) → posisi spool katup (pneumatik).
- Posisi piston silinder (mekanik) → status limit switch/reed (listrik) pada posisi tertentu.
- Tekanan (pneumatik) → pressure switch (listrik).
- Kontak listrik → daya ke solenoid.
- Semua kopling dilakukan di `CouplingLayer` per tick.

#### 5.4.5 Detektor Kesalahan & Umpan Balik
Daftar minimal yang harus dideteksi dan dijelaskan:

| Kode | Kesalahan | Pesan contoh |
|---|---|---|
| E-001 | Korsleting sumber | "L1 dan N tersambung langsung tanpa beban pada net #12" |
| E-002 | Beban tanpa jalur kembali | "Koil K1: A2 tidak tersambung ke 0V/N" |
| E-003 | Tegangan tidak cocok | "Koil 24 VDC diberi 230 VAC → rusak / tidak diizinkan" |
| E-004 | Polaritas DC terbalik | "LED/solenoid DC terpasang terbalik" |
| E-005 | Overcurrent | "Motor M1 menarik 12 A, setelan TOR 8 A → trip" |
| E-006 | Kehilangan fasa | "Motor 3 fasa kehilangan L3" |
| P-001 | Tekanan kurang | "Silinder 1A tidak bergerak: tekanan 0.8 bar < minimum" |
| P-002 | Port tidak tersambung | "Katup 1V: port 1 tidak terhubung ke supply" |
| P-003 | Exhaust tersumbat | "Port 3/5 tertutup, silinder tidak dapat kembali" |
| P-004 | Tekanan berlebih | "Tekanan 10 bar melebihi rating silinder 8 bar" |
| P-005 | Solenoid ganda aktif bersamaan | "Y1 dan Y2 aktif bersamaan pada 5/2 double solenoid" |

Setiap error: tampil di panel **Diagnostik**, klik untuk menyorot komponen/kabel/node yang bermasalah di kanvas.

### 5.5 Visualisasi Simulasi

- Kabel listrik menyala/berubah warna saat bertegangan; animasi aliran (opsional) saat arus mengalir.
- Selang pneumatik berubah warna/ketebalan menurut tekanan (gradien) dan menampilkan animasi aliran.
- Kontak relay/kontaktor tampil terbuka/tertutup; koil menampilkan status energized.
- Piston silinder bergerak halus mengikuti posisi simulasi (animasi 2D pada simbol).
- Motor menampilkan putaran dengan arah dan kecepatan.
- Lampu menyala; buzzer menampilkan indikator.
- **Diagram Langkah (Displacement–Step Diagram)** otomatis untuk silinder.
- **Diagram Waktu (Timing Diagram)** untuk sinyal terpilih (koil, kontak, tekanan, posisi).
- Panel pengukur: multimeter virtual, daftar nilai (tegangan, arus, tekanan) pada titik terpilih.

### 5.6 Mode Belajar & Evaluasi (Fase Lanjut)

- Tantangan: pengguna diberi spesifikasi perilaku (mis. "silinder A maju, lalu B maju, lalu B mundur, lalu A mundur"), simulator menjalankan uji otomatis terhadap rangkaian pengguna dan memberi skor.
- Mode "Periksa rangkaian": engine memberi saran, bukan jawaban.
- Pustaka rangkaian contoh klasik (lihat bagian 9).
- Guru dapat mengekspor/impor soal dan jawaban (file JSON).
- Multibahasa (id/en) menggunakan file terjemahan.

## 6. Persyaratan Non-Fungsional

| Aspek | Target |
|---|---|
| Performa | 60 FPS render pada rangkaian ≤ 200 komponen & 500 kabel pada laptop menengah |
| Simulasi | Tick ≤ 5 ms untuk rangkaian tersebut; jalan di Web Worker agar UI tidak macet |
| Platform | Browser modern (Chrome, Edge, Firefox, Safari); desktop utama, tablet didukung terbatas |
| Offline | PWA opsional; proyek tersimpan lokal |
| Aksesibilitas | Navigasi keyboard dasar, kontras memadai, ukuran target sentuh memadai |
| Keandalan | Tidak crash karena rangkaian "aneh"; engine harus aman terhadap loop/osilasi |
| Keamanan | Tidak ada eksekusi kode dari file proyek; validasi skema saat memuat JSON |
| Pengujian | Cakupan unit test engine ≥ 80%; semua rangkaian contoh punya uji regresi |
| Lokalisasi | Teks UI dipisah dari kode (i18n) sejak awal |
| Lisensi | Aset simbol dibuat sendiri/berlisensi bebas; tidak menyalin aset pihak lain |

## 7. Arsitektur Teknis yang Direkomendasikan

### 7.1 Tumpukan Teknologi

| Lapisan | Pilihan | Catatan |
|---|---|---|
| Bahasa | TypeScript (strict) | Tipe kuat penting untuk model komponen |
| Build | Vite | |
| UI | React | |
| State | Zustand (atau Redux Toolkit) + Immer | Undo/redo via command pattern atau patch Immer |
| Kanvas | SVG murni **atau** Konva | SVG memudahkan simbol standar & ekspor; Konva lebih cepat untuk skala besar. Mulai SVG, ukur performa |
| Simulasi | Web Worker (TypeScript murni) | Komunikasi via message passing; snapshot state tiap frame |
| Validasi data | Zod | Skema komponen & proyek |
| Penyimpanan | IndexedDB (idb) + ekspor JSON | |
| Uji | Vitest (unit engine) + Playwright (e2e) | |
| Gaya | Tailwind CSS | |
| i18n | i18next | |
| Deploy | Vercel / Netlify | |

### 7.2 Struktur Folder

```
elektrosim/
├─ docs/
│  ├─ PRD.md
│  └─ ARCHITECTURE.md
├─ src/
│  ├─ app/                    # Shell UI, layout, routing
│  ├─ editor/                 # Kanvas, seleksi, wiring, undo/redo
│  │  ├─ canvas/
│  │  ├─ wiring/
│  │  ├─ commands/            # command pattern (undo/redo)
│  │  └─ panels/              # properti, pustaka, diagnostik
│  ├─ model/                  # Skema data: Component, Port, Wire, Project
│  ├─ library/                # Definisi komponen (JSON/TS) per kategori
│  │  ├─ electrical/
│  │  ├─ pneumatic/
│  │  └─ symbols/             # SVG simbol IEC/ISO
│  ├─ sim/
│  │  ├─ netlist/             # build net (union-find), validasi tipe
│  │  ├─ electrical/          # solver logika + MNA
│  │  ├─ pneumatic/
│  │  ├─ mechanical/
│  │  ├─ coupling/
│  │  ├─ faults/
│  │  └─ worker.ts
│  ├─ viz/                    # Animasi, grafik waktu, diagram langkah
│  ├─ i18n/
│  └─ tests/
│     ├─ unit/
│     └─ circuits/            # rangkaian contoh + hasil yang diharapkan
└─ package.json
```

### 7.3 Model Data Inti (TypeScript)

```ts
type Domain = 'electric' | 'pneumatic';

interface PortDef {
  id: string;            // "A1", "13", "P1", "2"
  label: string;
  domain: Domain;
  kind?: 'power_ac' | 'power_dc' | 'signal' | 'coil' | 'contact' | 'air';
  x: number; y: number;  // posisi relatif pada simbol
}

interface ComponentDef {
  type: string;                    // "contactor_3p", "valve_52_double"
  category: string;
  name: Record<string, string>;    // i18n
  symbol: string;                  // path SVG
  ports: PortDef[];
  params: ParamDef[];              // parameter yang dapat diatur
  behavior: BehaviorSpec;          // lihat 7.4
}

interface ComponentInstance {
  id: string;
  type: string;
  x: number; y: number; rotation: 0|90|180|270; mirrored: boolean;
  label: string;                   // "K1", "1A1"
  params: Record<string, number | string | boolean>;
}

interface Wire {
  id: string;
  domain: Domain;
  from: { componentId: string; portId: string };
  to:   { componentId: string; portId: string };
  waypoints: { x: number; y: number }[];
  style?: { color?: string; gauge?: number };
}

interface Project {
  version: string;
  components: ComponentInstance[];
  wires: Wire[];
  settings: { gridSnap: boolean; units: 'metric' };
}
```

### 7.4 Perilaku Komponen yang Deklaratif

Hindari `if (type === 'relay')` tersebar di kode. Definisikan perilaku sebagai data + fungsi kecil yang terdaftar:

```ts
// Contoh: relay 2 kontak CO
{
  type: 'relay_dpdt',
  ports: ['A1','A2','11','12','14','21','22','24'],
  behavior: {
    kind: 'coil_driven_switch',
    coil: { a: 'A1', b: 'A2', ratedV: 24, current: 'DC', pullIn: 0.8, dropOut: 0.1, delayMs: 15 },
    contacts: [
      { common: '11', nc: '12', no: '14' },
      { common: '21', nc: '22', no: '24' }
    ]
  }
}
```

Jenis `behavior.kind` yang perlu ada: `source`, `passive_conductor`, `manual_switch`, `coil_driven_switch`, `timer`, `load`, `motor`, `protection`, `sensor`, `pneumatic_source`, `directional_valve`, `flow_element`, `cylinder`, `gauge`.

Menambah komponen baru = menambah definisi + simbol, **bukan** mengubah engine (kecuali butuh `behavior.kind` baru).

### 7.5 Alur Data per Tick

```
Input pengguna (tekan tombol, ubah setelan)
        │
        ▼
 Netlist builder (cached; dibangun ulang bila topologi berubah)
        │
        ▼
┌──────────────────────────────────────────┐
│ Tick loop (Web Worker, Δt tetap)         │
│ 1. Electrical solve (fixed-point)        │
│ 2. Update koil, timer, proteksi          │
│ 3. Coupling: solenoid → posisi katup     │
│ 4. Pneumatic solve (aliran, tekanan)     │
│ 5. Mechanical: gerak piston, motor       │
│ 6. Coupling: posisi → sensor/limit switch│
│ 7. Fault detector                        │
│ 8. Kirim snapshot ke UI                  │
└──────────────────────────────────────────┘
        │
        ▼
 Render (kabel menyala, piston bergerak, grafik)
```

## 8. Aturan Penomoran & Simbol (Acuan)

| Perangkat | Terminal | Catatan |
|---|---|---|
| Koil relay/kontaktor | A1 – A2 | |
| Kontak utama kontaktor | 1-2, 3-4, 5-6 | |
| Kontak bantu NO | 13-14, 23-24, 33-34 | angka belakang 3-4 = NO |
| Kontak bantu NC | 11-12, 21-22, 31-32 | angka belakang 1-2 = NC |
| Kontak TOR | 95-96 (NC), 97-98 (NO) | |
| Katup 5/2 | 1 (supply), 2 & 4 (kerja), 3 & 5 (exhaust), 12/14 (pilot) | 14 = 1→4, 12 = 1→2 |
| Katup 3/2 | 1, 2, 3 | |
| Label perangkat | K (relay/kontaktor), S (sakelar), F (proteksi), M (motor), H (lampu), Y (solenoid), B (sensor), A/1A (silinder) | |

Simbol: IEC 60617 untuk listrik, ISO 1219-1 untuk pneumatik. Buat set SVG sendiri dengan viewBox seragam dan titik port yang konsisten.

## 9. Rangkaian Uji Wajib (Acceptance Circuits)

Setiap rangkaian berikut harus punya file proyek JSON di `tests/circuits/` dan uji otomatis yang memverifikasi hasilnya.

### Elektromekanik
| ID | Rangkaian | Perilaku yang diverifikasi |
|---|---|---|
| EM-01 | Lampu langsung dengan saklar | Lampu menyala saat saklar ditutup |
| EM-02 | Start-Stop motor 1 fasa dengan self-holding (relay) | Tekan start → K1 menahan; tekan stop → mati |
| EM-03 | DOL motor 3 fasa (kontaktor + TOR + MCB) | Motor berputar, TOR trip saat overload |
| EM-04 | Forward-Reverse 3 fasa dengan interlock NC silang | Arah berubah; dua kontaktor tidak bisa aktif bersamaan |
| EM-05 | Timer ON-delay menyalakan lampu | Lampu menyala N detik setelah tombol |
| EM-06 | Star-Delta otomatis (3 kontaktor + timer) | Urutan Y → Δ sesuai waktu |
| EM-07 | Korsleting sengaja | Terdeteksi E-001, MCB trip |
| EM-08 | Koil tanpa jalur kembali | Terdeteksi E-002, koil tidak aktif |

### Elektropneumatik
| ID | Rangkaian | Perilaku yang diverifikasi |
|---|---|---|
| EP-01 | Silinder single acting + 3/2 solenoid pegas-kembali | Maju saat Y1 aktif, kembali saat mati |
| EP-02 | Silinder double acting + 5/2 single solenoid | Maju/mundur mengikuti Y1 |
| EP-03 | Silinder double acting + 5/2 double solenoid | Memori posisi; Y1 impuls = maju, Y2 impuls = mundur |
| EP-04 | Kontrol langsung & tak langsung dengan relay | Relay K1 mengendalikan Y1 |
| EP-05 | Otomatis maju-mundur dengan 2 limit/reed (1B1, 1B2) | Siklus berulang saat start aktif |
| EP-06 | Dua silinder urutan A+ B+ B− A− | Urutan benar; diagram langkah tergambar |
| EP-07 | Flow control meter-out | Kecepatan berubah mengikuti setelan throttle |
| EP-08 | Tekanan di bawah minimum | Terdeteksi P-001; silinder diam |
| EP-09 | 5/2 double solenoid kedua koil aktif | Terdeteksi P-005 |
| EP-10 | Pressure switch memutus rangkaian listrik | Kopling pneumatik → listrik berfungsi |

## 10. Rencana Fase (Roadmap)

| Fase | Isi | Hasil yang dapat didemonstrasikan |
|---|---|---|
| **0 — Fondasi** | Setup proyek, model data, skema Zod, struktur folder | Proyek berjalan, tipe & skema teruji |
| **1 — Kanvas** | Pan/zoom/grid, pustaka, drag-drop, seleksi, putar, undo/redo | Bisa menaruh & memindah komponen |
| **2 — Wiring** | Port, kabel, waypoint, junction, validasi domain, simpan/muat | Bisa merangkai bebas dan menyimpan |
| **3 — Engine Listrik (logika)** | Netlist, solver konektivitas, relay/kontaktor/timer, motor, lampu | EM-01…EM-05 lulus |
| **4 — Visualisasi & Alat** | Kabel menyala, kontrol Run/Pause/Step, multimeter, panel diagnostik | Simulasi terlihat & dapat diperiksa |
| **5 — Engine Pneumatik** | Sumber, katup, silinder, flow control, sensor posisi, kopling | EP-01…EP-06 lulus |
| **6 — Proteksi & Fault** | MNA arus, MCB/TOR, daftar error lengkap, menyorot error | EM-06…EM-08, EP-07…EP-10 lulus |
| **7 — Diagram Analisis** | Timing diagram, diagram langkah | Grafik tersedia |
| **8 — Pengalaman Belajar** | Template, tantangan, i18n, ekspor soal | Siap dipakai kelas |
| **9 — Lanjutan (opsional)** | PLC/ladder, 3D view, kolaborasi, motor pneumatik, vakum | |

## 11. Kriteria Keberhasilan (MVP = Fase 0–5)

1. Pengguna baru dapat membangun EM-02 (start-stop self-holding) tanpa panduan dalam < 10 menit.
2. Pengguna dapat membangun EP-05 dari komponen mentah dan melihatnya berjalan.
3. Semua rangkaian uji EM-01…EM-05 dan EP-01…EP-06 lulus otomatis.
4. Tidak ada crash pada 1.000 rangkaian acak (fuzz test) — hasil boleh salah, tetapi aplikasi tidak boleh macet atau hang.
5. Rangkaian yang salah sambung selalu menghasilkan pesan diagnostik yang menunjuk lokasi masalah.

## 12. Risiko & Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Solver listrik tidak konvergen/berosilasi (relay buzzing) | Simulasi tidak stabil | Batas iterasi, deteksi osilasi, histeresis & delay mekanis kecil |
| Pneumatik terlalu rumit | Jadwal molor | Model tekanan/aliran disederhanakan; fokus perilaku kualitatif benar |
| Performa kanvas SVG pada rangkaian besar | UI lambat | Virtualisasi, memoisasi, pindah ke Konva/Canvas bila perlu |
| Penambahan komponen memaksa ubah engine | Sulit berkembang | Perilaku deklaratif (7.4), registry `behavior.kind` |
| AI menghasilkan kode tidak konsisten | Regresi | Uji otomatis wajib per fase, aturan proyek (bagian B.2), commit kecil |
| Simbol standar rumit dibuat | Estetika/akurasi | Mulai dengan simbol sederhana yang benar, perhalus bertahap |

## 13. Pertanyaan Terbuka (Putuskan Sebelum/Selama Pengembangan)

1. Apakah rangkaian daya (3 fasa) dan kontrol (24 V) ditampilkan di satu kanvas atau halaman terpisah?
2. Seberapa jauh fisika yang dibutuhkan? (kualitatif vs. numerik)
3. Apakah target utama pendidikan (tantangan, skor) atau perancangan (ekspor dokumentasi)?
4. Apakah perlu akun pengguna dan penyimpanan cloud, atau cukup lokal?
5. Bahasa UI default: Indonesia, Inggris, atau keduanya sejak awal?