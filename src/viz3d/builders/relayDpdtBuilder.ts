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
 * Procedural silkscreen texture for the transparent polycarbonate DPDT relay cover.
 * White markings & schematic + red 24VDC badge matching industrial G2R/DPDT relays.
 */
function createRelayCoverLabelTexture(): THREE.CanvasTexture | null {
  const canvas = makeCanvas(512, 640);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, 512, 640);

  // Subtle internal vertical bevel sheen on clear cover
  const sheen = ctx.createLinearGradient(0, 0, 512, 0);
  sheen.addColorStop(0.0, 'rgba(255,255,255,0.18)');
  sheen.addColorStop(0.08, 'rgba(255,255,255,0.03)');
  sheen.addColorStop(0.88, 'rgba(255,255,255,0.02)');
  sheen.addColorStop(1.0, 'rgba(255,255,255,0.2)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 512, 640);

  // Brand / Series header
  ctx.fillStyle = 'rgba(255,255,255,0.96)';
  ctx.font = '800 44px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('RELAY', 48, 128);

  ctx.font = '700 40px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = 'rgba(248,250,252,0.92)';
  ctx.fillText('DPDT-2C', 48, 178);

  // Signature red 24VDC voltage pill badge
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(48, 198, 178, 52);
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 2;
  ctx.strokeRect(48, 198, 178, 52);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 30px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('24VDC', 137, 235);

  // Small technical rating sub-line
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(248,250,252,0.88)';
  ctx.font = '600 18px "IBM Plex Mono", monospace';
  ctx.fillText('5A 250VAC / 30VDC', 48, 282);

  // Crisp white Bottom-View DPDT wiring schematic
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Two changeover poles (left pole 11-12-14, right pole 21-22-24)
  const drawPole = (cx: number, ncLbl: string, noLbl: string, comLbl: string) => {
    // Upper NC terminal & line
    ctx.beginPath();
    ctx.moveTo(cx - 26, 336);
    ctx.lineTo(cx - 26, 378);
    ctx.lineTo(cx - 8, 378);
    ctx.stroke();

    // Upper NO terminal & line
    ctx.beginPath();
    ctx.moveTo(cx + 26, 336);
    ctx.lineTo(cx + 26, 378);
    ctx.lineTo(cx + 12, 378);
    ctx.stroke();

    // Moving contact blade hinged at bottom COM resting against NC
    ctx.beginPath();
    ctx.moveTo(cx, 444);
    ctx.lineTo(cx, 418);
    ctx.lineTo(cx - 12, 372);
    ctx.stroke();

    // Contact pad circles
    ctx.beginPath();
    ctx.arc(cx, 444, 5, 0, Math.PI * 2);
    ctx.fill();

    // Terminal numbers
    ctx.font = '700 19px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(ncLbl, cx - 26, 326);
    ctx.fillText(noLbl, cx + 26, 326);
    ctx.fillText(comLbl, cx, 469);
  };

  drawPole(118, '12', '14', '11');
  drawPole(262, '22', '24', '21');

  // Mechanical linkage dashed line connecting both changeover blades
  ctx.save();
  ctx.setLineDash([7, 7]);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(116, 402);
  ctx.lineTo(256, 402);
  ctx.stroke();
  ctx.restore();

  // Coil symbol at bottom (A1 / 5 — coil box — A2 / 6)
  ctx.strokeRect(142, 506, 96, 36);
  ctx.beginPath();
  ctx.moveTo(96, 524);
  ctx.lineTo(142, 524);
  ctx.moveTo(238, 524);
  ctx.lineTo(284, 524);
  // Diagonal coil indicator slash
  ctx.moveTo(156, 542);
  ctx.lineTo(224, 506);
  ctx.stroke();

  ctx.font = '700 20px "IBM Plex Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText('A1', 88, 531);
  ctx.textAlign = 'left';
  ctx.fillText('A2', 292, 531);

  // "Bottom View" label at lower right matching reference diagram
  ctx.font = '600 21px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(248,250,252,0.88)';
  ctx.fillText('Bottom', 460, 522);
  ctx.fillText('View', 460, 548);

  return finalizeColorTexture(canvas);
}

