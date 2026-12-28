import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildCutawayModel } from './buildCutawayModel';
import type { CutawayControlState } from './cutawaySpecs';
import type { CutawayAssembly } from './cutawayTypes';
import { createGroundShadowTexture, disposeObject3D } from './materials3d';

interface CutawayViewportProps {
  componentType: string;
  controlState: CutawayControlState;
  resetCameraTick: number;
}

const DEFAULT_CAM_POS = new THREE.Vector3(2.35, 1.45, 4.65);
const DEFAULT_TARGET = new THREE.Vector3(0, 0.05, 0);
const CONTACTOR_CAM_POS = new THREE.Vector3(3.35, 1.32, 4.35);
const CONTACTOR_TARGET = new THREE.Vector3(0, 0.14, 0);
const RELAY_DPDT_CAM_POS = new THREE.Vector3(2.85, 1.55, 5.15);
const RELAY_DPDT_TARGET = new THREE.Vector3(-0.18, 0.08, 0);
const SOLENOID_VALVE_CAM_POS = new THREE.Vector3(-1.85, 1.52, 4.75);
const SOLENOID_VALVE_TARGET = new THREE.Vector3(0.05, 0.02, 0);

function getCameraPreset(
  type: string,
  aspect = 1.4,
): { pos: THREE.Vector3; target: THREE.Vector3 } {
  const base =
    type === 'contactor_3p'
      ? { pos: CONTACTOR_CAM_POS, target: CONTACTOR_TARGET }
      : type === 'relay_dpdt'
        ? { pos: RELAY_DPDT_CAM_POS, target: RELAY_DPDT_TARGET }
        : type.startsWith('valve_')
          ? { pos: SOLENOID_VALVE_CAM_POS, target: SOLENOID_VALVE_TARGET }
          : { pos: DEFAULT_CAM_POS, target: DEFAULT_TARGET };

  if (aspect >= 1.15) {
    return base;
  }
  const zoomOut = Math.min(1.85, 1.15 / Math.max(0.55, aspect));
  const offset = base.pos.clone().sub(base.target).multiplyScalar(zoomOut);
  return {
    pos: base.target.clone().add(offset),
    target: base.target.clone(),
  };
}

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererName = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    const isSoft = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererName);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return isSoft;
  } catch {
    return false;
  }
}

