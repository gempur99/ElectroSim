import * as THREE from 'three';
import {
  createBeadTrack,
  updateBeadTrack,
  type CutawayAssembly,
} from '../cutawayTypes';
import {
  createHelixSpringGeometry,
  createMaterialPalette,
} from '../materials3d';

export type SolenoidValveType =
  | 'valve_32'
  | 'valve_32_manual'
  | 'valve_32_solenoid'
  | 'valve_42'
  | 'valve_43'
  | 'valve_52'
  | 'valve_52_single'
  | 'valve_52_double'
  | 'valve_53'
  | 'valve_53_center';

interface ValveConfig {
  ports: 3 | 4 | 5;
  isManual: boolean;
  hasRightSolenoid: boolean;
  isCenter3Pos: boolean;
  bodyW: number;
  topPorts: { x: number; label: string }[];
  botPorts: { x: number; label: string }[];
  landXs: number[];
}

const VALVE_CONFIGS: Record<SolenoidValveType, ValveConfig> = {
  valve_32: {
    ports: 3,
    isManual: false,
    hasRightSolenoid: false,
    isCenter3Pos: false,
    bodyW: 2.25,
    topPorts: [{ x: -0.05, label: 'A (2)' }],
    botPorts: [
      { x: -0.45, label: 'P (1)' },
      { x: 0.48, label: 'R (3)' },
    ],
    landXs: [-0.66, -0.05, 0.56],
  },
  valve_32_manual: {
    ports: 3,
    isManual: true,
    hasRightSolenoid: false,
    isCenter3Pos: false,
    bodyW: 2.25,
    topPorts: [{ x: -0.05, label: 'A (2)' }],
    botPorts: [
      { x: -0.45, label: 'P (1)' },
      { x: 0.48, label: 'R (3)' },
    ],
    landXs: [-0.66, -0.05, 0.56],
  },
  valve_32_solenoid: {
    ports: 3,
    isManual: false,
    hasRightSolenoid: false,
    isCenter3Pos: false,
    bodyW: 2.25,
    topPorts: [{ x: -0.05, label: 'A (2)' }],
    botPorts: [
      { x: -0.45, label: 'P (1)' },
      { x: 0.48, label: 'R (3)' },
    ],
    landXs: [-0.66, -0.05, 0.56],
  },
  valve_42: {
    ports: 4,
    isManual: false,
    hasRightSolenoid: false,
    isCenter3Pos: false,
    bodyW: 2.68,
    topPorts: [
      { x: -0.34, label: 'A' },
      { x: 0.44, label: 'B' },
    ],
    botPorts: [
      { x: -0.48, label: 'P' },
      { x: 0.54, label: 'R' },
    ],
    landXs: [-0.88, -0.28, 0.34, 0.88],
  },
  valve_43: {
    ports: 4,
    isManual: false,
    hasRightSolenoid: true,
    isCenter3Pos: true,
    bodyW: 2.74,
    topPorts: [
      { x: -0.36, label: 'A' },
      { x: 0.44, label: 'B' },
    ],
    botPorts: [
      { x: -0.48, label: 'P' },
      { x: 0.54, label: 'R' },
    ],
    landXs: [-0.88, -0.28, 0.34, 0.88],
  },
  valve_52: {
    ports: 5,
    isManual: false,
    hasRightSolenoid: false,
    isCenter3Pos: false,
    bodyW: 3.05,
    topPorts: [
      { x: -0.42, label: 'A (4)' },
      { x: 0.42, label: 'B (2)' },
    ],
    botPorts: [
      { x: -0.82, label: 'S (5)' },
      { x: 0.0, label: 'P (1)' },
      { x: 0.82, label: 'R (3)' },
    ],
    landXs: [-1.14, -0.58, 0.0, 0.58, 1.14],
  },
  valve_52_single: {
    ports: 5,
    isManual: false,
    hasRightSolenoid: false,
    isCenter3Pos: false,
    bodyW: 3.05,
    topPorts: [
      { x: -0.42, label: 'A (4)' },
      { x: 0.42, label: 'B (2)' },
    ],
    botPorts: [
      { x: -0.82, label: 'S (5)' },
      { x: 0.0, label: 'P (1)' },
      { x: 0.82, label: 'R (3)' },
    ],
    landXs: [-1.14, -0.58, 0.0, 0.58, 1.14],
  },
  valve_52_double: {
    ports: 5,
    isManual: false,
    hasRightSolenoid: true,
    isCenter3Pos: false,
    bodyW: 3.05,
    topPorts: [
      { x: -0.42, label: 'A (4)' },
      { x: 0.42, label: 'B (2)' },
    ],
    botPorts: [
      { x: -0.82, label: 'S (5)' },
      { x: 0.0, label: 'P (1)' },
      { x: 0.82, label: 'R (3)' },
    ],
    landXs: [-1.14, -0.58, 0.0, 0.58, 1.14],
  },
  valve_53: {
    ports: 5,
    isManual: false,
    hasRightSolenoid: true,
    isCenter3Pos: true,
    bodyW: 3.12,
    topPorts: [
      { x: -0.42, label: 'A (4)' },
      { x: 0.42, label: 'B (2)' },
    ],
    botPorts: [
      { x: -0.84, label: 'S (5)' },
      { x: 0.0, label: 'P (1)' },
      { x: 0.84, label: 'R (3)' },
    ],
    landXs: [-1.16, -0.58, 0.0, 0.58, 1.16],
  },
  valve_53_center: {
    ports: 5,
    isManual: false,
    hasRightSolenoid: true,
    isCenter3Pos: true,
    bodyW: 3.12,
    topPorts: [
      { x: -0.42, label: 'A (4)' },
      { x: 0.42, label: 'B (2)' },
    ],
    botPorts: [
      { x: -0.84, label: 'S (5)' },
      { x: 0.0, label: 'P (1)' },
      { x: 0.84, label: 'R (3)' },
    ],
    landXs: [-1.16, -0.58, 0.0, 0.58, 1.16],
  },
};

