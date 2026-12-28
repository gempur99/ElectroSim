import * as THREE from 'three';

export interface MaterialPalette {
  housing: THREE.MeshStandardMaterial;
  housingLight: THREE.MeshStandardMaterial;
  cutRim: THREE.MeshStandardMaterial;
  coverShell: THREE.MeshStandardMaterial;
  coverGlass: THREE.MeshPhysicalMaterial;
  copper: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  silver: THREE.MeshStandardMaterial;
  ironCore: THREE.MeshStandardMaterial;
  stainless: THREE.MeshStandardMaterial;
  spring: THREE.MeshStandardMaterial;
  rubber: THREE.MeshStandardMaterial;
  pcb: THREE.MeshStandardMaterial;
  sinterBronze: THREE.MeshStandardMaterial;
  redPlastic: THREE.MeshStandardMaterial;
  greenPlastic: THREE.MeshStandardMaterial;
  amberEmissive: THREE.MeshStandardMaterial;
  pneuHigh: THREE.MeshStandardMaterial;
  pneuExhaust: THREE.MeshStandardMaterial;
  fluxGlow: THREE.MeshStandardMaterial;
  arcGlow: THREE.MeshStandardMaterial;
  blueInsulation: THREE.MeshStandardMaterial;
  redInsulation: THREE.MeshStandardMaterial;
  earthSoil: THREE.MeshStandardMaterial;
}

export function createMaterialPalette(): MaterialPalette {
  return {
    housing: new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.48,
      metalness: 0.52,
    }),
    housingLight: new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.42,
      metalness: 0.58,
    }),
    cutRim: new THREE.MeshStandardMaterial({
      color: 0xe11d48,
      roughness: 0.45,
      metalness: 0.15,
    }),
    coverShell: new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.42,
      metalness: 0.35,
      transparent: true,
      opacity: 0.95,
    }),
    coverGlass: new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      roughness: 0.14,
      metalness: 0.05,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    }),
    copper: new THREE.MeshStandardMaterial({
      color: 0xc2591a,
      roughness: 0.28,
      metalness: 0.88,
    }),
    brass: new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.24,
      metalness: 0.86,
    }),
    silver: new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.16,
      metalness: 0.94,
    }),
    ironCore: new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.42,
      metalness: 0.72,
    }),
    stainless: new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.18,
      metalness: 0.92,
    }),
    spring: new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.25,
      metalness: 0.84,
    }),
    rubber: new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.86,
      metalness: 0.04,
    }),
    pcb: new THREE.MeshStandardMaterial({
      color: 0x065f46,
      roughness: 0.52,
      metalness: 0.18,
    }),
    sinterBronze: new THREE.MeshStandardMaterial({
      color: 0xb45309,
      roughness: 0.84,
      metalness: 0.42,
    }),
    redPlastic: new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.36,
      metalness: 0.08,
    }),
    greenPlastic: new THREE.MeshStandardMaterial({
      color: 0x16a34a,
      roughness: 0.36,
      metalness: 0.08,
    }),
    amberEmissive: new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.28,
      metalness: 0.2,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.05,
    }),
    pneuHigh: new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.25,
      metalness: 0.1,
      transparent: true,
      opacity: 0.0,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.45,
      depthWrite: false,
    }),
    pneuExhaust: new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.3,
      metalness: 0.05,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }),
    fluxGlow: new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.2,
      metalness: 0.1,
      transparent: true,
      opacity: 0.0,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.1,
      depthWrite: false,
    }),
    arcGlow: new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      roughness: 0.15,
      metalness: 0.0,
      transparent: true,
      opacity: 0.0,
      emissive: 0x38bdf8,
      emissiveIntensity: 2.0,
      depthWrite: false,
    }),
    blueInsulation: new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      roughness: 0.45,
      metalness: 0.1,
    }),
    redInsulation: new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.45,
      metalness: 0.1,
    }),
    earthSoil: new THREE.MeshStandardMaterial({
      color: 0x78350f,
      roughness: 0.92,
      metalness: 0.02,
    }),
  };
}

class HelixCurve extends THREE.Curve<THREE.Vector3> {
  private readonly radius: number;
  private readonly height: number;
  private readonly turns: number;

  constructor(radius: number, height: number, turns: number) {
    super();
    this.radius = radius;
    this.height = height;
    this.turns = turns;
  }

  override getPoint(t: number, optionalTarget = new THREE.Vector3()): THREE.Vector3 {
    const angle = t * Math.PI * 2 * this.turns;
    const x = Math.cos(angle) * this.radius;
    const z = Math.sin(angle) * this.radius;
    const y = (t - 0.5) * this.height;
    return optionalTarget.set(x, y, z);
  }
}

export function createHelixSpringGeometry(
  radius: number,
  height: number,
  turns: number,
  tubeRadius = 0.032,
): THREE.TubeGeometry {
  const curve = new HelixCurve(radius, height, turns);
  return new THREE.TubeGeometry(curve, Math.max(36, Math.round(turns * 20)), tubeRadius, 8, false);
}