export function CutawayViewport({
  componentType,
  controlState,
  resetCameraTick,
}: CutawayViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef<CutawayControlState>(controlState);
  stateRef.current = controlState;

  const anchorRef = useRef<THREE.Group | null>(null);
  const assemblyRef = useRef<CutawayAssembly | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  // Initialize persistent Three.js studio scene once
  useEffect(() => {
    const mountEl = containerRef.current;
    if (!mountEl) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(1, mountEl.clientWidth);
    const height = Math.max(1, mountEl.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    mountEl.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xeef2f6);
    scene.fog = new THREE.Fog(0xeef2f6, 12, 26);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.85;
    roomEnv.dispose();
    pmrem.dispose();

    const initialPreset = getCameraPreset(componentType, width / height);
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 60);
    camera.position.copy(initialPreset.pos);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(initialPreset.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 2.0;
    controls.maxDistance = 10.5;
    controls.maxPolarAngle = Math.PI * 0.56;
    controls.update();
    controlsRef.current = controls;

    // 3-Point Industrial Studio Lighting
    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.0);
    keyLight.position.set(4.5, 6.5, 5.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 18;
    keyLight.shadow.camera.left = -3.5;
    keyLight.shadow.camera.right = 3.5;
    keyLight.shadow.camera.top = 3.5;
    keyLight.shadow.camera.bottom = -3.5;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0xcbd5e1, 0.6);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0xbae6fd, 1.0);
    rimLight.position.set(-4.5, 3.0, -4.5);
    scene.add(rimLight);

    // Studio turntable pedestal + soft contact shadow
    const groundY = -1.35;
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(2.8, 2.9, 0.14, 48),
      new THREE.MeshStandardMaterial({
        color: 0xdbe2ea,
        roughness: 0.72,
        metalness: 0.12,
      }),
    );
    pedestal.position.y = groundY - 0.08;
    pedestal.receiveShadow = true;
    scene.add(pedestal);

    const ringAccent = new THREE.Mesh(
      new THREE.RingGeometry(2.74, 2.8, 48),
      new THREE.MeshBasicMaterial({ color: 0x94a3b8, side: THREE.DoubleSide }),
    );
    ringAccent.rotation.x = -Math.PI / 2;
    ringAccent.position.y = groundY - 0.008;
    scene.add(ringAccent);

    const shadowTex = createGroundShadowTexture();
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 4.4),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
      }),
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = groundY - 0.004;
    scene.add(shadowPlane);

    const anchor = new THREE.Group();
    scene.add(anchor);
    anchorRef.current = anchor;

    // ResizeObserver for crisp layout adaptation
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, entry.contentRect.width);
        const h = Math.max(1, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      }
    });
    resizeObserver.observe(mountEl);

    // Build initial model immediately
    const initialAssembly = buildCutawayModel(componentType);
    anchor.add(initialAssembly.root);
    assemblyRef.current = initialAssembly;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Frame loop with Software-GL pacing guard
    let disposed = false;
    let rafId = 0;
    let timerId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const rawGl = isSoftwareGl ? (renderer.getContext() as WebGL2RenderingContext) : null;

    const stepFrame = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;

      if (controls.enableDamping) {
        controls.update();
      }
      if (assemblyRef.current) {
        assemblyRef.current.update(dt, elapsed, stateRef.current);
      }

      renderer.render(scene, camera);

      if (isSoftwareGl && rawGl && typeof rawGl.fenceSync === 'function') {
        const sync = rawGl.fenceSync(rawGl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (sync) {
          rawGl.flush();
          const poll = () => {
            if (disposed) {
              rawGl.deleteSync(sync);
              return;
            }
            const status = rawGl.clientWaitSync(sync, 0, 0);
            if (status === rawGl.TIMEOUT_EXPIRED) {
              timerId = window.setTimeout(poll, 4);
              return;
            }
            rawGl.deleteSync(sync);
            timerId = window.setTimeout(() => {
              if (!disposed) rafId = window.requestAnimationFrame(stepFrame);
            }, 80);
          };
          poll();
          return;
        }
      }

      rafId = window.requestAnimationFrame(stepFrame);
    };

    rafId = window.requestAnimationFrame(stepFrame);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      resizeObserver.disconnect();
      controls.dispose();
      if (assemblyRef.current) {
        disposeObject3D(assemblyRef.current.root);
        assemblyRef.current = null;
      }
      disposeObject3D(scene);
      shadowTex.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mountEl) {
        mountEl.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Swap component model cleanly without tearing down WebGL context
  useEffect(() => {
    const anchor = anchorRef.current;
    if (!anchor) return;

    if (assemblyRef.current) {
      anchor.remove(assemblyRef.current.root);
      disposeObject3D(assemblyRef.current.root);
      assemblyRef.current = null;
    }

    const nextAssembly = buildCutawayModel(componentType);
    anchor.add(nextAssembly.root);
    assemblyRef.current = nextAssembly;

    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (camera && controls) {
      const preset = getCameraPreset(componentType, camera.aspect);
      camera.position.copy(preset.pos);
      controls.target.copy(preset.target);
      controls.update();
    }
  }, [componentType]);

  // Reset camera framing when user triggers reset
  useEffect(() => {
    if (resetCameraTick === 0) return;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    const preset = getCameraPreset(componentType, camera.aspect);
    camera.position.copy(preset.pos);
    controls.target.copy(preset.target);
    controls.update();
  }, [resetCameraTick, componentType]);

  return (
    <div
      ref={containerRef}
      className="h-full w-full select-none overflow-hidden rounded-lg bg-[#eef2f6]"
    />
  );
}