/**
 * Paired albedo + bump textures for tightly wound glossy enameled copper coil wire.
 */
function createRelayCoilTextures(): {
  map: THREE.CanvasTexture | null;
  bumpMap: THREE.CanvasTexture | null;
} {
  const colorCanvas = makeCanvas(256, 256);
  const bumpCanvas = makeCanvas(256, 256);
  if (!colorCanvas || !bumpCanvas) return { map: null, bumpMap: null };

  const cCtx = colorCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');
  if (!cCtx || !bCtx) return { map: null, bumpMap: null };

  const turns = 46;
  const turnH = 256 / turns;

  for (let i = 0; i < turns; i += 1) {
    const y0 = i * turnH;
    const jitter = ((i * 41) % 16) - 8;

    const grad = cCtx.createLinearGradient(0, y0, 0, y0 + turnH);
    grad.addColorStop(0.0, '#4a1b07');
    grad.addColorStop(0.22, `rgb(${194 + jitter}, ${86 + Math.round(jitter * 0.5)}, 28)`);
    grad.addColorStop(0.48, `rgb(${250}, ${144 + jitter}, 64)`);
    grad.addColorStop(0.76, `rgb(${180 + jitter}, ${72 + Math.round(jitter * 0.5)}, 22)`);
    grad.addColorStop(1.0, '#3a1405');
    cCtx.fillStyle = grad;
    cCtx.fillRect(0, y0, 256, turnH + 0.5);

    const bGrad = bCtx.createLinearGradient(0, y0, 0, y0 + turnH);
    bGrad.addColorStop(0.0, '#101010');
    bGrad.addColorStop(0.5, '#f6f6f6');
    bGrad.addColorStop(1.0, '#101010');
    bCtx.fillStyle = bGrad;
    bCtx.fillRect(0, y0, 256, turnH + 0.5);
  }

  return {
    map: finalizeColorTexture(colorCanvas),
    bumpMap: finalizeDataTexture(bumpCanvas),
  };
}

/**
 * Brushed nickel-steel texture for relay armature plate and magnetic yoke.
 */
function createBrushedSteelTextures(): {
  map: THREE.CanvasTexture | null;
  bumpMap: THREE.CanvasTexture | null;
} {
  const cCanvas = makeCanvas(256, 256);
  const bCanvas = makeCanvas(256, 256);
  if (!cCanvas || !bCanvas) return { map: null, bumpMap: null };

  const cCtx = cCanvas.getContext('2d');
  const bCtx = bCanvas.getContext('2d');
  if (!cCtx || !bCtx) return { map: null, bumpMap: null };

  cCtx.fillStyle = '#aeb6c0';
  cCtx.fillRect(0, 0, 256, 256);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 420; i += 1) {
    const y = (i * 19) % 256;
    const tone = 152 + ((i * 37) % 48);
    cCtx.fillStyle = `rgba(${tone}, ${tone + 3}, ${tone + 8}, 0.35)`;
    cCtx.fillRect(0, y, 256, 1.5);

    const bTone = 100 + ((i * 29) % 90);
    bCtx.fillStyle = `rgb(${bTone}, ${bTone}, ${bTone})`;
    bCtx.fillRect(0, y, 256, 1.5);
  }

  return {
    map: finalizeColorTexture(cCanvas),
    bumpMap: finalizeDataTexture(bCanvas),
  };
}

/**
 * Builds one recessed socket screw terminal clamp matching the reference socket bays.
 */
function createSocketScrewTerminal(
  chromeMat: THREE.Material,
  darkSlotMat: THREE.Material,
  steelMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();

  // Horizontal clamping plate
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.045, 0.36), steelMat);
  plate.position.set(0, 0, 0);
  g.add(plate);

  // Inner conductor saddle tab
  const tab = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.05), steelMat);
  tab.position.set(0, 0.06, -0.15);
  g.add(tab);

  // Raised washer
  const washer = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.03, 18), chromeMat);
  washer.position.set(0, 0.038, 0.04);
  g.add(washer);

  // Round Phillips screw head facing UP (+Y) inside the terminal bay
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.105, 0.065, 20), chromeMat);
  head.position.set(0, 0.08, 0.04);
  head.castShadow = true;
  g.add(head);

  const slotA = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 0.024), darkSlotMat);
  slotA.position.set(0, 0.112, 0.04);
  g.add(slotA);
  const slotB = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.02, 0.12), darkSlotMat);
  slotB.position.set(0, 0.112, 0.04);
  g.add(slotB);

  return g;
}