function makeCanvas(width: number, height: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function finalizeColorTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function finalizeDataTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Paired albedo + bump textures for CNC brushed aluminum manifold block.
 */
function createBrushedAluminumTextures(): {
  map: THREE.CanvasTexture | null;
  bumpMap: THREE.CanvasTexture | null;
} {
  const cCanvas = makeCanvas(256, 256);
  const bCanvas = makeCanvas(256, 256);
  if (!cCanvas || !bCanvas) return { map: null, bumpMap: null };

  const cCtx = cCanvas.getContext('2d');
  const bCtx = bCanvas.getContext('2d');
  if (!cCtx || !bCtx) return { map: null, bumpMap: null };

  cCtx.fillStyle = '#d3d9e0';
  cCtx.fillRect(0, 0, 256, 256);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 420; i += 1) {
    const y = (i * 13) % 256;
    const tone = 196 + ((i * 29) % 34);
    cCtx.fillStyle = `rgba(${tone}, ${tone + 3}, ${tone + 7}, 0.42)`;
    cCtx.fillRect(0, y, 256, 1.5);

    const bTone = 110 + ((i * 23) % 55);
    bCtx.fillStyle = `rgb(${bTone}, ${bTone}, ${bTone})`;
    bCtx.fillRect(0, y, 256, 1.5);
  }

  return {
    map: finalizeColorTexture(cCanvas),
    bumpMap: finalizeDataTexture(bCanvas),
  };
}

/**
 * Tightly wound vertical enameled copper coil texture (matches cutaway bobbin cross-section).
 */
function createVerticalCoilTextures(): {
  map: THREE.CanvasTexture | null;
  bumpMap: THREE.CanvasTexture | null;
} {
  const cCanvas = makeCanvas(256, 256);
  const bCanvas = makeCanvas(256, 256);
  if (!cCanvas || !bCanvas) return { map: null, bumpMap: null };

  const cCtx = cCanvas.getContext('2d');
  const bCtx = bCanvas.getContext('2d');
  if (!cCtx || !bCtx) return { map: null, bumpMap: null };

  const strands = 32;
  const w = 256 / strands;
  for (let i = 0; i < strands; i += 1) {
    const x0 = i * w;
    const jitter = ((i * 37) % 14) - 7;
    const grad = cCtx.createLinearGradient(x0, 0, x0 + w, 0);
    grad.addColorStop(0.0, '#4f1e09');
    grad.addColorStop(0.28, `rgb(${188 + jitter}, ${86 + Math.round(jitter * 0.5)}, 32)`);
    grad.addColorStop(0.52, `rgb(245, ${142 + jitter}, 72)`);
    grad.addColorStop(0.8, `rgb(${168 + jitter}, ${72 + Math.round(jitter * 0.4)}, 24)`);
    grad.addColorStop(1.0, '#3e1606');
    cCtx.fillStyle = grad;
    cCtx.fillRect(x0, 0, w + 0.5, 256);

    const bGrad = bCtx.createLinearGradient(x0, 0, x0 + w, 0);
    bGrad.addColorStop(0.0, '#141414');
    bGrad.addColorStop(0.5, '#f4f4f4');
    bGrad.addColorStop(1.0, '#141414');
    bCtx.fillStyle = bGrad;
    bCtx.fillRect(x0, 0, w + 0.5, 256);
  }

  return {
    map: finalizeColorTexture(cCanvas),
    bumpMap: finalizeDataTexture(bCanvas),
  };
}

/**
 * Machined internal thread ring texture for top/bottom pneumatic ports (A, B, P, R, S).
 */
function createThreadTextures(): {
  map: THREE.CanvasTexture | null;
  bumpMap: THREE.CanvasTexture | null;
} {
  const cCanvas = makeCanvas(256, 256);
  const bCanvas = makeCanvas(256, 256);
  if (!cCanvas || !bCanvas) return { map: null, bumpMap: null };

  const cCtx = cCanvas.getContext('2d');
  const bCtx = bCanvas.getContext('2d');
  if (!cCtx || !bCtx) return { map: null, bumpMap: null };

  const threads = 16;
  const h = 256 / threads;
  for (let i = 0; i < threads; i += 1) {
    const y0 = i * h;
    const grad = cCtx.createLinearGradient(0, y0, 0, y0 + h);
    grad.addColorStop(0.0, '#333b45');
    grad.addColorStop(0.45, '#e2e8f0');
    grad.addColorStop(0.75, '#7c8794');
    grad.addColorStop(1.0, '#2a313a');
    cCtx.fillStyle = grad;
    cCtx.fillRect(0, y0, 256, h + 0.5);

    const bGrad = bCtx.createLinearGradient(0, y0, 0, y0 + h);
    bGrad.addColorStop(0.0, '#101010');
    bGrad.addColorStop(0.5, '#f2f2f2');
    bGrad.addColorStop(1.0, '#101010');
    bCtx.fillStyle = bGrad;
    bCtx.fillRect(0, y0, 256, h + 0.5);
  }

  return {
    map: finalizeColorTexture(cCanvas),
    bumpMap: finalizeDataTexture(bCanvas),
  };
}