/**
 * Creates a hollow cylindrical barrel with a front cutaway window so internal components remain visible.
 * Oriented along the Y axis centered at origin.
 */
export function createCutawayTubeGeometry(
  outerRadius: number,
  innerRadius: number,
  length: number,
  startAngle = Math.PI * 0.28,
  endAngle = Math.PI * 1.72,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerRadius, startAngle, endAngle, false);
  shape.lineTo(Math.cos(endAngle) * innerRadius, Math.sin(endAngle) * innerRadius);
  shape.absarc(0, 0, innerRadius, endAngle, startAngle, true);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: length,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.015,
    bevelThickness: 0.015,
    curveSegments: 36,
  });
  geo.translate(0, 0, -length / 2);
  // Rotate so extrusion lies horizontally along X axis or vertically along Y when placed
  return geo;
}

/**
 * Creates an open-front U-shaped box housing (back + top + bottom + left + right walls),
 * leaving Z+ open for interior cutaway inspection.
 */
export function createCutawayBoxHousing(
  width: number,
  height: number,
  depth: number,
  wall: number,
  bodyMat: THREE.Material,
  cutMat: THREE.Material,
): THREE.Group {
  const group = new THREE.Group();

  const back = new THREE.Mesh(new THREE.BoxGeometry(width, height, wall), bodyMat);
  back.position.z = -depth / 2 + wall / 2;
  back.castShadow = true;
  back.receiveShadow = true;
  group.add(back);

  const top = new THREE.Mesh(new THREE.BoxGeometry(width, wall, depth - wall), bodyMat);
  top.position.set(0, height / 2 - wall / 2, wall / 2);
  top.castShadow = true;
  top.receiveShadow = true;
  group.add(top);

  const bottom = new THREE.Mesh(new THREE.BoxGeometry(width, wall, depth - wall), bodyMat);
  bottom.position.set(0, -height / 2 + wall / 2, wall / 2);
  bottom.castShadow = true;
  bottom.receiveShadow = true;
  group.add(bottom);

  const innerH = height - wall * 2;
  const left = new THREE.Mesh(new THREE.BoxGeometry(wall, innerH, depth - wall), bodyMat);
  left.position.set(-width / 2 + wall / 2, 0, wall / 2);
  left.castShadow = true;
  group.add(left);

  const right = new THREE.Mesh(new THREE.BoxGeometry(wall, innerH, depth - wall), bodyMat);
  right.position.set(width / 2 - wall / 2, 0, wall / 2);
  right.castShadow = true;
  group.add(right);

  // Thin machined CAD cut-section outline strips along the front Z+ cut edge
  const rimThickness = 0.016;
  const topRim = new THREE.Mesh(new THREE.BoxGeometry(width, wall * 0.72, rimThickness), cutMat);
  topRim.position.set(0, height / 2 - wall / 2, depth / 2 + rimThickness / 2);
  group.add(topRim);

  const botRim = new THREE.Mesh(new THREE.BoxGeometry(width, wall * 0.72, rimThickness), cutMat);
  botRim.position.set(0, -height / 2 + wall / 2, depth / 2 + rimThickness / 2);
  group.add(botRim);

  const leftRim = new THREE.Mesh(new THREE.BoxGeometry(wall * 0.72, innerH, rimThickness), cutMat);
  leftRim.position.set(-width / 2 + wall / 2, 0, depth / 2 + rimThickness / 2);
  group.add(leftRim);

  const rightRim = new THREE.Mesh(new THREE.BoxGeometry(wall * 0.72, innerH, rimThickness), cutMat);
  rightRim.position.set(width / 2 - wall / 2, 0, depth / 2 + rimThickness / 2);
  group.add(rightRim);

  return group;
}

export function createGroundShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 8, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(15, 23, 42, 0.34)');
    grad.addColorStop(0.5, 'rgba(15, 23, 42, 0.14)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function disposeObject3D(root: THREE.Object3D): void {
  const disposedGeometries = new Set<THREE.BufferGeometry>();
  const disposedMaterials = new Set<THREE.Material>();
  const disposedTextures = new Set<THREE.Texture>();
  const textureKeys = [
    'map',
    'bumpMap',
    'normalMap',
    'roughnessMap',
    'metalnessMap',
    'emissiveMap',
    'aoMap',
  ] as const;

  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.Line || obj instanceof THREE.LineSegments) {
      if (obj.geometry && !disposedGeometries.has(obj.geometry)) {
        disposedGeometries.add(obj.geometry);
        obj.geometry.dispose();
      }
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of mats) {
        if (mat && !disposedMaterials.has(mat)) {
          disposedMaterials.add(mat);
          const rec = mat as unknown as Record<string, unknown>;
          for (const key of textureKeys) {
            const tex = rec[key];
            if (tex instanceof THREE.Texture && !disposedTextures.has(tex)) {
              disposedTextures.add(tex);
              tex.dispose();
            }
          }
          mat.dispose();
        }
      }
    }
  });
}