/**
 * Builds the dark molded DIN-rail socket base with 4 front + 4 back terminal bays
 * and the signature amber-gold DIN latch clip at the front center.
 */
function createRelaySocketBase(
  socketMat: THREE.Material,
  deepSocketMat: THREE.Material,
  chromeMat: THREE.Material,
  steelMat: THREE.Material,
  goldLatchMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();

  // Lower main structural floor slab
  const baseSlab = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.24, 1.88), socketMat);
  baseSlab.position.set(0, -0.18, 0);
  baseSlab.castShadow = true;
  baseSlab.receiveShadow = true;
  g.add(baseSlab);

  // Center raised plug-in relay seat deck (hollowed recess walls)
  const seatFloor = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.14, 0.96), deepSocketMat);
  seatFloor.position.set(0, 0.01, 0);
  seatFloor.receiveShadow = true;
  g.add(seatFloor);

  // Front & back 4-bay terminal divider walls
  const bayXs = [-0.72, -0.24, 0.24, 0.72];
  const finXs = [-0.96, -0.48, 0.0, 0.48, 0.96];

  for (const sz of [1, -1]) {
    // Inner barrier ledge separating relay deck from screw bays
    const ledge = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.36, 0.1), socketMat);
    ledge.position.set(0, 0.1, sz * 0.46);
    ledge.castShadow = true;
    g.add(ledge);

    // Tall outer stepped partition fins forming 4 recessed screw bays
    for (const fx of finXs) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.42, 0.46), socketMat);
      fin.position.set(fx, 0.06, sz * 0.71);
      fin.castShadow = true;
      g.add(fin);

      // Raised outer corner nib matching reference socket profile
      const nib = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.18), socketMat);
      nib.position.set(fx, 0.3, sz * 0.56);
      g.add(nib);
    }

    // 4 recessed screw clamp terminals per row (8 total for DPDT: 11,12,14,21,22,24,A1,A2)
    for (const bx of bayXs) {
      const term = createSocketScrewTerminal(chromeMat, deepSocketMat, steelMat);
      term.position.set(bx, -0.04, sz * 0.72);
      g.add(term);

      // Dark rectangular pin socket aperture on center seat deck
      const pinSlot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.06), socketMat);
      pinSlot.position.set(bx, 0.09, sz * 0.32);
      g.add(pinSlot);
    }
  }

  // Side reinforcement walls
  for (const sx of [-1, 1]) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.44, 1.04), socketMat);
    sideWall.position.set(sx * 1.0, 0.12, 0);
    sideWall.castShadow = true;
    g.add(sideWall);
  }

  // Underside DIN-rail mounting channel recess
  const railFootL = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.14, 0.42), deepSocketMat);
  railFootL.position.set(0, -0.36, -0.68);
  g.add(railFootL);
  const railFootR = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.14, 0.42), deepSocketMat);
  railFootR.position.set(0, -0.36, 0.68);
  g.add(railFootR);

  // Signature golden-amber DIN-rail snap latch tab at front-center base
  const latchBody = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.13, 0.24), goldLatchMat);
  latchBody.position.set(0, -0.28, 0.98);
  latchBody.castShadow = true;
  g.add(latchBody);

  const latchLip = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.12), goldLatchMat);
  latchLip.position.set(0, -0.22, 1.06);
  g.add(latchLip);

  return g;
}

/**
 * Builds the crystal-clear polycarbonate plug-in relay housing cover with beveled walls,
 * internal corner ribs, locking tabs, and crisp screen-printed front legend + wiring diagram.
 */