/**
 * Oval yellow AC/DC badge texture mounted on outer side of the black solenoid coil housing.
 */
function createCoilBadgeTexture(label: string): THREE.CanvasTexture | null {
  const canvas = makeCanvas(128, 96);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, 128, 96);

  ctx.strokeStyle = '#e5cf54';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(64, 48, 52, 34, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#f3df6d';
  ctx.font = '800 38px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 64, 50);

  return finalizeColorTexture(canvas);
}

/**
 * Crisp engraved port label plate (e.g. "A", "B", "P", "R", "S") for manifold face.
 */
function createPortLabelTexture(label: string): THREE.CanvasTexture | null {
  const canvas = makeCanvas(128, 64);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, 128, 64);

  ctx.fillStyle = '#1f2937';
  ctx.font = '800 38px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 64, 34);

  return finalizeColorTexture(canvas);
}

/**
 * Builds one machined half-section threaded port bore (top or bottom) matching the reference cutaway.
 */
function createCutawayThreadedPort(
  threadMat: THREE.Material,
  darkRimMat: THREE.Material,
  label: string,
  isTop: boolean,
): THREE.Group {
  const g = new THREE.Group();

  // Rear semi-cylindrical threaded inner wall open toward +Z for cutaway view
  const bore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.34, 24, 1, true, Math.PI * 0.52, Math.PI * 0.96),
    threadMat,
  );
  g.add(bore);

  // Subtle chamfered outer lip collar ring aligned to back (-Z) half-shell
  const lip = new THREE.Mesh(
    new THREE.TorusGeometry(0.245, 0.018, 8, 24, Math.PI * 0.96),
    darkRimMat,
  );
  lip.rotation.x = -Math.PI / 2;
  lip.rotation.z = Math.PI * 0.02;
  lip.position.y = isTop ? 0.16 : -0.16;
  g.add(lip);

  // Crisp stamped port label on top deck or front aluminum face beside bore
  const lblTex = createPortLabelTexture(label);
  if (lblTex) {
    const lblMat = new THREE.MeshBasicMaterial({
      map: lblTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const lblMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.2), lblMat);
    if (isTop) {
      lblMesh.rotation.x = -Math.PI / 2;
      lblMesh.position.set(0, 0.175, -0.34);
    } else {
      lblMesh.position.set(-0.3, -0.01, 0.35);
    }
    g.add(lblMesh);
  }

  return g;
}

/**
 * Builds the fluted black manual override knob on outer end of the pilot housing.
 */
function createFlutedOverrideKnob(blackMat: THREE.Material, darkMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.26, 0.16, 16), blackMat);
  base.rotation.z = Math.PI / 2;
  base.castShadow = true;
  g.add(base);

  for (let i = 0; i < 8; i += 1) {
    const ang = (i / 8) * Math.PI * 2;
    const lobe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.16, 10), blackMat);
    lobe.rotation.z = Math.PI / 2;
    lobe.position.set(0, Math.cos(ang) * 0.21, Math.sin(ang) * 0.21);
    g.add(lobe);
  }

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.19, 14), darkMat);
  cap.rotation.z = Math.PI / 2;
  g.add(cap);
  return g;
}

interface PilotHeadHandle {
  group: THREE.Group;
  frontDoor: THREE.Mesh;
  plunger: THREE.Mesh;
  topSpring: THREE.Mesh;
  pilotPin: THREE.Mesh;
  pilotBlueMat: THREE.MeshStandardMaterial;
  fluxMat: THREE.MeshStandardMaterial;
}

/**
 * Builds the signature black cutaway pilot solenoid cube + DIN 43650 plug + vertical copper coil
 * + vertical plunger & top spring + pilot pin + fluted override knob (mirrors on X for right side).
 */
