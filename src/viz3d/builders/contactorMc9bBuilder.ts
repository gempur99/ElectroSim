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
 * Procedural silkscreen texture for the MC-9b light-gray front faceplate.
 */
function createFaceplateTexture(): THREE.CanvasTexture | null {
  const canvas = makeCanvas(512, 640);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Molded light gray thermoplastic base
  const bgGrad = ctx.createLinearGradient(0, 0, 512, 640);
  bgGrad.addColorStop(0, '#eef0f3');
  bgGrad.addColorStop(0.5, '#e2e6eb');
  bgGrad.addColorStop(1, '#d8dde3');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 512, 640);

  // Subtle plastic micro-grain
  ctx.fillStyle = 'rgba(15,23,42,0.018)';
  for (let i = 0; i < 2400; i += 1) {
    const x = (i * 97) % 512;
    const y = (i * 193) % 640;
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle molded panel border
  ctx.strokeStyle = 'rgba(100,116,139,0.28)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 492, 620);

  // Top terminal divider lines
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(28, 128, 456, 2);
  ctx.fillRect(28, 512, 456, 2);

  // Top phase labels aligned 1:1 with the 3 main pole bores [-0.56, -0.18, 0.20]
  ctx.fillStyle = '#334155';
  ctx.font = '700 21px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('R/1/L1', 81, 146);
  ctx.fillText('S/3/L2', 200, 146);
  ctx.fillText('T/5/L3', 318, 146);

  // Model marking (aligned clearly above actuator window)
  ctx.fillStyle = '#475569';
  ctx.font = '700 30px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('MC-9b', 42, 198);

  ctx.fillStyle = '#64748b';
  ctx.font = '600 17px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('ElektroSim', 42, 222);

  // Right-side auxiliary terminal markings
  ctx.textAlign = 'center';
  ctx.fillStyle = '#334155';
  ctx.font = '700 22px "IBM Plex Mono", monospace';
  ctx.fillText('43', 416, 224);
  ctx.fillText('31', 416, 256);
  ctx.fillText('32', 416, 396);
  ctx.fillText('44', 416, 428);

  ctx.fillStyle = '#64748b';
  ctx.font = '600 16px "IBM Plex Mono", monospace';
  ctx.fillText('NO', 462, 224);
  ctx.fillText('NC', 462, 256);
  ctx.fillText('NC', 462, 396);
  ctx.fillText('NO', 462, 428);

  // Small rectangular IEC contact slots
  ctx.fillStyle = '#475569';
  ctx.fillRect(420, 290, 32, 10);
  ctx.fillRect(420, 344, 32, 10);

  // IEC equivalent legend on left bottom
  ctx.textAlign = 'left';
  ctx.fillStyle = '#64748b';
  ctx.font = '600 14px "IBM Plex Mono", monospace';
  ctx.fillText('AC-3 9A · 220V AC', 42, 456);

  // Bottom terminal labels aligned 1:1 with bottom bores
  ctx.fillStyle = '#334155';
  ctx.font = '700 21px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('U/2/T1', 81, 502);
  ctx.fillText('V/4/T2', 200, 502);
  ctx.fillText('W/6/T3', 318, 502);

  // Soft AO ring shadow around the 4 top & 4 bottom terminal holes
  const holePxXs = [81, 200, 318, 437];
  for (const hx of holePxXs) {
    for (const hy of [66, 574]) {
      const grad = ctx.createRadialGradient(hx, hy, 26, hx, hy, 48);
      grad.addColorStop(0, 'rgba(15,23,42,0.52)');
      grad.addColorStop(0.65, 'rgba(15,23,42,0.2)');
      grad.addColorStop(1, 'rgba(15,23,42,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(hx, hy, 48, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Central dark recessed pocket backdrop
  ctx.fillStyle = '#2e343c';
  ctx.fillRect(108, 250, 240, 152);
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 4;
  ctx.strokeRect(108, 250, 240, 152);

  return finalizeColorTexture(canvas);
}

/**
 * Procedural side technical nameplate sticker (matching MC-9b side label).
 */
function createNameplateTexture(): THREE.CanvasTexture | null {
  const canvas = makeCanvas(280, 420);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 280, 420);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 264, 404);

  // Top header bar
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(14, 14, 252, 46);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MC-9b', 140, 46);

  // Specs table
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 74, 240, 130);
  ctx.beginPath();
  ctx.moveTo(20, 106);
  ctx.lineTo(260, 106);
  ctx.moveTo(20, 138);
  ctx.lineTo(260, 138);
  ctx.moveTo(20, 170);
  ctx.lineTo(260, 170);
  ctx.moveTo(96, 74);
  ctx.lineTo(96, 204);
  ctx.moveTo(182, 74);
  ctx.lineTo(182, 204);
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = '700 14px "IBM Plex Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('Ue (V)', 28, 95);
  ctx.fillText('220V', 28, 128);
  ctx.fillText('400V', 28, 160);
  ctx.fillText('690V', 28, 192);

  ctx.fillText('AC-3', 106, 95);
  ctx.fillText('2.2kW', 106, 128);
  ctx.fillText('4.0kW', 106, 160);
  ctx.fillText('5.5kW', 106, 192);

  ctx.fillText('Ie (A)', 192, 95);
  ctx.fillText('11 A', 192, 128);
  ctx.fillText('9 A', 192, 160);
  ctx.fillText('7 A', 192, 192);

  // Compliance marks
  ctx.textAlign = 'center';
  ctx.font = '700 38px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#0f172a';
  ctx.fillText('CE', 76, 266);

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(160, 252, 24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('UL', 160, 259);

  ctx.strokeRect(202, 232, 46, 38);
  ctx.font = '700 16px "IBM Plex Mono", monospace';
  ctx.fillText('IEC', 225, 257);

  // Coil & frequency strip
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(20, 294, 240, 2);
  ctx.textAlign = 'left';
  ctx.font = '700 16px "IBM Plex Mono", monospace';
  ctx.fillText('COIL : 220V AC', 28, 324);
  ctx.fillText('FREQ : 50/60 Hz', 28, 350);
  ctx.fillText('Ui   : 690V / 6kV', 28, 376);
  ctx.fillStyle = '#475569';
  ctx.font = '600 13px "IBM Plex Mono", monospace';
  ctx.fillText('IEC/EN 60947-4-1', 28, 400);

  return finalizeColorTexture(canvas);
}

/**
 * Paired albedo + bump textures for tightly wound enameled copper coil wire.
 */
function createCoilWindingTextures(): {
  map: THREE.CanvasTexture | null;
  bumpMap: THREE.CanvasTexture | null;
} {
  const colorCanvas = makeCanvas(256, 256);
  const bumpCanvas = makeCanvas(256, 256);
  if (!colorCanvas || !bumpCanvas) return { map: null, bumpMap: null };

  const cCtx = colorCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');
  if (!cCtx || !bCtx) return { map: null, bumpMap: null };

  const turns = 42;
  const turnH = 256 / turns;

  for (let i = 0; i < turns; i += 1) {
    const y0 = i * turnH;
    const toneJitter = ((i * 37) % 15) - 7;

    const grad = cCtx.createLinearGradient(0, y0, 0, y0 + turnH);
    grad.addColorStop(0.0, '#4f1e09');
    grad.addColorStop(0.2, `rgb(${182 + toneJitter}, ${82 + Math.round(toneJitter * 0.5)}, 26)`);
    grad.addColorStop(0.48, `rgb(${245 + Math.round(toneJitter * 0.4)}, ${134 + toneJitter}, 56)`);
    grad.addColorStop(0.75, `rgb(${176 + toneJitter}, ${74 + Math.round(toneJitter * 0.5)}, 22)`);
    grad.addColorStop(1.0, '#3e1606');
    cCtx.fillStyle = grad;
    cCtx.fillRect(0, y0, 256, turnH + 0.5);

    const bGrad = bCtx.createLinearGradient(0, y0, 0, y0 + turnH);
    bGrad.addColorStop(0.0, '#111111');
    bGrad.addColorStop(0.5, '#f2f2f2');
    bGrad.addColorStop(1.0, '#111111');
    bCtx.fillStyle = bGrad;
    bCtx.fillRect(0, y0, 256, turnH + 0.5);
  }

  return {
    map: finalizeColorTexture(colorCanvas),
    bumpMap: finalizeDataTexture(bumpCanvas),
  };
}

/**
 * Stacked laminated silicon-steel texture for magnetic E-I core.
 */
function createLaminationTextures(): {
  map: THREE.CanvasTexture | null;
  bumpMap: THREE.CanvasTexture | null;
} {
  const cCanvas = makeCanvas(128, 256);
  const bCanvas = makeCanvas(128, 256);
  if (!cCanvas || !bCanvas) return { map: null, bumpMap: null };

  const cCtx = cCanvas.getContext('2d');
  const bCtx = bCanvas.getContext('2d');
  if (!cCtx || !bCtx) return { map: null, bumpMap: null };

  const sheets = 36;
  const h = 256 / sheets;
  for (let i = 0; i < sheets; i += 1) {
    const shade = 112 + ((i * 29) % 44);
    cCtx.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade + 10})`;
    cCtx.fillRect(0, i * h, 128, h - 1.2);
    cCtx.fillStyle = '#334155';
    cCtx.fillRect(0, i * h + h - 1.2, 128, 1.2);

    bCtx.fillStyle = '#d8d8d8';
    bCtx.fillRect(0, i * h, 128, h - 1.2);
    bCtx.fillStyle = '#242424';
    bCtx.fillRect(0, i * h + h - 1.2, 128, 1.2);
  }

  return {
    map: finalizeColorTexture(cCanvas),
    bumpMap: finalizeDataTexture(bCanvas),
  };
}

/**
 * Builds one realistic zinc-plated saddle-clamp terminal with cross-head Phillips screw.
 */
function createSaddleClampTerminal(
  zincMat: THREE.Material,
  darkSlotMat: THREE.Material,
  screwMat: THREE.Material,
  invertY: boolean,
): THREE.Group {
  const g = new THREE.Group();

  // Back plate / strap
  const strapBack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.045), zincMat);
  strapBack.position.set(0, 0, -0.09);
  strapBack.castShadow = true;
  g.add(strapBack);

  // Curved-feel U-cage top & bottom lips
  const lipTop = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.2), zincMat);
  lipTop.position.set(0, 0.12, 0.0);
  g.add(lipTop);

  const lipBot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.2), zincMat);
  lipBot.position.set(0, -0.12, 0.0);
  g.add(lipBot);

  // Front saddle clamp plate
  const frontClamp = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.04), zincMat);
  frontClamp.position.set(0, invertY ? -0.01 : 0.01, 0.08);
  g.add(frontClamp);

  // Side guide tabs
  for (const s of [-1, 1]) {
    const tab = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.22, 0.14), zincMat);
    tab.position.set(s * 0.106, 0, 0.01);
    g.add(tab);
  }

  // Washer under screw head
  const washer = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.025, 20), screwMat);
  washer.rotation.x = Math.PI / 2;
  washer.position.set(0, 0, 0.106);
  g.add(washer);

  // Round slotted Phillips screw head facing front (+Z)
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.105, 0.075, 22), screwMat);
  head.rotation.x = Math.PI / 2;
  head.position.set(0, 0, 0.14);
  head.castShadow = true;
  g.add(head);

  // Machined Phillips cross recess on screw face
  const slotH = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.026, 0.024), darkSlotMat);
  slotH.position.set(0, 0, 0.174);
  g.add(slotH);

  const slotV = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.125, 0.024), darkSlotMat);
  slotV.position.set(0, 0, 0.174);
  g.add(slotV);

  return g;
}

/**
 * Builds molded white/light-gray 4-bore terminal cover shroud (top or bottom).
 */
function createTerminalCover(
  bodyMat: THREE.Material,
  darkRecessMat: THREE.Material,
  holeXs: number[],
  isTop: boolean,
): THREE.Group {
  const g = new THREE.Group();
  const w = 1.66;
  const h = 0.34;
  const d = 0.56;

  // Extruded front face with 4 genuine circular bores (matches MC-9b cover)
  const shape = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  const r = 0.04;
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  for (const hx of holeXs) {
    const hole = new THREE.Path();
    hole.absarc(hx, 0, 0.105, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }

  const frontGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelSize: 0.015,
    bevelThickness: 0.015,
    bevelSegments: 2,
    curveSegments: 18,
  });
  frontGeo.translate(0, 0, d / 2 - 0.12);
  const frontMesh = new THREE.Mesh(frontGeo, bodyMat);
  frontMesh.castShadow = true;
  frontMesh.receiveShadow = true;
  g.add(frontMesh);

  // Dark inner throat collars inside each bore
  for (const hx of holeXs) {
    const throat = new THREE.Mesh(new THREE.CylinderGeometry(0.102, 0.102, 0.16, 18, 1, true), darkRecessMat);
    throat.rotation.x = Math.PI / 2;
    throat.position.set(hx, 0, d / 2 - 0.09);
    g.add(throat);
  }

  // Outer protective phase ribs / barrier fins extending backward
  const barrierXs = [-0.81, -0.41, -0.01, 0.39, 0.81];
  for (const bx of barrierXs) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.04, h + 0.04, d), bodyMat);
    fin.position.set(bx, isTop ? 0.02 : -0.02, 0);
    fin.castShadow = true;
    g.add(fin);
  }

  // Rear top/bottom skirt ledge
  const ledge = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d - 0.08), bodyMat);
  ledge.position.set(0, isTop ? hh - 0.02 : -hh + 0.02, -0.04);
  ledge.castShadow = true;
  g.add(ledge);

  return g;
}

/**
 * Builds the realistic orange H-shaped actuator indicator flag characteristic of MC-9b contactors.
 */
function createOrangeHActuator(mat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.36, 0.19), mat);
    leg.position.set(s * 0.13, 0, 0);
    leg.castShadow = true;
    g.add(leg);
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.13, 0.18), mat);
  bridge.castShadow = true;
  g.add(bridge);

  // Inner grip recess strips
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.205), mat);
  grip.position.set(-0.13, 0, 0);
  g.add(grip);

  return g;
}

/**
 * Builds realistic multi-part 3D exploded / cutaway model of an MC-9b 3-Phase Magnetic Contactor.
 */
export function buildContactorMc9b(): CutawayAssembly {
  const root = new THREE.Group();
  // Slight scale & vertical offset so full 100% exploded stack hovers cleanly over the pedestal
  root.scale.setScalar(0.84);
  root.position.set(0, 0.16, 0);

  const palette = createMaterialPalette();

  // Dedicated high-realism industrial materials for MC-9b
  const lightGrayPlastic = new THREE.MeshStandardMaterial({
    color: 0xe6eaef,
    roughness: 0.42,
    metalness: 0.04,
  });
  const darkGraphite = new THREE.MeshStandardMaterial({
    color: 0x3b424c,
    roughness: 0.56,
    metalness: 0.08,
  });
  const deepSlate = new THREE.MeshStandardMaterial({
    color: 0x252b33,
    roughness: 0.68,
    metalness: 0.08,
  });
  const orangeActuator = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    roughness: 0.32,
    metalness: 0.04,
  });
  const bobbinCream = new THREE.MeshStandardMaterial({
    color: 0xefe9d8,
    roughness: 0.48,
    metalness: 0.03,
  });
  const zincSteel = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.26,
    metalness: 0.88,
  });
  const chromeScrew = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.18,
    metalness: 0.94,
  });
  const silverTip = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.16,
    metalness: 0.95,
  });
  const copperBridge = new THREE.MeshStandardMaterial({
    color: 0xc97b36,
    roughness: 0.28,
    metalness: 0.86,
  });

  const coilTex = createCoilWindingTextures();
  const enameledCoilMat = new THREE.MeshStandardMaterial({
    color: coilTex.map ? 0xffffff : 0xc85b18,
    ...(coilTex.map ? { map: coilTex.map } : {}),
    ...(coilTex.bumpMap ? { bumpMap: coilTex.bumpMap, bumpScale: 0.025 } : {}),
    roughness: 0.28,
    metalness: 0.82,
  });

  const lamTex = createLaminationTextures();
  const coreSteelMat = new THREE.MeshStandardMaterial({
    color: lamTex.map ? 0xffffff : 0x64748b,
    ...(lamTex.map ? { map: lamTex.map } : {}),
    ...(lamTex.bumpMap ? { bumpMap: lamTex.bumpMap, bumpScale: 0.015 } : {}),
    roughness: 0.38,
    metalness: 0.8,
  });

  const faceplateTex = createFaceplateTexture();
  const faceplateDecalMat = new THREE.MeshStandardMaterial({
    color: faceplateTex ? 0xffffff : 0xe6eaef,
    ...(faceplateTex ? { map: faceplateTex } : {}),
    roughness: 0.44,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const nameplateTex = createNameplateTexture();
  const nameplateMat = new THREE.MeshStandardMaterial({
    color: nameplateTex ? 0xffffff : 0xf8fafc,
    ...(nameplateTex ? { map: nameplateTex } : {}),
    roughness: 0.5,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const fluxMat = palette.fluxGlow.clone();
  const arcMat = palette.arcGlow.clone();
  const guideMat = new THREE.LineDashedMaterial({
    color: 0x475569,
    dashSize: 0.06,
    gapSize: 0.05,
    transparent: true,
    opacity: 0,
  });

  // 4 aligned pole X coordinates: L1/T1, L2/T2, L3/T3 + Right Aux (43-44 NO / 31-32 NC)
  const poleXs = [-0.56, -0.18, 0.2, 0.58];
  const mainXs = [-0.56, -0.18, 0.2];
  const auxX = 0.58;

  // =========================================================================
  // LAYER 1: FRONT PANEL / COVER DEPAN
  // =========================================================================
  const frontPanelGroup = new THREE.Group();
  frontPanelGroup.position.set(0, 0, 0.62);

  // Outer molded frame with central rectangular window for orange H-actuator
  const fpShape = new THREE.Shape();
  const fw = 0.82;
  const fh = 1.02;
  fpShape.moveTo(-fw + 0.06, -fh);
  fpShape.lineTo(fw - 0.06, -fh);
  fpShape.quadraticCurveTo(fw, -fh, fw, -fh + 0.06);
  fpShape.lineTo(fw, fh - 0.06);
  fpShape.quadraticCurveTo(fw, fh, fw - 0.06, fh);
  fpShape.lineTo(-fw + 0.06, fh);
  fpShape.quadraticCurveTo(-fw, fh, -fw, fh - 0.06);
  fpShape.lineTo(-fw, -fh + 0.06);
  fpShape.quadraticCurveTo(-fw, -fh, -fw + 0.06, -fh);

  // Center actuator pocket hole
  const win = new THREE.Path();
  win.moveTo(-0.32, -0.26);
  win.lineTo(0.14, -0.26);
  win.lineTo(0.14, 0.24);
  win.lineTo(-0.32, 0.24);
  win.closePath();
  fpShape.holes.push(win);

  // Terminal access holes (top & bottom rows of 3 main + 1 aux bore)
  for (const hx of poleXs) {
    for (const hy of [0.81, -0.81]) {
      const h = new THREE.Path();
      h.absarc(hx, hy, 0.095, 0, Math.PI * 2, true);
      fpShape.holes.push(h);
    }
  }

  const fpGeo = new THREE.ExtrudeGeometry(fpShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelSize: 0.018,
    bevelThickness: 0.018,
    bevelSegments: 2,
    curveSegments: 16,
  });
  fpGeo.translate(0, 0, -0.07);
  const fpBody = new THREE.Mesh(fpGeo, lightGrayPlastic);
  fpBody.castShadow = true;
  fpBody.receiveShadow = true;
  frontPanelGroup.add(fpBody);

  // Single seamless silkscreen front overlay sharing the exact hollow bores & actuator window
  const decalGeo = new THREE.ShapeGeometry(fpShape, 16);
  const posAttr = decalGeo.attributes.position as THREE.BufferAttribute;
  const uvAttr = decalGeo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i += 1) {
    const px = posAttr.getX(i);
    const py = posAttr.getY(i);
    uvAttr.setXY(i, (px + fw) / (fw * 2), (py + fh) / (fh * 2));
  }
  uvAttr.needsUpdate = true;
  const decalMesh = new THREE.Mesh(decalGeo, faceplateDecalMat);
  decalMesh.position.z = 0.089;
  frontPanelGroup.add(decalMesh);

  // Dark gray bezel collar framing the actuator window (matches MC-9b dark gray nose)
  const collarTop = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.12), darkGraphite);
  collarTop.position.set(-0.09, 0.28, 0.1);
  frontPanelGroup.add(collarTop);
  const collarBot = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.2, 0.22), darkGraphite);
  collarBot.position.set(-0.09, -0.29, 0.15);
  collarBot.castShadow = true;
  frontPanelGroup.add(collarBot);
  for (const sx of [-0.36, 0.18]) {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.13), darkGraphite);
    cheek.position.set(sx, -0.02, 0.105);
    frontPanelGroup.add(cheek);
  }
  root.add(frontPanelGroup);

  // =========================================================================
  // LAYER 2: TOP & BOTTOM TERMINAL COVERS + SADDLE-CLAMP TERMINALS
  // =========================================================================
  const topCoverGroup = createTerminalCover(lightGrayPlastic, deepSlate, poleXs, true);
  topCoverGroup.position.set(0, 0.85, 0.14);
  root.add(topCoverGroup);

  const botCoverGroup = createTerminalCover(lightGrayPlastic, deepSlate, poleXs, false);
  botCoverGroup.position.set(0, -0.85, 0.14);
  root.add(botCoverGroup);

  const topClampsGroup = new THREE.Group();
  topClampsGroup.position.set(0, 0.61, 0.14);
  const botClampsGroup = new THREE.Group();
  botClampsGroup.position.set(0, -0.61, 0.14);

  for (const hx of poleXs) {
    const tc = createSaddleClampTerminal(zincSteel, deepSlate, chromeScrew, false);
    tc.position.set(hx, 0, 0);
    topClampsGroup.add(tc);

    const bc = createSaddleClampTerminal(zincSteel, deepSlate, chromeScrew, true);
    bc.position.set(hx, 0, 0);
    botClampsGroup.add(bc);
  }
  root.add(topClampsGroup);
  root.add(botClampsGroup);

  // Dashed CAD explosion guide lines linking terminals <-> covers
  const guideLinesGroup = new THREE.Group();
  const guideVerts: number[] = [];
  for (const hx of poleXs) {
    guideVerts.push(hx, 0.48, 0.14, hx, 1.48, 0.14);
    guideVerts.push(hx, -0.48, 0.14, hx, -1.48, 0.14);
  }
  const guideGeo = new THREE.BufferGeometry();
  guideGeo.setAttribute('position', new THREE.Float32BufferAttribute(guideVerts, 3));
  const guideLines = new THREE.LineSegments(guideGeo, guideMat);
  guideLines.computeLineDistances();
  guideLinesGroup.add(guideLines);
  root.add(guideLinesGroup);

  // =========================================================================
  // LAYER 3: INNER CONTACT CARRIER, 3 MAIN POLES, AUX NO/NC & ORANGE ACTUATOR
  // =========================================================================
  const contactModuleGroup = new THREE.Group();
  contactModuleGroup.position.set(0, 0, 0.14);

  // Dark graphite molded arc-chamber body (stationary inside module)
  const chamberCore = new THREE.Mesh(new THREE.BoxGeometry(1.52, 1.06, 0.48), darkGraphite);
  chamberCore.position.set(0, 0, -0.05);
  chamberCore.castShadow = true;
  chamberCore.receiveShadow = true;
  contactModuleGroup.add(chamberCore);

  // Vertical insulated arc-chute barrier ribs between the 3 main poles and aux block
  for (const bx of [-0.74, -0.37, 0.01, 0.39, 0.74]) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.18, 0.56), darkGraphite);
    rib.position.set(bx, 0, 0.02);
    rib.castShadow = true;
    contactModuleGroup.add(rib);
  }

  // Side recessed mounting vents on left wall of contact chamber
  for (const vy of [-0.3, -0.08, 0.14, 0.36]) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.28), deepSlate);
    slot.position.set(-0.77, vy, 0.02);
    contactModuleGroup.add(slot);
  }

  // Stationary copper/silver contact pads (top + bottom per main pole)
  // Front contact face sits at local z = +0.205
  for (const px of mainXs) {
    for (const sy of [1, -1]) {
      const bus = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.05), copperBridge);
      bus.position.set(px, sy * 0.34, 0.14);
      contactModuleGroup.add(bus);

      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.12, 0.05), silverTip);
      pad.position.set(px, sy * 0.22, 0.18);
      contactModuleGroup.add(pad);
    }
  }

  // Stationary aux pads (right side: top NC 31-32 / 21-22, bottom NO 43-44 / 13-14)
  // Upper aux NC fixed pad sits FORWARD (back face = +0.325) so carrier rests closed at idle!
  const auxNcPadTop = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.05), silverTip);
  auxNcPadTop.position.set(auxX, 0.26, 0.35);
  contactModuleGroup.add(auxNcPadTop);
  const auxNcBus = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.05), copperBridge);
  auxNcBus.position.set(auxX, 0.38, 0.33);
  contactModuleGroup.add(auxNcBus);

  // Lower aux NO fixed pad sits BACK (front face = +0.205) so carrier closes when pulled inward!
  const auxNoPadBot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.05), silverTip);
  auxNoPadBot.position.set(auxX, -0.26, 0.18);
  contactModuleGroup.add(auxNoPadBot);
  const auxNoBus = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.05), copperBridge);
  auxNoBus.position.set(auxX, -0.38, 0.15);
  contactModuleGroup.add(auxNoBus);

  // Moving contact bridge carrier (idle z = +0.09 -> energized pulled inward z = -0.025)
  const movingCarrier = new THREE.Group();
  movingCarrier.position.set(0, 0, 0.09);

  // Molded carrier frame linking all 3 main bridges + aux block + front orange H-flag
  const carrierSpine = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.26, 0.14), deepSlate);
  carrierSpine.position.set(0, 0, 0.3);
  carrierSpine.castShadow = true;
  movingCarrier.add(carrierSpine);

  // Neck connecting spine cleanly forward to orange H-flag protruding through faceplate window
  const actuatorStem = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.18), deepSlate);
  actuatorStem.position.set(-0.09, -0.01, 0.39);
  movingCarrier.add(actuatorStem);

  // Characteristic orange H-shaped actuator indicator protruding out front!
  const orangeH = createOrangeHActuator(orangeActuator);
  orangeH.position.set(-0.09, -0.01, 0.48);
  movingCarrier.add(orangeH);

  // 3 Thick copper/silver main contact bridges (matching MC-9b golden-copper + silver contacts!)
  for (const px of mainXs) {
    const bridgeBar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.56, 0.06), copperBridge);
    bridgeBar.position.set(px, 0, 0.3);
    bridgeBar.castShadow = true;
    movingCarrier.add(bridgeBar);

    for (const sy of [1, -1]) {
      // Back contact face at local z = +0.23 (flush against +0.205 pad when carrier z = -0.025)
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.13, 0.06), silverTip);
      tip.position.set(px, sy * 0.215, 0.26);
      movingCarrier.add(tip);
    }

    // Contact backing spring clip
    const clip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.045), zincSteel);
    clip.position.set(px, 0, 0.345);
    movingCarrier.add(clip);
  }

  // Right-side moving Aux NC bridge (upper, front face +0.235 -> flush with +0.325 pad at idle +0.09!)
  const auxNcBridge = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.22, 0.05), copperBridge);
  auxNcBridge.position.set(auxX, 0.26, 0.21);
  movingCarrier.add(auxNcBridge);

  // Right-side moving Aux NO bridge (lower, back face +0.23 -> flush with +0.205 pad when energized -0.025!)
  const auxNoBridge = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.22, 0.05), copperBridge);
  auxNoBridge.position.set(auxX, -0.26, 0.255);
  movingCarrier.add(auxNoBridge);

  // Steel moving I/E-armature yoke attached to rear of moving carrier (back face = local -0.155 -> touches E-core at -0.04!)
  const movingArmature = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.52, 0.14), coreSteelMat);
  movingArmature.position.set(-0.08, 0, -0.085);
  movingArmature.castShadow = true;
  movingCarrier.add(movingArmature);

  contactModuleGroup.add(movingCarrier);

  // Live current flow beads (amber for 3 main NO poles + aux NO, green for aux NC)
  const mainBeadTracks = mainXs.map((px) =>
    createBeadTrack(
      contactModuleGroup,
      5,
      new THREE.Vector3(px, 0.44, 0.34),
      new THREE.Vector3(px, -0.44, 0.34),
      0xfbbf24,
      0.036,
    ),
  );
  const auxNoTrack = createBeadTrack(
    contactModuleGroup,
    4,
    new THREE.Vector3(auxX, -0.08, 0.36),
    new THREE.Vector3(auxX, -0.46, 0.36),
    0xfbbf24,
    0.034,
  );
  const auxNcTrack = createBeadTrack(
    contactModuleGroup,
    4,
    new THREE.Vector3(auxX, 0.46, 0.38),
    new THREE.Vector3(auxX, 0.08, 0.38),
    0x34d399,
    0.034,
  );

  // Subtle electric arc flash planes across the 3 main poles during snap switching
  const arcMeshes: THREE.Mesh[] = [];
  for (const px of mainXs) {
    const arc = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), arcMat);
    arc.scale.set(1.1, 0.7, 0.45);
    arc.position.set(px, 0.22, 0.24);
    contactModuleGroup.add(arc);
    arcMeshes.push(arc);
  }

  root.add(contactModuleGroup);

  // =========================================================================
  // LAYER 4: ELECTROMAGNET COIL (220V AC), CREAM BOBBIN & LAMINATED E-CORE
  // =========================================================================
  const coilCoreGroup = new THREE.Group();
  coilCoreGroup.position.set(0, 0, -0.24);

  // Cream/ivory nylon bobbin flanges (top & bottom cheeks)
  for (const fy of [-0.34, 0.34]) {
    const flange = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.075, 0.56), bobbinCream);
    flange.position.set(-0.08, fy, 0.04);
    flange.castShadow = true;
    coilCoreGroup.add(flange);
  }
  // Cream bobbin terminal ears (A1 / A2 coil lugs on left & right)
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.88, 0.22), bobbinCream);
    ear.position.set(-0.08 + sx * 0.48, 0, 0.04);
    coilCoreGroup.add(ear);
    const lug = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.16), zincSteel);
    lug.position.set(-0.08 + sx * 0.52, 0.42, 0.08);
    coilCoreGroup.add(lug);
  }

  // Finely wound enameled copper cylinder coil (vertical axis like MC-9b)
  const copperCylinder = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.62, 32),
    enameledCoilMat,
  );
  copperCylinder.position.set(-0.08, 0, 0.04);
  copperCylinder.castShadow = true;
  coilCoreGroup.add(copperCylinder);

  // Laminated stationary E-core (back bar + 3 limbs wrapping around coil)
  const eBack = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.86, 0.18), coreSteelMat);
  eBack.position.set(-0.08, 0, -0.24);
  eBack.castShadow = true;
  coilCoreGroup.add(eBack);

  for (const ly of [-0.39, 0.39]) {
    const outerLimb = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.11, 0.44), coreSteelMat);
    outerLimb.position.set(-0.08, ly, -0.02);
    outerLimb.castShadow = true;
    coilCoreGroup.add(outerLimb);

    // Copper AC shading ring embedded on pole face (eliminates 50Hz hum in real AC contactors!)
    const ring = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.045, 0.05), copperBridge);
    ring.position.set(-0.08, ly, 0.19);
    coilCoreGroup.add(ring);
  }

  // Magnetic flux halo around coil when energized
  const fluxHalo = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.72, 24), fluxMat);
  fluxHalo.position.set(-0.08, 0, 0.04);
  coilCoreGroup.add(fluxHalo);

  // Twin stainless steel armature return springs (compress when coil pulls in)
  const returnSprings: THREE.Mesh[] = [];
  for (const sx of [-0.48, 0.32]) {
    const sp = new THREE.Mesh(createHelixSpringGeometry(0.085, 0.34, 5, 0.018), chromeScrew);
    sp.rotation.x = Math.PI / 2;
    sp.position.set(sx, -0.02, 0.25);
    coilCoreGroup.add(sp);
    returnSprings.push(sp);
  }

  root.add(coilCoreGroup);

  // =========================================================================
  // LAYER 5: REAR HOUSING BODY, DIN-RAIL MOUNT & SIDE NAMEPLATE
  // =========================================================================
  const rearBodyGroup = new THREE.Group();
  rearBodyGroup.position.set(0, 0, -0.62);

  // Main rear molded graphite shell
  const backShell = new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.98, 0.56), darkGraphite);
  backShell.position.set(0, 0, -0.08);
  backShell.castShadow = true;
  backShell.receiveShadow = true;
  rearBodyGroup.add(backShell);

  // Stepped side structural cooling ribs
  for (const sx of [-1, 1]) {
    for (const ry of [-0.66, -0.22, 0.22, 0.66]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.42), darkGraphite);
      rib.position.set(sx * 0.8, ry, -0.06);
      rearBodyGroup.add(rib);
    }
  }

  // Top & bottom mounting flange ears with dark oval bolt slots (matching MC-9b rear ears)
  for (const sy of [-1, 1]) {
    const earBar = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.34, 0.16), darkGraphite);
    earBar.position.set(0, sy * 1.12, -0.28);
    earBar.castShadow = true;
    rearBodyGroup.add(earBar);
    for (const sx of [-0.46, 0.46]) {
      const slotHole = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.18, 16), deepSlate);
      slotHole.rotation.x = Math.PI / 2;
      slotHole.scale.set(1.0, 1.0, 1.45);
      slotHole.position.set(sx, sy * 1.12, -0.28);
      rearBodyGroup.add(slotHole);
    }
  }

  // Rear 35mm DIN-rail snap bracket lip on back
  const dinLip = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.72, 0.16), deepSlate);
  dinLip.position.set(0, 0, -0.4);
  rearBodyGroup.add(dinLip);

  const orangeDinClip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.09), orangeActuator);
  orangeDinClip.position.set(0, -0.44, -0.4);
  rearBodyGroup.add(orangeDinClip);

  // Side recessed orange actuator inspection window on right flank
  const flankWindow = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.26, 0.18), orangeActuator);
  flankWindow.position.set(0.77, 0.0, 0.1);
  rearBodyGroup.add(flankWindow);

  // Crisp side technical nameplate label (MC-9b spec sticker visible in 3/4 view!)
  const nameplate = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 1.08), nameplateMat);
  nameplate.rotation.y = Math.PI / 2;
  nameplate.position.set(0.79, 0.0, -0.14);
  rearBodyGroup.add(nameplate);

  root.add(rearBodyGroup);

  // Animation state trackers (zero allocations in frame loop)
  let prevPulled = false;
  let arcFlash = 0;

  return {
    root,
    palette,
    update: (dt, elapsed, state) => {
      const exp = state.cutawayOpen; // 0 = Assembled ("Tampak Utuh"), 1 = Full Exploded View

      // Smoothly explode all 6 physical layers along Z and Y (exact MC-9b exploded choreography)
      frontPanelGroup.position.z = THREE.MathUtils.damp(frontPanelGroup.position.z, 0.62 + exp * 1.12, 8.5, dt);
      contactModuleGroup.position.z = THREE.MathUtils.damp(contactModuleGroup.position.z, 0.14 + exp * 0.22, 8.5, dt);
      coilCoreGroup.position.z = THREE.MathUtils.damp(coilCoreGroup.position.z, -0.24 - exp * 0.42, 8.5, dt);
      rearBodyGroup.position.z = THREE.MathUtils.damp(rearBodyGroup.position.z, -0.62 - exp * 1.08, 8.5, dt);

      const modZ = contactModuleGroup.position.z;
      topCoverGroup.position.z = modZ;
      botCoverGroup.position.z = modZ;
      topClampsGroup.position.z = modZ;
      botClampsGroup.position.z = modZ;
      guideLinesGroup.position.z = modZ - 0.14;

      topCoverGroup.position.y = THREE.MathUtils.damp(topCoverGroup.position.y, 0.85 + exp * 0.66, 8.5, dt);
      topClampsGroup.position.y = THREE.MathUtils.damp(topClampsGroup.position.y, 0.61 + exp * 0.42, 8.5, dt);
      botCoverGroup.position.y = THREE.MathUtils.damp(botCoverGroup.position.y, -0.85 - exp * 0.66, 8.5, dt);
      botClampsGroup.position.y = THREE.MathUtils.damp(botClampsGroup.position.y, -0.61 - exp * 0.42, 8.5, dt);

      guideMat.opacity = THREE.MathUtils.damp(guideMat.opacity, exp > 0.08 ? exp * 0.65 : 0, 8, dt);
      guideLines.visible = guideMat.opacity > 0.02;

      // Realistic magnetic contactor pull-in kinematics along -Z
      const pulled = state.primaryActive;
      if (pulled !== prevPulled) {
        arcFlash = 1.0;
        prevPulled = pulled;
      }
      arcFlash = THREE.MathUtils.damp(arcFlash, 0, 11, dt);

      // Moving carrier & orange H-flag physically snap INWARD (-Z) toward E-core when energized
      movingCarrier.position.z = THREE.MathUtils.damp(
        movingCarrier.position.z,
        pulled ? -0.025 : 0.09,
        16,
        dt,
      );

      for (const sp of returnSprings) {
        sp.scale.y = THREE.MathUtils.damp(sp.scale.y, pulled ? 0.54 : 1.0, 14, dt);
      }

      // Magnetic flux glow inside bobbin when AC coil is energized
      const pulse = 0.86 + Math.sin(elapsed * 22) * 0.14;
      fluxMat.opacity = THREE.MathUtils.damp(
        fluxMat.opacity,
        pulled ? 0.3 * pulse : 0,
        12,
        dt,
      );

      // Brief switching arc flash at silver contact tips
      arcMat.opacity = arcFlash * 0.72;
      for (const arc of arcMeshes) {
        arc.visible = arcMat.opacity > 0.03;
      }

      // Live current flow beads on main poles + aux NO/NC
      for (const tr of mainBeadTracks) {
        updateBeadTrack(tr, pulled, 1.55, elapsed, dt);
      }
      updateBeadTrack(auxNoTrack, pulled, 1.4, elapsed, dt);
      updateBeadTrack(auxNcTrack, !pulled, 1.4, elapsed, dt);
    },
  };
}