function createTransparentCover(): THREE.Group {
  const g = new THREE.Group();
  const w = 2.08;
  const h = 1.46;
  const d = 1.18;
  const wall = 0.055;

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xf1f5f9,
    roughness: 0.08,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.16,
    metalness: 0.12,
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
  });

  // Hollow 5-wall clear shell (open bottom)
  const front = new THREE.Mesh(new THREE.BoxGeometry(w, h, wall), glassMat);
  front.position.z = d / 2 - wall / 2;
  front.renderOrder = 3;
  g.add(front);

  const back = new THREE.Mesh(new THREE.BoxGeometry(w, h, wall), glassMat);
  back.position.z = -d / 2 + wall / 2;
  back.renderOrder = 2;
  g.add(back);

  const left = new THREE.Mesh(new THREE.BoxGeometry(wall, h, d - wall * 2), glassMat);
  left.position.x = -w / 2 + wall / 2;
  left.renderOrder = 2;
  g.add(left);

  const right = new THREE.Mesh(new THREE.BoxGeometry(wall, h, d - wall * 2), glassMat);
  right.position.x = w / 2 - wall / 2;
  right.renderOrder = 2;
  g.add(right);

  const top = new THREE.Mesh(new THREE.BoxGeometry(w, wall, d), glassMat);
  top.position.y = h / 2 - wall / 2;
  top.renderOrder = 3;
  g.add(top);

  // Subtle molded top step ridge for realistic polycarbonate reflection
  const topStep = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, 0.04, d * 0.84), rimMat);
  topStep.position.y = h / 2 + 0.015;
  topStep.renderOrder = 3;
  g.add(topStep);

  // Crisp edge outline wireframe to catch studio highlights on clear corners
  const edgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d));
  const edgeMat = new THREE.LineBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.58,
  });
  const edges = new THREE.LineSegments(edgeGeo, edgeMat);
  edges.renderOrder = 4;
  g.add(edges);

  // Bottom translucent snap-skirt notches
  for (const sx of [-1, 1]) {
    const notch = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.08), rimMat);
    notch.position.set(sx * 0.58, -h / 2 + 0.04, d / 2 + 0.01);
    notch.renderOrder = 3;
    g.add(notch);
  }

  // White screen-printed DPDT / 24VDC / wiring diagram on the front clear face
  const labelTex = createRelayCoverLabelTexture();
  if (labelTex) {
    const labelMat = new THREE.MeshBasicMaterial({
      map: labelTex,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const decal = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.94, h * 0.94), labelMat);
    decal.position.z = d / 2 + 0.008;
    decal.renderOrder = 5;
    g.add(decal);
  }

  return g;
}

/**
 * Builds one stationary copper-gold / nickel-steel contact bracket pair (upper NC or lower NO).
 */
function createFixedContactBracket(
  copperGoldMat: THREE.Material,
  steelMat: THREE.Material,
  silverMat: THREE.Material,
  isNC: boolean,
): THREE.Group {
  const g = new THREE.Group();

  // Vertical mounting blade dropping toward socket bay
  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(0.055, isNC ? 0.28 : 0.34, 0.14),
    isNC ? copperGoldMat : steelMat,
  );
  blade.position.set(0.11, isNC ? -0.06 : -0.14, 0);
  blade.castShadow = true;
  g.add(blade);

  // Horizontal contact shelf projecting inward toward moving leaf spring
  const shelf = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.045, 0.16),
    copperGoldMat,
  );
  shelf.position.set(0, isNC ? 0.06 : 0.02, 0);
  shelf.castShadow = true;
  g.add(shelf);

  // Rear stamped bracket ears matching reference contact geometry
  const ear = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.13, 0.2),
    isNC ? copperGoldMat : steelMat,
  );
  ear.position.set(0.13, isNC ? 0.04 : -0.02, 0);
  g.add(ear);

  // Silver-alloy contact rivet button
  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.036, 14),
    silverMat,
  );
  pad.position.set(-0.04, isNC ? 0.028 : 0.052, 0);
  g.add(pad);

  return g;
}

/**
 * Builds realistic multi-part 3D exploded / cutaway model of a 24V DC DPDT Relay
 * inspired by the user's exploded industrial relay reference diagram.
 */