function createPilotSolenoidHead(
  side: -1 | 1,
  blackMat: THREE.Material,
  darkMat: THREE.Material,
  alumMat: THREE.Material,
  steelMat: THREE.Material,
  coilMat: THREE.Material,
  chromeMat: THREE.Material,
  palette: ReturnType<typeof createMaterialPalette>,
  badgeLabel: string,
): PilotHeadHandle {
  const group = new THREE.Group();

  // Lower L-shaped black pilot manifold base housing (cut open at +Z)
  const backBase = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.96, 0.24), blackMat);
  backBase.position.set(0, -0.06, -0.34);
  backBase.castShadow = true;
  group.add(backBase);

  const botBase = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.18, 0.92), blackMat);
  botBase.position.set(0, -0.45, 0);
  botBase.castShadow = true;
  group.add(botBase);

  const outerBase = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.96, 0.92), blackMat);
  outerBase.position.set(side * 0.39, -0.06, 0);
  outerBase.castShadow = true;
  group.add(outerBase);

  // Inner brushed aluminum pilot duct block inside black pilot base
  const ductBack = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.7, 0.22), alumMat);
  ductBack.position.set(-side * 0.02, -0.06, -0.14);
  group.add(ductBack);

  const ductTop = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.16, 0.56), alumMat);
  ductTop.position.set(-side * 0.02, 0.22, -0.02);
  group.add(ductTop);

  const ductBot = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.16, 0.56), alumMat);
  ductBot.position.set(-side * 0.02, -0.28, -0.02);
  group.add(ductBot);

  // Signature cerulean blue pressurized pilot channel beneath manifold
  const pilotBlueMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.35,
    metalness: 0.12,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.15,
  });
  const blueDuct = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.09, 0.24), pilotBlueMat);
  blueDuct.position.set(-side * 0.22, 0.09, 0.02);
  group.add(blueDuct);

  // Horizontal stainless steel pilot pusher pin driving the valve spool end
  const pilotPin = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.64, 16), chromeMat);
  pilotPin.rotation.z = Math.PI / 2;
  pilotPin.position.set(-side * 0.2, -0.1, 0.02);
  pilotPin.castShadow = true;
  group.add(pilotPin);

  // Outer fluted black manual override knob on far end
  const knob = createFlutedOverrideKnob(blackMat, darkMat);
  knob.position.set(side * 0.55, -0.24, 0.02);
  group.add(knob);

  // Upper cutaway black solenoid coil cube sitting on pilot base
  const coilCubeY = 0.88;
  const cubeBack = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.94, 0.22), blackMat);
  cubeBack.position.set(0, coilCubeY, -0.32);
  cubeBack.castShadow = true;
  group.add(cubeBack);

  const cubeTop = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 0.86), blackMat);
  cubeTop.position.set(0, coilCubeY + 0.4, 0);
  cubeTop.castShadow = true;
  group.add(cubeTop);

  const cubeLeft = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.94, 0.86), blackMat);
  cubeLeft.position.set(-0.4, coilCubeY, 0);
  cubeLeft.castShadow = true;
  group.add(cubeLeft);

  const cubeRight = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.94, 0.86), blackMat);
  cubeRight.position.set(0.4, coilCubeY, 0);
  cubeRight.castShadow = true;
  group.add(cubeRight);

  // Cross-sectioned steel magnetic frame inside coil cube
  const magFrame = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.72, 0.16), steelMat);
  magFrame.position.set(0, coilCubeY - 0.02, -0.12);
  group.add(magFrame);

  // Cutaway enameled copper coil cheeks (left & right cross-section blocks)
  for (const sx of [-1, 1]) {
    const windingBlock = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.52, 0.42), coilMat);
    windingBlock.position.set(sx * 0.24, coilCubeY - 0.04, 0.02);
    windingBlock.castShadow = true;
    group.add(windingBlock);
  }

  // Thin red lead wire hint tucked above coil cheek
  const leadWire = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.03), palette.redPlastic);
  leadWire.position.set(-side * 0.18, coilCubeY + 0.28, 0.16);
  group.add(leadWire);

  // Central vertical pilot armature plunger inside coil bore
  const plunger = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.48, 20), chromeMat);
  plunger.position.set(0, coilCubeY - 0.28, 0.04);
  plunger.castShadow = true;
  group.add(plunger);

  // Small rubber pilot seat ring beneath plunger
  const pilotSeal = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.06, 16), darkMat);
  pilotSeal.position.set(0, coilCubeY - 0.5, 0.04);
  group.add(pilotSeal);

  // Top internal stainless helical return spring above plunger
  const topSpring = new THREE.Mesh(
    createHelixSpringGeometry(0.072, 0.34, 6, 0.016),
    chromeMat,
  );
  topSpring.position.set(0, coilCubeY + 0.12, 0.04);
  group.add(topSpring);

  // Top recessed chrome mounting screw
  const topScrew = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 14), chromeMat);
  topScrew.position.set(0, coilCubeY + 0.46, 0.0);
  group.add(topScrew);

  // DIN 43650 angled connector & hex cable gland extending inward above manifold
  const glandNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.46, 20), blackMat);
  glandNeck.rotation.z = Math.PI / 2;
  glandNeck.position.set(-side * 0.58, coilCubeY + 0.14, -0.06);
  glandNeck.castShadow = true;
  group.add(glandNeck);

  const glandNut = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.22, 6), darkMat);
  glandNut.rotation.z = Math.PI / 2;
  glandNut.position.set(-side * 0.86, coilCubeY + 0.14, -0.06);
  glandNut.castShadow = true;
  group.add(glandNut);

  // Yellow oval AC/DC coil badge on outer side wall
  const badgeTex = createCoilBadgeTexture(badgeLabel);
  if (badgeTex) {
    const badgeMat = new THREE.MeshBasicMaterial({
      map: badgeTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.24), badgeMat);
    badge.rotation.y = side * Math.PI * 0.5;
    badge.position.set(side * 0.468, coilCubeY - 0.18, 0.02);
    group.add(badge);
  }

  // Subtle amber magnetic flux glow when coil energized
  const fluxMat = palette.fluxGlow.clone();
  const flux = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.56, 18), fluxMat);
  flux.position.set(0, coilCubeY - 0.04, 0.02);
  group.add(flux);

  // Removable front door cover over the coil cutaway (slides forward when cutawayOpen -> 0)
  const frontDoorMat = blackMat.clone();
  (frontDoorMat as THREE.MeshStandardMaterial).transparent = true;
  (frontDoorMat as THREE.MeshStandardMaterial).opacity = 0;
  const frontDoor = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.94, 0.12), frontDoorMat);
  frontDoor.position.set(0, coilCubeY, 0.38);
  frontDoor.userData.baseZ = 0.38;
  group.add(frontDoor);

  return {
    group,
    frontDoor,
    plunger,
    topSpring,
    pilotPin,
    pilotBlueMat,
    fluxMat,
  };
}

/**
 * Builds the realistic machined cutaway 3D solenoid valve assembly for ALL directional valve types
 * (3/2, 4/2, 4/3, 5/2, 5/3 — single, double, center-closed, and manual override) based on the
 * user's reference 4/2 solenoid valve cutaway diagram.
 */
