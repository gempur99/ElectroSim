import * as THREE from 'three';
import type { CutawayControlState } from './cutawaySpecs';
import type { MaterialPalette } from './materials3d';

export interface CutawayAssembly {
  root: THREE.Group;
  palette: MaterialPalette;
  update: (dt: number, elapsed: number, state: CutawayControlState) => void;
}

export interface FlowBeadTrack {
  meshes: THREE.Mesh[];
  start: THREE.Vector3;
  end: THREE.Vector3;
  mat: THREE.MeshStandardMaterial;
}

const _tmpVec = new THREE.Vector3();

export function createFrontCover(
  width: number,
  height: number,
  thickness: number,
  zFront: number,
  mat: THREE.Material,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, thickness), mat);
  mesh.position.set(0, 0, zFront);
  mesh.castShadow = true;
  mesh.userData.baseZ = zFront;
  mesh.userData.baseY = 0;
  return mesh;
}

export function createCylinderFrontCover(
  outerRadius: number,
  length: number,
  mat: THREE.Material,
  axis: 'x' | 'y' = 'x',
): THREE.Mesh {
  // Arc covering the front open cutaway sector (-0.28π .. +0.28π)
  const shape = new THREE.Shape();
  const rOut = outerRadius;
  const rIn = outerRadius * 0.84;
  const a0 = -Math.PI * 0.28;
  const a1 = Math.PI * 0.28;
  shape.absarc(0, 0, rOut, a0, a1, false);
  shape.lineTo(Math.cos(a1) * rIn, Math.sin(a1) * rIn);
  shape.absarc(0, 0, rIn, a1, a0, true);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: length,
    bevelEnabled: false,
    curveSegments: 20,
  });
  geo.translate(0, 0, -length / 2);

  const mesh = new THREE.Mesh(geo, mat);
  if (axis === 'x') {
    mesh.rotation.y = Math.PI / 2;
  } else {
    mesh.rotation.x = Math.PI / 2;
  }
  mesh.userData.baseZ = 0;
  mesh.userData.baseY = 0;
  return mesh;
}

export function updateCoverCutaway(
  cover: THREE.Object3D | null,
  coverMat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial,
  cutawayOpen: number,
  dt: number,
  baseOpacity = 0.94,
): void {
  if (!cover) return;
  const targetOpacity = (1 - cutawayOpen) * baseOpacity;
  coverMat.opacity = THREE.MathUtils.damp(coverMat.opacity, targetOpacity, 10, dt);
  cover.visible = coverMat.opacity > 0.025;

  const baseZ = Number(cover.userData.baseZ ?? 0);
  const baseY = Number(cover.userData.baseY ?? 0);
  const slideOut = cutawayOpen * 0.65;
  cover.position.z = THREE.MathUtils.damp(cover.position.z, baseZ + slideOut, 10, dt);
  cover.position.y = THREE.MathUtils.damp(cover.position.y, baseY + cutawayOpen * 0.22, 10, dt);
}

export function createBeadTrack(
  parent: THREE.Group,
  count: number,
  start: THREE.Vector3,
  end: THREE.Vector3,
  colorHex: number,
  radius = 0.042,
): FlowBeadTrack {
  const geo = new THREE.SphereGeometry(radius, 12, 10);
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.75,
    roughness: 0.2,
    metalness: 0.1,
    transparent: true,
    opacity: 0,
  });
  const meshes: THREE.Mesh[] = [];
  for (let i = 0; i < count; i += 1) {
    const m = new THREE.Mesh(geo, mat);
    m.visible = false;
    parent.add(m);
    meshes.push(m);
  }
  return { meshes, start, end, mat };
}

export function updateBeadTrack(
  track: FlowBeadTrack,
  active: boolean,
  speed: number,
  elapsed: number,
  dt: number,
  reverse = false,
): void {
  const targetOp = active ? 0.92 : 0;
  track.mat.opacity = THREE.MathUtils.damp(track.mat.opacity, targetOp, 10, dt);
  const show = track.mat.opacity > 0.03;
  const n = track.meshes.length;
  for (let i = 0; i < n; i += 1) {
    const m = track.meshes[i];
    m.visible = show;
    if (!show) continue;
    let t = (elapsed * speed + i / n) % 1;
    if (reverse) t = 1 - t;
    _tmpVec.lerpVectors(track.start, track.end, t);
    m.position.copy(_tmpVec);
  }
}