export function buildRelayDpdt(): CutawayAssembly {
  const root = new THREE.Group();
  root.scale.setScalar(0.86);
  root.position.set(0.06, -0.06, 0);

  const palette = createMaterialPalette();

  // Dedicated high-realism industrial relay materials
  const socketCharcoal = new THREE.MeshStandardMaterial({
    color: 0x242830,
    roughness: 0.62,
    metalness: 0.08,
  });
  const deepSocket = new THREE.MeshStandardMaterial({
    color: 0x171a20,
    roughness: 0.78,
    metalness: 0.06,
  });
  const goldLatchMat = new THREE.MeshStandardMaterial({
    color: 0xd4a448,
    roughness: 0.36,
    metalness: 0.38,
  });
  const bobbinCream = new THREE.MeshStandardMaterial({
    color: 0xf1ebd9,
    roughness: 0.46,
    metalness: 0.03,
  });
  const pusherBlack = new THREE.MeshStandardMaterial({
    color: 0x1f242b,
    roughness: 0.56,
    metalness: 0.08,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.16,
    metalness: 0.94,
  });
  const silverTipMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.14,
    metalness: 0.96,
  });
  const phosphorBronzeMat = new THREE.MeshStandardMaterial({
    color: 0xd3a172,
    roughness: 0.24,
    metalness: 0.88,
  });

  const steelTex = createBrushedSteelTextures();
  const brushedSteelMat = new THREE.MeshStandardMaterial({
    color: steelTex.map ? 0xffffff : 0xb8c0ca,
    ...(steelTex.map ? { map: steelTex.map } : {}),
    ...(steelTex.bumpMap ? { bumpMap: steelTex.bumpMap, bumpScale: 0.012 } : {}),
    roughness: 0.28,
    metalness: 0.9,
  });

  const coilTex = createRelayCoilTextures();
  const enameledCoilMat = new THREE.MeshStandardMaterial({
    color: coilTex.map ? 0xffffff : 0xc85b18,
    ...(coilTex.map ? { map: coilTex.map } : {}),
    ...(coilTex.bumpMap ? { bumpMap: coilTex.bumpMap, bumpScale: 0.028 } : {}),
    roughness: 0.26,
    metalness: 0.84,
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

  // Two DPDT contact poles separated cleanly along Z so both are visible from 3/4 view
  const poleZs = [0.24, -0.24];

  // =========================================================================
  // LAYER 1: BASE / SOKET DIN-RAIL (Bottom stationary reference)
  // =========================================================================
  const socketGroup = createRelaySocketBase(
    socketCharcoal,
    deepSocket,
    chromeMat,
    brushedSteelMat,
    goldLatchMat,
  );
  socketGroup.position.set(0, -0.84, 0);
  root.add(socketGroup);

  // =========================================================================
  // LAYER 2: INTI MAGNET (U-Yoke Core) & KOIL SPUL (24VDC Copper Winding)
  // =========================================================================
  const coilCoreGroup = new THREE.Group();
  coilCoreGroup.position.set(-0.22, -0.14, 0);

  // Heavy U-shaped brushed steel magnetic yoke cradle wrapping bottom + front/back + left cheek
  const yokeFloor = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.1, 0.94), brushedSteelMat);
  yokeFloor.position.set(0.08, -0.38, 0);
  yokeFloor.castShadow = true;
  yokeFloor.receiveShadow = true;
  coilCoreGroup.add(yokeFloor);

  // Left vertical hinge leg supporting the armature plate
  const yokeLeft = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.82, 0.88), brushedSteelMat);
  yokeLeft.position.set(-0.46, 0.04, 0);
  yokeLeft.castShadow = true;
  coilCoreGroup.add(yokeLeft);

  // Front & back protective side wings / cheeks (open cutaway style like reference!)
  for (const sz of [1, -1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.72, 0.08), brushedSteelMat);
    wing.position.set(-0.34, 0.0, sz * 0.44);
    wing.castShadow = true;
    coilCoreGroup.add(wing);

    const earBot = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.36, 0.08), brushedSteelMat);
    earBot.position.set(0.46, -0.22, sz * 0.42);
    earBot.castShadow = true;
    coilCoreGroup.add(earBot);
  }

  // Right magnetic pole bracket rising beside coil (where armature pulls flush down!)
  const poleReturn = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.74, 0.56), brushedSteelMat);
  poleReturn.position.set(0.56, -0.02, 0);
  poleReturn.castShadow = true;
  coilCoreGroup.add(poleReturn);

  const coreBlock = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.56), brushedSteelMat);
  coreBlock.position.set(0.08, -0.42, 0);
  coreBlock.castShadow = true;
  coilCoreGroup.add(coreBlock);

  // Bottom plug-in terminal blades dropping into socket slots
  for (const bx of [-0.46, 0.02, 0.5]) {
    for (const sz of [0.3, -0.3]) {
      const pin = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.28, 0.12), chromeMat);
      pin.position.set(bx, -0.52, sz);
      coilCoreGroup.add(pin);
    }
  }

  // Cream/ivory nylon bobbin top & bottom flanges
  for (const fy of [-0.28, 0.28]) {
    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 28), bobbinCream);
    flange.position.set(-0.02, fy, 0);
    flange.castShadow = true;
    coilCoreGroup.add(flange);
  }
  // Bobbin coil-lead terminal lugs (A1/A2) on left side
  for (const sz of [-0.24, 0.24]) {
    const lug = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.08), chromeMat);
    lug.position.set(-0.34, -0.26, sz);
    coilCoreGroup.add(lug);
  }

  // Glossy finely wound enameled copper cylinder coil (vertical axis)
  const copperSpool = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.3, 0.52, 34),
    enameledCoilMat,
  );
  copperSpool.position.set(-0.02, 0, 0);
  copperSpool.castShadow = true;
  coilCoreGroup.add(copperSpool);

  // Central cylindrical iron pole face protruding slightly above top bobbin flange
  const poleTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.12, 22),
    brushedSteelMat,
  );
  poleTop.position.set(-0.02, 0.31, 0);
  poleTop.castShadow = true;
  coilCoreGroup.add(poleTop);

  // Subtle amber magnetic flux halo around coil when 24VDC energized
  const fluxHalo = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.62, 24), fluxMat);
  fluxHalo.position.set(-0.02, 0, 0);
  coilCoreGroup.add(fluxHalo);

  root.add(coilCoreGroup);

  // =========================================================================
  // LAYER 3: PEGAS PENGEMBALI (Helical Return Spring & Vertical Guide Rod)
  // =========================================================================
  const springGroup = new THREE.Group();
  springGroup.position.set(-0.56, 0.24, 0.06);

  const guideRod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 0.72, 14),
    chromeMat,
  );
  guideRod.position.set(0, 0.06, 0);
  springGroup.add(guideRod);

  const returnSpring = new THREE.Mesh(
    createHelixSpringGeometry(0.068, 0.42, 7, 0.014),
    chromeMat,
  );
  returnSpring.position.set(0, -0.02, 0);
  returnSpring.castShadow = true;
  springGroup.add(returnSpring);

  const topWasher = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 0.032, 18),
    brushedSteelMat,
  );
  topWasher.position.set(0, 0.22, 0);
  springGroup.add(topWasher);

  root.add(springGroup);

  // =========================================================================
  // LAYER 4: ARMATURE (Brushed Steel Hinged Plate + Dual Moving Blades)
  // =========================================================================
  const armatureGroup = new THREE.Group();
  armatureGroup.position.set(-0.22, 0.26, 0);

  // Hinge pivot anchored on the left side of the yoke (x = -0.34 in armatureGroup)
  const armaturePivot = new THREE.Group();
  armaturePivot.position.set(-0.34, 0, 0);

  // Main wide brushed-steel armature plate reaching across the bobbin pole top
  const armPlate = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.08, 0.64), brushedSteelMat);
  armPlate.position.set(0.46, 0.04, 0);
  armPlate.castShadow = true;
  armaturePivot.add(armPlate);

  // Left bent hinge tail around spring guide pin
  const armTail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.28), brushedSteelMat);
  armTail.position.set(-0.08, 0.01, 0.06);
  armaturePivot.add(armTail);

  // Front & back stiffening flanges
  for (const sz of [1, -1]) {
    const lip = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.09, 0.05), brushedSteelMat);
    lip.position.set(0.38, -0.01, sz * 0.31);
    armaturePivot.add(lip);
  }

  // Dark molded thermoplastic actuator pusher leg on right edge (matches reference!)
  const pusherLeg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.68), pusherBlack);
  pusherLeg.position.set(0.88, -0.11, 0);
  pusherLeg.castShadow = true;
  armaturePivot.add(pusherLeg);

  // Dual movable changeover contact leaf springs (COM 11 & COM 21) extending rightward
  for (const pz of poleZs) {
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.036, 0.12), brushedSteelMat);
    leaf.position.set(1.12, -0.01, pz);
    leaf.castShadow = true;
    armaturePivot.add(leaf);

    const tipPlate = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.16), phosphorBronzeMat);
    tipPlate.position.set(1.36, -0.01, pz);
    armaturePivot.add(tipPlate);

    // Double-sided silver contact rivet button (touches NC above at rest, NO below when pulled!)
    const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.085, 14), silverTipMat);
    rivet.position.set(1.38, -0.01, pz);
    armaturePivot.add(rivet);
  }

  armatureGroup.add(armaturePivot);
  root.add(armatureGroup);

  // =========================================================================
  // LAYER 5: KONTAK (NC) ATAS & KONTAK (NO) BAWAH (2 Poles each for DPDT)
  // =========================================================================
  const ncContactsGroup = new THREE.Group();
  ncContactsGroup.position.set(0.86, 0.38, 0);

  const noContactsGroup = new THREE.Group();
  noContactsGroup.position.set(0.86, 0.034, 0);

  const arcMeshes: THREE.Mesh[] = [];
  for (const pz of poleZs) {
    // Upper stationary NC bracket (12 & 22)
    const ncBracket = createFixedContactBracket(phosphorBronzeMat, brushedSteelMat, silverTipMat, true);
    ncBracket.position.set(0, 0, pz);
    ncContactsGroup.add(ncBracket);

    // Lower stationary NO bracket (14 & 24)
    const noBracket = createFixedContactBracket(phosphorBronzeMat, brushedSteelMat, silverTipMat, false);
    noBracket.position.set(0, 0, pz);
    noContactsGroup.add(noBracket);

    // Brief switching arc flash sphere near moving contact gap
    const arc = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), arcMat);
    arc.position.set(0.82, 0.22, pz);
    root.add(arc);
    arcMeshes.push(arc);
  }

  root.add(ncContactsGroup);
  root.add(noContactsGroup);

  // Live current flow beads (emerald green across upper NC at rest, amber across lower NO when active)
  const ncBeadTracks = poleZs.map((pz) =>
    createBeadTrack(
      ncContactsGroup,
      4,
      new THREE.Vector3(-0.34, 0.05, pz),
      new THREE.Vector3(0.18, 0.05, pz),
      0x34d399,
      0.032,
    ),
  );
  const noBeadTracks = poleZs.map((pz) =>
    createBeadTrack(
      noContactsGroup,
      4,
      new THREE.Vector3(-0.34, 0.04, pz),
      new THREE.Vector3(0.18, 0.04, pz),
      0xfbbf24,
      0.032,
    ),
  );

  // =========================================================================
  // LAYER 6: PENUTUP TRANSPARAN (Clear Polycarbonate Housing Cover)
  // =========================================================================
  const coverGroup = createTransparentCover();
  coverGroup.position.set(0.0, 0.14, 0.0);
  root.add(coverGroup);

  // Dashed CAD explosion guide lines linking contacts <-> socket bays
  const guideVerts: number[] = [];
  for (const pz of poleZs) {
    guideVerts.push(0.96, -0.58, pz, 0.96, 0.56, pz);
  }
  guideVerts.push(-0.56, 0.14, 0.06, -0.56, 1.04, 0.06);
  const guideGeo = new THREE.BufferGeometry();
  guideGeo.setAttribute('position', new THREE.Float32BufferAttribute(guideVerts, 3));
  const guideLines = new THREE.LineSegments(guideGeo, guideMat);
  guideLines.computeLineDistances();
  root.add(guideLines);

  // Animation trackers (zero per-frame allocations)
  let prevActive = false;
  let arcFlash = 0;

  return {
    root,
    palette,
    update: (dt, elapsed, state) => {
      const exp = state.cutawayOpen; // 0 = Assembled ("Relay Setelah Dirakit"), 1 = Exploded View

      // Transparent cover lifts cleanly up-left like the reference diagram!
      coverGroup.position.x = THREE.MathUtils.damp(coverGroup.position.x, -exp * 1.72, 8, dt);
      coverGroup.position.y = THREE.MathUtils.damp(coverGroup.position.y, 0.14 + exp * 0.54, 8, dt);
      coverGroup.position.z = THREE.MathUtils.damp(coverGroup.position.z, exp * 0.18, 8, dt);
      coverGroup.rotation.y = THREE.MathUtils.damp(coverGroup.rotation.y, exp * 0.14, 8, dt);

      // Coil & U-yoke rise slightly above socket base
      coilCoreGroup.position.y = THREE.MathUtils.damp(coilCoreGroup.position.y, -0.14 + exp * 0.16, 8, dt);

      // Helical return spring & guide rod float cleanly between bobbin and armature
      springGroup.position.y = THREE.MathUtils.damp(springGroup.position.y, 0.24 + exp * 0.56, 8, dt);

      // Hinged armature plate & movable leaf springs lift upward above coil
      armatureGroup.position.y = THREE.MathUtils.damp(armatureGroup.position.y, 0.26 + exp * 0.88, 8, dt);

      // Stationary upper NC & lower NO contact groups fan out clearly on the right side
      ncContactsGroup.position.x = THREE.MathUtils.damp(ncContactsGroup.position.x, 0.86 + exp * 0.34, 8, dt);
      ncContactsGroup.position.y = THREE.MathUtils.damp(ncContactsGroup.position.y, 0.38 + exp * 0.88, 8, dt);

      noContactsGroup.position.x = THREE.MathUtils.damp(noContactsGroup.position.x, 0.86 + exp * 0.34, 8, dt);
      noContactsGroup.position.y = THREE.MathUtils.damp(noContactsGroup.position.y, 0.034 + exp * 0.58, 8, dt);

      // Faint CAD explosion guide lines appear as parts separate
      guideMat.opacity = THREE.MathUtils.damp(guideMat.opacity, exp > 0.08 ? exp * 0.62 : 0, 8, dt);
      guideLines.visible = guideMat.opacity > 0.02;

      // Realistic relay pull-in kinematics (hinge tilt around left yoke edge)
      const active = state.primaryActive;
      if (active !== prevActive) {
        arcFlash = 1.0;
        prevActive = active;
      }
      arcFlash = THREE.MathUtils.damp(arcFlash, 0, 11, dt);

      // Idle: armature tilts slightly UP (+0.07 rad) so leaf rivets press UP onto NC pads
      // Energized: armature snaps DOWN (-0.075 rad) flush against pole face & NO pads
      armaturePivot.rotation.z = THREE.MathUtils.damp(
        armaturePivot.rotation.z,
        active ? -0.075 : 0.07,
        18,
        dt,
      );
      returnSpring.scale.y = THREE.MathUtils.damp(
        returnSpring.scale.y,
        active ? 1.18 : 0.94,
        16,
        dt,
      );

      // Magnetic flux glow inside copper coil when 24VDC energized
      const pulse = 0.88 + Math.sin(elapsed * 18) * 0.12;
      fluxMat.opacity = THREE.MathUtils.damp(
        fluxMat.opacity,
        active ? 0.3 * pulse : 0,
        12,
        dt,
      );

      // Switching arc flash between stationary contact tips
      arcMat.opacity = arcFlash * 0.7;
      for (const arc of arcMeshes) {
        arc.visible = arcMat.opacity > 0.03;
        arc.position.x = ncContactsGroup.position.x - 0.08;
        arc.position.y = (ncContactsGroup.position.y + noContactsGroup.position.y) * 0.5;
      }

      // Live current flow beads on both DPDT changeover poles
      for (const tr of ncBeadTracks) {
        updateBeadTrack(tr, !active, 1.45, elapsed, dt);
      }
      for (const tr of noBeadTracks) {
        updateBeadTrack(tr, active, 1.45, elapsed, dt);
      }
    },
  };
}