export function buildRealisticSolenoidValve(type: SolenoidValveType): CutawayAssembly {
  const cfg = VALVE_CONFIGS[type];
  const root = new THREE.Group();
  const scale = cfg.hasRightSolenoid ? 0.68 : 0.78;
  root.scale.setScalar(scale);
  root.position.set(cfg.hasRightSolenoid ? 0 : 0.22, -0.18, 0);

  const palette = createMaterialPalette();

  // Dedicated high-realism industrial materials matching the reference cutaway
  const alumTex = createBrushedAluminumTextures();
  const brushedAlumMat = new THREE.MeshStandardMaterial({
    color: alumTex.map ? 0xffffff : 0xd2d8df,
    ...(alumTex.map ? { map: alumTex.map } : {}),
    ...(alumTex.bumpMap ? { bumpMap: alumTex.bumpMap, bumpScale: 0.008 } : {}),
    roughness: 0.3,
    metalness: 0.82,
  });

  const coilTex = createVerticalCoilTextures();
  const copperCoilMat = new THREE.MeshStandardMaterial({
    color: coilTex.map ? 0xffffff : 0xc85b18,
    ...(coilTex.map ? { map: coilTex.map } : {}),
    ...(coilTex.bumpMap ? { bumpMap: coilTex.bumpMap, bumpScale: 0.024 } : {}),
    roughness: 0.26,
    metalness: 0.84,
  });

  const threadTex = createThreadTextures();
  const threadMat = new THREE.MeshStandardMaterial({
    color: threadTex.map ? 0xffffff : 0x94a3b8,
    ...(threadTex.map ? { map: threadTex.map } : {}),
    ...(threadTex.bumpMap ? { bumpMap: threadTex.bumpMap, bumpScale: 0.022 } : {}),
    roughness: 0.32,
    metalness: 0.86,
    side: THREE.DoubleSide,
  });

  const blackMoldMat = new THREE.MeshStandardMaterial({
    color: 0x1e2228,
    roughness: 0.48,
    metalness: 0.14,
  });
  const deepBlackMat = new THREE.MeshStandardMaterial({
    color: 0x121519,
    roughness: 0.72,
    metalness: 0.1,
  });
  const chromeSteelMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.16,
    metalness: 0.94,
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.38,
    metalness: 0.82,
  });
  const rubberOringMat = new THREE.MeshStandardMaterial({
    color: 0x14171c,
    roughness: 0.88,
    metalness: 0.04,
  });
  const manualGrayMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.44,
    metalness: 0.16,
  });

  // Color-coded internal flow gallery materials (orange-amber exhaust & sky-blue pressure)
  const galleryOrangeMat = new THREE.MeshStandardMaterial({
    color: 0xc25b24,
    roughness: 0.46,
    metalness: 0.18,
    emissive: 0xd97706,
    emissiveIntensity: 0.14,
  });
  const galleryBlueMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.42,
    metalness: 0.18,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.18,
  });
  const galleryCrimsonMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    roughness: 0.52,
    metalness: 0.12,
  });

  const bodyW = cfg.bodyW;
  const bodyH = 1.02;
  const bodyD = 0.96;

  // =========================================================================
  // 1. MACHINED BRUSHED-ALUMINUM MANIFOLD BODY (Cut open at +Z front)
  // =========================================================================
  const backWall = new THREE.Mesh(
    new THREE.BoxGeometry(bodyW, bodyH, 0.24),
    brushedAlumMat,
  );
  backWall.position.set(0, 0, -bodyD / 2 + 0.12);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  root.add(backWall);

  // Top & bottom aluminum decks with real CNC-slotted openings so threaded ports are genuinely hollow!
  const addSlottedDeck = (yCenter: number, ports: { x: number; label: string }[]) => {
    // Solid rear bridge strip behind port cavities
    const rearStrip = new THREE.Mesh(new THREE.BoxGeometry(bodyW, 0.3, 0.32), brushedAlumMat);
    rearStrip.position.set(0, yCenter, -bodyD / 2 + 0.16);
    rearStrip.castShadow = true;
    rearStrip.receiveShadow = true;
    root.add(rearStrip);

    // Front solid piers flanking each circular threaded port bore (radius 0.235)
    const boreR = 0.235;
    const sorted = [...ports].sort((a, b) => a.x - b.x);
    let cursor = -bodyW / 2;
    for (const p of sorted) {
      const segEnd = p.x - boreR;
      const segW = segEnd - cursor;
      if (segW > 0.02) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(segW, 0.3, 0.56), brushedAlumMat);
        pier.position.set(cursor + segW / 2, yCenter, 0.12);
        pier.castShadow = true;
        pier.receiveShadow = true;
        root.add(pier);
      }
      cursor = p.x + boreR;
    }
    const tailW = bodyW / 2 - cursor;
    if (tailW > 0.02) {
      const tailPier = new THREE.Mesh(new THREE.BoxGeometry(tailW, 0.3, 0.56), brushedAlumMat);
      tailPier.position.set(cursor + tailW / 2, yCenter, 0.12);
      tailPier.castShadow = true;
      tailPier.receiveShadow = true;
      root.add(tailPier);
    }
  };
  addSlottedDeck(bodyH / 2 - 0.15, cfg.topPorts);
  addSlottedDeck(-bodyH / 2 + 0.15, cfg.botPorts);

  // Dark anodized transition collar block on left side (and right if double solenoid)
  const collarSides: (-1 | 1)[] = cfg.hasRightSolenoid ? [-1, 1] : [-1];
  for (const sx of collarSides) {
    const collar = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, bodyH + 0.02, bodyD - 0.06),
      blackMoldMat,
    );
    collar.position.set(sx * (bodyW / 2 + 0.23), 0, -0.02);
    collar.castShadow = true;
    root.add(collar);

    // Chrome corner flange mounting bolt on collar
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 12), chromeSteelMat);
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(sx * (bodyW / 2 + 0.23), -0.34, bodyD / 2 - 0.03);
    root.add(bolt);
  }

  // Internal deep bore back shadow cavity + color-coded gallery chambers
  const chamberCavity = new THREE.Mesh(
    new THREE.BoxGeometry(bodyW - 0.06, 0.44, 0.42),
    galleryCrimsonMat,
  );
  chamberCavity.position.set(0, 0, -0.08);
  root.add(chamberCavity);

  // Individual color-coded flow chamber blocks that dynamically highlight active route
  const workChamberA = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.46, 0.38),
    galleryOrangeMat.clone(),
  );
  workChamberA.position.set(cfg.topPorts[0].x, 0.02, -0.02);
  root.add(workChamberA);

  const workChamberB = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.46, 0.38),
    galleryBlueMat.clone(),
  );
  workChamberB.position.set(
    cfg.topPorts.length > 1 ? cfg.topPorts[1].x : cfg.botPorts[cfg.botPorts.length - 1].x,
    0.02,
    -0.02,
  );
  root.add(workChamberB);

  // Bottom mounting bolt holes flanking P & R ports on front face
  for (const bx of [-bodyW / 2 + 0.24, bodyW / 2 - 0.24]) {
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.14, 16), deepBlackMat);
    hole.rotation.x = Math.PI / 2;
    hole.position.set(bx, -bodyH / 2 + 0.15, bodyD / 2 - 0.1);
    root.add(hole);
  }

  // =========================================================================
  // 2. THREADED TOP & BOTTOM PNEUMATIC PORTS (A, B, P, R, S)
  // =========================================================================
  for (const p of cfg.topPorts) {
    const port = createCutawayThreadedPort(threadMat, darkSteelMat, p.label, true);
    port.position.set(p.x, bodyH / 2 - 0.14, 0.06);
    root.add(port);
  }
  for (const p of cfg.botPorts) {
    const port = createCutawayThreadedPort(threadMat, darkSteelMat, p.label, false);
    port.position.set(p.x, -bodyH / 2 + 0.14, 0.06);
    root.add(port);
  }

  // Signature light-gray slotted manual override push/turn button atop left manifold shoulder
  const overrideBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.22, 18), manualGrayMat);
  overrideBtn.position.set(-bodyW / 2 + 0.1, bodyH / 2 + 0.09, -0.06);
  overrideBtn.castShadow = true;
  root.add(overrideBtn);
  const overrideSlot = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 0.22), deepBlackMat);
  overrideSlot.position.set(-bodyW / 2 + 0.1, bodyH / 2 + 0.19, -0.06);
  root.add(overrideSlot);

  // =========================================================================
  // 3. PRECISION STAINLESS STEEL SPOOL & BLACK O-RING SEALS
  // =========================================================================
  const spoolGroup = new THREE.Group();
  const spoolStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.095, bodyW + 0.92, 24),
    chromeSteelMat,
  );
  spoolStem.rotation.z = Math.PI / 2;
  spoolStem.castShadow = true;
  spoolGroup.add(spoolStem);

  for (const lx of cfg.landXs) {
    // Turned spool land disc
    const land = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.16, 28), chromeSteelMat);
    land.rotation.z = Math.PI / 2;
    land.position.x = lx;
    land.castShadow = true;
    spoolGroup.add(land);

    // Step bevel flange collars on each side of the rubber seal
    for (const sx of [-0.075, 0.075]) {
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.225, 0.025, 24), darkSteelMat);
      collar.rotation.z = Math.PI / 2;
      collar.position.x = lx + sx;
      spoolGroup.add(collar);
    }

    // Thick black elastomer O-ring seal seated snugly on groove
    const oRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.038, 12, 26), rubberOringMat);
    oRing.rotation.y = Math.PI / 2;
    oRing.position.x = lx;
    oRing.castShadow = true;
    spoolGroup.add(oRing);
  }
  root.add(spoolGroup);

  // =========================================================================
  // 4. LEFT ACTUATOR: CUTAWAY PILOT SOLENOID HEAD (OR MANUAL PLUNGER FOR 3/2)
  // =========================================================================
  let leftPilot: PilotHeadHandle | null = null;
  let manualKnob: THREE.Mesh | null = null;

  if (cfg.isManual) {
    const manualHead = new THREE.Group();
    manualHead.position.set(-bodyW / 2 - 0.72, 0, 0);

    const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.44, 22), brushedAlumMat);
    mount.rotation.z = Math.PI / 2;
    mount.castShadow = true;
    manualHead.add(mount);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.56, 18), chromeSteelMat);
    stem.rotation.z = Math.PI / 2;
    stem.position.x = -0.25;
    manualHead.add(stem);

    manualKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.27, 0.34, 24), palette.greenPlastic);
    manualKnob.rotation.z = Math.PI / 2;
    manualKnob.position.x = -0.52;
    manualKnob.castShadow = true;
    manualHead.add(manualKnob);

    root.add(manualHead);
  } else {
    leftPilot = createPilotSolenoidHead(
      -1,
      blackMoldMat,
      deepBlackMat,
      brushedAlumMat,
      darkSteelMat,
      copperCoilMat,
      chromeSteelMat,
      palette,
      'AC',
    );
    leftPilot.group.position.set(-bodyW / 2 - 0.92, 0, 0);
    root.add(leftPilot.group);
  }

  // =========================================================================
  // 5. RIGHT ACTUATOR: RETURN SPRING END CAP OR MIRRORED RIGHT SOLENOID HEAD
  // =========================================================================
  let rightPilot: PilotHeadHandle | null = null;
  let rightSpring: THREE.Mesh | null = null;
  let leftCenterSpring: THREE.Mesh | null = null;

  if (!cfg.hasRightSolenoid) {
    // Cutaway black molded right spring return end cap + visible heavy helical steel spring!
    const capGroup = new THREE.Group();
    capGroup.position.set(bodyW / 2 + 0.32, 0, 0);

    const capBack = new THREE.Mesh(new THREE.BoxGeometry(0.64, bodyH + 0.02, 0.24), blackMoldMat);
    capBack.position.set(0, 0, -0.34);
    capBack.castShadow = true;
    capGroup.add(capBack);

    const capTop = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.2, bodyD - 0.06), blackMoldMat);
    capTop.position.set(0, bodyH / 2 - 0.09, -0.02);
    capTop.castShadow = true;
    capGroup.add(capTop);

    const capBot = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.2, bodyD - 0.06), blackMoldMat);
    capBot.position.set(0, -bodyH / 2 + 0.09, -0.02);
    capBot.castShadow = true;
    capGroup.add(capBot);

    const capEnd = new THREE.Mesh(new THREE.BoxGeometry(0.18, bodyH + 0.02, bodyD - 0.06), blackMoldMat);
    capEnd.position.set(0.24, 0, -0.02);
    capEnd.castShadow = true;
    capGroup.add(capEnd);

    rightSpring = new THREE.Mesh(
      createHelixSpringGeometry(0.19, 0.56, 7, 0.028),
      chromeSteelMat,
    );
    rightSpring.rotation.z = Math.PI / 2;
    rightSpring.position.set(-0.08, 0, 0.02);
    rightSpring.castShadow = true;
    capGroup.add(rightSpring);

    root.add(capGroup);
  } else {
    rightPilot = createPilotSolenoidHead(
      1,
      blackMoldMat,
      deepBlackMat,
      brushedAlumMat,
      darkSteelMat,
      copperCoilMat,
      chromeSteelMat,
      palette,
      'AC',
    );
    rightPilot.group.position.set(bodyW / 2 + 0.92, 0, 0);
    root.add(rightPilot.group);

    if (cfg.isCenter3Pos) {
      rightSpring = new THREE.Mesh(
        createHelixSpringGeometry(0.17, 0.36, 5, 0.024),
        chromeSteelMat,
      );
      rightSpring.rotation.z = Math.PI / 2;
      rightSpring.position.set(bodyW / 2 + 0.24, 0, 0.02);
      root.add(rightSpring);

      leftCenterSpring = new THREE.Mesh(
        createHelixSpringGeometry(0.17, 0.36, 5, 0.024),
        chromeSteelMat,
      );
      leftCenterSpring.rotation.z = Math.PI / 2;
      leftCenterSpring.position.set(-bodyW / 2 - 0.24, 0, 0.02);
      root.add(leftCenterSpring);
    }
  }

  // =========================================================================
  // 6. REMOVABLE FRONT BRUSHED-ALUMINUM COVER PLATE (Cutaway 0 = closed, 1 = open)
  // =========================================================================
  const frontCoverMat = brushedAlumMat.clone();
  frontCoverMat.transparent = true;
  frontCoverMat.opacity = 0;
  const frontCover = new THREE.Mesh(
    new THREE.BoxGeometry(bodyW, bodyH, 0.14),
    frontCoverMat,
  );
  frontCover.position.set(0, 0, bodyD / 2 - 0.05);
  root.add(frontCover);

  // Live air flow particle beads through real working/exhaust port routes
  const pX = cfg.botPorts[cfg.ports === 5 ? 1 : 0].x;
  const rX = cfg.botPorts[cfg.botPorts.length - 1].x;
  const aX = cfg.topPorts[0].x;
  const bX = cfg.topPorts.length > 1 ? cfg.topPorts[1].x : aX;

  const trackActiveSupply = createBeadTrack(
    root,
    5,
    new THREE.Vector3(pX, -0.58, 0.28),
    new THREE.Vector3(aX, 0.58, 0.28),
    0x38bdf8,
    0.04,
  );
  const trackIdleSupply = createBeadTrack(
    root,
    5,
    cfg.ports === 3
      ? new THREE.Vector3(aX, 0.58, 0.28)
      : new THREE.Vector3(pX, -0.58, 0.28),
    cfg.ports === 3
      ? new THREE.Vector3(rX, -0.58, 0.28)
      : new THREE.Vector3(bX, 0.58, 0.28),
    0x7dd3fc,
    0.04,
  );

  const workMatA = workChamberA.material as THREE.MeshStandardMaterial;
  const workMatB = workChamberB.material as THREE.MeshStandardMaterial;

  // Motion state
  let spoolShift = cfg.isCenter3Pos ? 0 : -1;

  return {
    root,
    palette,
    update: (dt, elapsed, state) => {
      // Smoothly slide & fade front cutaway cover panels so 0 = sealed exterior, 1 = full cutaway
      const open = state.cutawayOpen;
      frontCover.position.z = THREE.MathUtils.damp(
        frontCover.position.z,
        bodyD / 2 - 0.05 + open * 0.72,
        8,
        dt,
      );
      frontCoverMat.opacity = THREE.MathUtils.damp(
        frontCoverMat.opacity,
        open < 0.85 ? (1 - open) * 0.96 : 0,
        8,
        dt,
      );
      frontCover.visible = frontCoverMat.opacity > 0.03;

      const animatePilotDoor = (pilot: PilotHeadHandle | null) => {
        if (!pilot) return;
        const m = pilot.frontDoor.material as THREE.MeshStandardMaterial;
        const baseZ = Number(pilot.frontDoor.userData.baseZ ?? 0.38);
        pilot.frontDoor.position.z = THREE.MathUtils.damp(
          pilot.frontDoor.position.z,
          baseZ + open * 0.56,
          8,
          dt,
        );
        m.opacity = THREE.MathUtils.damp(m.opacity, open < 0.85 ? (1 - open) * 0.96 : 0, 8, dt);
        pilot.frontDoor.visible = m.opacity > 0.03;
      };
      animatePilotDoor(leftPilot);
      animatePilotDoor(rightPilot);

      // Spool direction logic faithful to 3/2, 4/2, 4/3, 5/2-single, 5/2-double, 5/3
      let target = spoolShift;
      if (cfg.isCenter3Pos) {
        if (state.primaryActive && !state.secondaryActive) target = 1;
        else if (state.secondaryActive && !state.primaryActive) target = -1;
        else target = 0;
      } else if (type === 'valve_52_double') {
        if (state.primaryActive && !state.secondaryActive) target = 1;
        else if (state.secondaryActive && !state.primaryActive) target = -1;
      } else {
        target = state.primaryActive ? 1 : -1;
      }

      spoolShift = THREE.MathUtils.damp(spoolShift, target, 10, dt);
      spoolGroup.position.x = spoolShift * 0.22;

      // Left manual knob or pilot solenoid kinematics
      if (manualKnob) {
        manualKnob.position.x = THREE.MathUtils.damp(
          manualKnob.position.x,
          state.primaryActive ? -0.34 : -0.52,
          12,
          dt,
        );
      }
      if (leftPilot) {
        const activeL = state.primaryActive;
        leftPilot.plunger.position.y = THREE.MathUtils.damp(
          leftPilot.plunger.position.y,
          activeL ? 0.72 : 0.6,
          14,
          dt,
        );
        leftPilot.topSpring.scale.y = THREE.MathUtils.damp(
          leftPilot.topSpring.scale.y,
          activeL ? 0.68 : 1.0,
          14,
          dt,
        );
        leftPilot.pilotPin.position.x = THREE.MathUtils.damp(
          leftPilot.pilotPin.position.x,
          0.2 + spoolShift * 0.16,
          12,
          dt,
        );
        leftPilot.fluxMat.opacity = THREE.MathUtils.damp(
          leftPilot.fluxMat.opacity,
          activeL ? 0.34 : 0,
          10,
          dt,
        );
        leftPilot.pilotBlueMat.emissiveIntensity = THREE.MathUtils.damp(
          leftPilot.pilotBlueMat.emissiveIntensity,
          activeL ? 0.72 : 0.08,
          10,
          dt,
        );
      }

      if (rightPilot) {
        const activeR = state.secondaryActive;
        rightPilot.plunger.position.y = THREE.MathUtils.damp(
          rightPilot.plunger.position.y,
          activeR ? 0.72 : 0.6,
          14,
          dt,
        );
        rightPilot.topSpring.scale.y = THREE.MathUtils.damp(
          rightPilot.topSpring.scale.y,
          activeR ? 0.68 : 1.0,
          14,
          dt,
        );
        rightPilot.pilotPin.position.x = THREE.MathUtils.damp(
          rightPilot.pilotPin.position.x,
          -0.2 + spoolShift * 0.16,
          12,
          dt,
        );
        rightPilot.fluxMat.opacity = THREE.MathUtils.damp(
          rightPilot.fluxMat.opacity,
          activeR ? 0.34 : 0,
          10,
          dt,
        );
        rightPilot.pilotBlueMat.emissiveIntensity = THREE.MathUtils.damp(
          rightPilot.pilotBlueMat.emissiveIntensity,
          activeR ? 0.72 : 0.08,
          10,
          dt,
        );
      }

      if (rightSpring) {
        rightSpring.scale.y = 1 - spoolShift * 0.28;
      }
      if (leftCenterSpring) {
        leftCenterSpring.scale.y = 1 + spoolShift * 0.28;
      }

      // Highlight internal orange/blue chambers following active pneumatic path
      const rightOpen = spoolShift > 0.25;
      const leftOpen = spoolShift < -0.25;

      workMatA.emissiveIntensity = THREE.MathUtils.damp(
        workMatA.emissiveIntensity,
        rightOpen ? 0.48 : 0.08,
        8,
        dt,
      );
      workMatB.emissiveIntensity = THREE.MathUtils.damp(
        workMatB.emissiveIntensity,
        leftOpen ? 0.52 : 0.08,
        8,
        dt,
      );

      updateBeadTrack(trackActiveSupply, rightOpen, 1.55, elapsed, dt);
      updateBeadTrack(trackIdleSupply, leftOpen, 1.55, elapsed, dt);
    },
  };
}
