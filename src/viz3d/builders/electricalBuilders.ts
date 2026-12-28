import * as THREE from 'three';
import {
  createBeadTrack,
  createCylinderFrontCover,
  createFrontCover,
  updateBeadTrack,
  updateCoverCutaway,
  type CutawayAssembly,
} from '../cutawayTypes';
import {
  createCutawayBoxHousing,
  createCutawayTubeGeometry,
  createHelixSpringGeometry,
  createMaterialPalette,
} from '../materials3d';
import { buildContactorMc9b } from './contactorMc9bBuilder';
import { buildRelayDpdt } from './relayDpdtBuilder';

function addScrewTerminal(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  palette: ReturnType<typeof createMaterialPalette>,
) {
  const block = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.28), palette.brass);
  block.position.set(x, y, z);
  parent.add(block);
  const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.14, 14), palette.stainless);
  screw.position.set(x, y + 0.12, z);
  parent.add(screw);
}

export function buildElectricalCutaway(type: string): CutawayAssembly {
  if (type === 'contactor_3p') {
    return buildContactorMc9b();
  }
  if (type === 'relay_dpdt') {
    return buildRelayDpdt();
  }

  const root = new THREE.Group();
  const palette = createMaterialPalette();

  switch (type) {
    case 'dc_source': {
      const box = createCutawayBoxHousing(2.6, 1.8, 1.1, 0.12, palette.housing, palette.cutRim);
      root.add(box);

      // Laminated E-I Transformer core + copper coil
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.05, 0.55), palette.ironCore);
      core.position.set(-0.55, -0.05, -0.05);
      root.add(core);
      const priCoil = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.62, 24), palette.copper);
      priCoil.position.set(-0.55, -0.05, -0.05);
      root.add(priCoil);

      // Diode bridge (4 rectifier cylinders)
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.9, 0.08), palette.pcb);
      pcb.position.set(0.55, -0.1, -0.15);
      root.add(pcb);
      for (let i = 0; i < 4; i += 1) {
        const diode = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.24, 12), palette.ironCore);
        diode.rotation.z = Math.PI / 2;
        diode.position.set(0.28 + (i % 2) * 0.34, 0.16 - Math.floor(i / 2) * 0.24, -0.04);
        root.add(diode);
      }
      // Electrolytic filter capacitor
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.55, 20), palette.blueInsulation);
      cap.position.set(0.75, -0.22, 0.06);
      root.add(cap);

      addScrewTerminal(root, -0.4, 0.98, 0, palette);
      addScrewTerminal(root, 0.4, 0.98, 0, palette);

      const fluxMat = palette.fluxGlow.clone();
      const flux = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 12), fluxMat);
      flux.position.set(-0.55, -0.05, 0);
      root.add(flux);

      const beads = createBeadTrack(
        root,
        6,
        new THREE.Vector3(-0.4, 0.65, 0.2),
        new THREE.Vector3(0.4, 0.65, 0.2),
        0xfbbf24,
      );
      const cover = createFrontCover(2.6, 1.8, 0.08, 0.55, palette.coverShell);
      root.add(cover);

      return {
        root,
        palette,
        update: (dt, elapsed, state) => {
          updateCoverCutaway(cover, palette.coverShell, state.cutawayOpen, dt);
          fluxMat.opacity = THREE.MathUtils.damp(
            fluxMat.opacity,
            state.primaryActive ? 0.32 + Math.sin(elapsed * 8) * 0.08 : 0,
            8,
            dt,
          );
          updateBeadTrack(beads, state.primaryActive, 1.4, elapsed, dt);
        },
      };
    }

    case 'ac_1ph_source':
    case 'ac_3ph_source': {
      const is3Ph = type === 'ac_3ph_source';
      const box = createCutawayBoxHousing(2.6, 1.6, 1.0, 0.12, palette.housing, palette.cutRim);
      root.add(box);

      const busCount = is3Ph ? 4 : 2;
      const barColors = is3Ph
        ? [palette.redPlastic, palette.amberEmissive, palette.blueInsulation, palette.greenPlastic]
        : [palette.redPlastic, palette.blueInsulation];
      const barMats: THREE.MeshStandardMaterial[] = [];

      for (let i = 0; i < busCount; i += 1) {
        const y = -((busCount - 1) * 0.28) / 2 + i * 0.28;
        const bar = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.11, 0.14), palette.copper);
        bar.position.set(0, y, 0);
        root.add(bar);

        const glowMat = barColors[i].clone();
        glowMat.emissiveIntensity = 0;
        const badge = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.2), glowMat);
        badge.position.set(-0.78, y, 0.04);
        root.add(badge);
        barMats.push(glowMat);
      }

      const cover = createFrontCover(2.6, 1.6, 0.08, 0.5, palette.coverShell);
      root.add(cover);

      return {
        root,
        palette,
        update: (dt, elapsed, state) => {
          updateCoverCutaway(cover, palette.coverShell, state.cutawayOpen, dt);
          for (let i = 0; i < barMats.length; i += 1) {
            const phaseOffset = is3Ph ? (i * Math.PI * 2) / 3 : i * Math.PI;
            const wave = 0.5 + 0.5 * Math.sin(elapsed * 5 + phaseOffset);
            barMats[i].emissiveIntensity = THREE.MathUtils.damp(
              barMats[i].emissiveIntensity,
              state.primaryActive ? 0.4 + wave * 0.9 : 0,
              10,
              dt,
            );
          }
        },
      };
    }

    case 'terminal_junction': {
      const block = createCutawayBoxHousing(1.9, 1.35, 0.85, 0.12, palette.housingLight, palette.cutRim);
      root.add(block);
      const busbar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 0.22), palette.brass);
      root.add(busbar);
      const screwL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.55, 16), palette.stainless);
      screwL.position.set(-0.48, 0.28, 0);
      root.add(screwL);
      const screwR = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.55, 16), palette.stainless);
      screwR.position.set(0.48, 0.28, 0);
      root.add(screwR);

      const beads = createBeadTrack(
        root,
        5,
        new THREE.Vector3(-0.9, 0, 0.14),
        new THREE.Vector3(0.9, 0, 0.14),
        0xfbbf24,
      );
      const cover = createFrontCover(1.9, 1.35, 0.08, 0.43, palette.coverShell);
      root.add(cover);
      return {
        root,
        palette,
        update: (dt, elapsed, state) => {
          updateCoverCutaway(cover, palette.coverShell, state.cutawayOpen, dt);
          updateBeadTrack(beads, state.primaryActive, 1.5, elapsed, dt);
        },
      };
    }

    case 'ground_pe': {
      const soil = new THREE.Mesh(
        createCutawayTubeGeometry(1.05, 0.12, 1.35, Math.PI * 0.25, Math.PI * 1.75),
        palette.earthSoil,
      );
      soil.rotation.x = Math.PI / 2;
      soil.position.y = -0.35;
      root.add(soil);

      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.06, 2.2, 20), palette.copper);
      rod.position.y = -0.15;
      root.add(rod);

      const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.28, 0.42), palette.greenPlastic);
      clamp.position.y = 0.72;
      root.add(clamp);

      const faultBeads = createBeadTrack(
        root,
        6,
        new THREE.Vector3(0, 0.85, 0.15),
        new THREE.Vector3(0, -1.05, 0.15),
        0x34d399,
      );
      return {
        root,
        palette,
        update: (dt, elapsed, state) => {
          updateBeadTrack(faultBeads, state.primaryActive, 1.6, elapsed, dt);
        },
      };
    }

    case 'mcb_1p':
    case 'mcb_3p': {
      const poles = type === 'mcb_3p' ? 3 : 1;
      const totalW = poles === 3 ? 2.75 : 1.45;
      const box = createCutawayBoxHousing(totalW, 2.05, 1.05, 0.12, palette.housing, palette.cutRim);
      root.add(box);

      // Shared toggle handle bar
      const handlePivot = new THREE.Group();
      handlePivot.position.set(0, 0.62, 0.35);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(totalW * 0.68, 0.16, 0.48), palette.blueInsulation);
      handle.position.z = 0.2;
      handlePivot.add(handle);
      root.add(handlePivot);

      const armGroups: THREE.Group[] = [];
      const plungers: THREE.Mesh[] = [];
      const bimetals: THREE.Mesh[] = [];
      const sparkMeshes: THREE.Mesh[] = [];
      const sparkMat = palette.arcGlow.clone();

      for (let p = 0; p < poles; p += 1) {
        const px = poles === 3 ? (p - 1) * 0.82 : 0;
        addScrewTerminal(root, px, 1.06, 0, palette);
        addScrewTerminal(root, px, -1.06, 0, palette);

        // Stationary contact + moving contact blade
        const statContact = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.24), palette.silver);
        statContact.position.set(px + 0.12, 0.18, 0);
        root.add(statContact);

        const armGroup = new THREE.Group();
        armGroup.position.set(px - 0.18, -0.15, 0);
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.45, 0.18), palette.copper);
        blade.position.set(0.14, 0.18, 0);
        blade.rotation.z = -0.5;
        armGroup.add(blade);
        root.add(armGroup);
        armGroups.push(armGroup);

        // Magnetic trip solenoid coil + plunger
        const magCoil = new THREE.Mesh(
          createCutawayTubeGeometry(0.2, 0.1, 0.44, Math.PI * 0.28, Math.PI * 1.72),
          palette.copper,
        );
        magCoil.rotation.x = Math.PI / 2;
        magCoil.position.set(px - 0.22, -0.45, -0.05);
        root.add(magCoil);

        const plunger = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.36, 12), palette.ironCore);
        plunger.position.set(px - 0.22, -0.45, -0.05);
        root.add(plunger);
        plungers.push(plunger);

        // Thermal bimetallic strip
        const bimetal = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.56, 0.16), palette.brass);
        bimetal.position.set(px + 0.22, -0.45, -0.05);
        root.add(bimetal);
        bimetals.push(bimetal);

        // Arc chute parallel splitter plates (bottom right)
        for (let s = 0; s < 5; s += 1) {
          const plate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.025, 0.28), palette.stainless);
          plate.position.set(px + 0.18, -0.02 - s * 0.075, 0.12);
          root.add(plate);
        }

        const spark = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), sparkMat);
        spark.position.set(px + 0.12, 0.08, 0.12);
        root.add(spark);
        sparkMeshes.push(spark);
      }

      const cover = createFrontCover(totalW, 2.05, 0.08, 0.52, palette.coverShell);
      root.add(cover);

      let tripPulse = 0;
      return {
        root,
        palette,
        update: (dt, elapsed, state) => {
          updateCoverCutaway(cover, palette.coverShell, state.cutawayOpen, dt);
          const isTripped = state.secondaryActive;
          const isClosed = state.primaryActive && !isTripped;

          // Handle lever angle: ON = +0.55 rad, OFF/TRIP = -0.55 rad
          handlePivot.rotation.x = THREE.MathUtils.damp(
            handlePivot.rotation.x,
            isClosed ? -0.52 : 0.52,
            10,
            dt,
          );
          for (const arm of armGroups) {
            arm.rotation.z = THREE.MathUtils.damp(arm.rotation.z, isClosed ? -0.25 : 0.42, 12, dt);
          }
          for (const pl of plungers) {
            pl.position.y = THREE.MathUtils.damp(pl.position.y, isTripped ? -0.22 : -0.48, 16, dt);
          }
          for (const bm of bimetals) {
            bm.rotation.z = THREE.MathUtils.damp(bm.rotation.z, isTripped ? 0.24 : 0, 6, dt);
          }

          if (isTripped) {
            tripPulse = Math.max(0, 0.65 + 0.35 * Math.sin(elapsed * 28));
          } else {
            tripPulse = 0;
          }
          sparkMat.opacity = THREE.MathUtils.damp(sparkMat.opacity, isTripped ? tripPulse * 0.85 : 0, 14, dt);
          for (const sp of sparkMeshes) {
            sp.visible = sparkMat.opacity > 0.04;
          }
        },
      };
    }

    case 'tor_relay': {
      const box = createCutawayBoxHousing(2.4, 1.9, 1.05, 0.12, palette.housing, palette.cutRim);
      root.add(box);

      const strips: THREE.Mesh[] = [];
      for (let i = 0; i < 3; i += 1) {
        const px = (i - 1) * 0.62;
        const heater = new THREE.Mesh(
          createCutawayTubeGeometry(0.18, 0.1, 0.56, Math.PI * 0.25, Math.PI * 1.75),
          palette.copper,
        );
        heater.rotation.x = Math.PI / 2;
        heater.position.set(px, -0.35, -0.05);
        root.add(heater);

        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 0.16), palette.brass);
        strip.position.set(px, -0.3, -0.05);
        root.add(strip);
        strips.push(strip);
      }

      // Differential trip bar pushing auxiliary contact lever
      const tripBar = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.12, 0.22), palette.redPlastic);
      tripBar.position.set(0, 0.2, 0.06);
      root.add(tripBar);

      // Aux NC 95-96 bridge (top left) & NO 97-98 bridge (top right)
      const bridgeNC = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.07, 0.16), palette.brass);
      bridgeNC.position.set(-0.55, 0.56, 0.1);
      root.add(bridgeNC);

      const bridgeNO = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.07, 0.16), palette.brass);
      bridgeNO.position.set(0.55, 0.66, 0.1);
      root.add(bridgeNO);

      // Fixed aux pads
      for (const sx of [-0.72, -0.38, 0.38, 0.72]) {
        const pad = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.16), palette.silver);
        pad.position.set(sx, 0.5, 0.1);
        root.add(pad);
      }

      const cover = createFrontCover(2.4, 1.9, 0.08, 0.52, palette.coverShell);
      root.add(cover);

      return {
        root,
        palette,
        update: (dt, _elapsed, state) => {
          updateCoverCutaway(cover, palette.coverShell, state.cutawayOpen, dt);
          const trip = state.secondaryActive ? 1 : 0;
          const warm = state.primaryActive && !state.secondaryActive ? 0.22 : 0;
          const bend = Math.max(trip, warm);
          for (const st of strips) {
            st.rotation.z = THREE.MathUtils.damp(st.rotation.z, bend * 0.24, 5, dt);
          }
          tripBar.position.x = THREE.MathUtils.damp(tripBar.position.x, -trip * 0.24, 8, dt);
          bridgeNC.position.y = THREE.MathUtils.damp(bridgeNC.position.y, 0.56 + trip * 0.16, 10, dt);
          bridgeNO.position.y = THREE.MathUtils.damp(bridgeNO.position.y, 0.66 - trip * 0.13, 10, dt);
        },
      };
    }

    case 'e_stop':
    case 'push_button_no':
    case 'push_button_nc': {
      const isEStop = type === 'e_stop';
      const isNC = type === 'push_button_nc' || isEStop;
      const box = createCutawayBoxHousing(1.5, 1.65, 1.0, 0.12, palette.housing, palette.cutRim);
      box.position.y = -0.2;
      root.add(box);

      // Moving plunger + head
      const actuatorGroup = new THREE.Group();
      const head = new THREE.Mesh(
        new THREE.CylinderGeometry(isEStop ? 0.56 : 0.34, isEStop ? 0.44 : 0.34, isEStop ? 0.28 : 0.22, 24),
        isNC ? palette.redPlastic : palette.greenPlastic,
      );
      head.position.y = 0.88;
      actuatorGroup.add(head);

      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.15, 16), palette.stainless);
      shaft.position.y = 0.25;
      actuatorGroup.add(shaft);

      // Moving copper contact bridge mounted on shaft
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.08, 0.2), palette.brass);
      bridge.position.y = isNC ? -0.2 : 0.02;
      actuatorGroup.add(bridge);
      root.add(actuatorGroup);

      // Stationary contacts (13-14 or 11-12)
      const statY = -0.26;
      const padL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.22), palette.silver);
      padL.position.set(-0.34, statY, 0);
      root.add(padL);
      const padR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.22), palette.silver);
      padR.position.set(0.34, statY, 0);
      root.add(padR);

      const spring = new THREE.Mesh(createHelixSpringGeometry(0.2, 0.52, 5, 0.026), palette.spring);
      spring.position.y = -0.62;
      root.add(spring);

      const beads = createBeadTrack(
        root,
        5,
        new THREE.Vector3(-0.7, statY, 0.15),
        new THREE.Vector3(0.7, statY, 0.15),
        0xfbbf24,
      );
      const cover = createFrontCover(1.5, 1.65, 0.08, 0.5, palette.coverShell);
      cover.position.y = -0.2;
      cover.userData.baseY = -0.2;
      root.add(cover);

      return {
        root,
        palette,
        update: (dt, elapsed, state) => {
          updateCoverCutaway(cover, palette.coverShell, state.cutawayOpen, dt);
          const pressed = state.primaryActive ? 1 : 0;
          actuatorGroup.position.y = THREE.MathUtils.damp(actuatorGroup.position.y, -pressed * 0.26, 12, dt);
          spring.scale.y = THREE.MathUtils.damp(spring.scale.y, 1 - pressed * 0.32, 12, dt);
          if (isEStop) {
            head.rotation.y = THREE.MathUtils.damp(head.rotation.y, pressed * 0.6, 8, dt);
          }
          const closed = isNC ? !state.primaryActive : state.primaryActive;
          updateBeadTrack(beads, closed, 1.5, elapsed, dt);
        },
      };
    }

    case 'push_button_no_nc': {
      const box = createCutawayBoxHousing(1.65, 1.85, 1.0, 0.12, palette.housing, palette.cutRim);
      box.position.y = -0.22;
      root.add(box);

      const actuatorGroup = new THREE.Group();
      const head = new THREE.Mesh(
        new THREE.CylinderGeometry(0.36, 0.36, 0.24, 24),
        palette.blueInsulation,
      );
      head.position.y = 0.96;
      actuatorGroup.add(head);

      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.1, 1.4, 16),
        palette.stainless,
      );
      shaft.position.y = 0.22;
      actuatorGroup.add(shaft);

      // Upper moving bridge for NC contact (21-22): rests flush UP against upper pads at y=0.22
      const ncBridge = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.075, 0.2), palette.brass);
      ncBridge.position.y = 0.18;
      actuatorGroup.add(ncBridge);

      // Lower moving bridge for NO contact (13-14): sits above lower pads at rest, presses down onto -0.52
      const noBridge = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.075, 0.2), palette.brass);
      noBridge.position.y = -0.26;
      actuatorGroup.add(noBridge);
      root.add(actuatorGroup);

      // Upper stationary NC pads (21-22)
      const ncPadL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.22), palette.silver);
      ncPadL.position.set(-0.36, 0.24, 0);
      root.add(ncPadL);
      const ncPadR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.22), palette.silver);
      ncPadR.position.set(0.36, 0.24, 0);
      root.add(ncPadR);

      // Lower stationary NO pads (13-14)
      const noPadL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.22), palette.silver);
      noPadL.position.set(-0.36, -0.54, 0);
      root.add(noPadL);
      const noPadR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.22), palette.silver);
      noPadR.position.set(0.36, -0.54, 0);
      root.add(noPadR);

      const spring = new THREE.Mesh(
        createHelixSpringGeometry(0.2, 0.44, 5, 0.025),
        palette.spring,
      );
      spring.position.y = -0.82;
      root.add(spring);

      const ncBeads = createBeadTrack(
        root,
        5,
        new THREE.Vector3(-0.74, 0.24, 0.16),
        new THREE.Vector3(0.74, 0.24, 0.16),
        0x34d399,
      );
      const noBeads = createBeadTrack(
        root,
        5,
        new THREE.Vector3(-0.74, -0.54, 0.16),
        new THREE.Vector3(0.74, -0.54, 0.16),
        0xfbbf24,
      );
      const cover = createFrontCover(1.65, 1.85, 0.08, 0.5, palette.coverShell);
      cover.position.y = -0.22;
      cover.userData.baseY = -0.22;
      root.add(cover);

      return {
        root,
        palette,
        update: (dt, elapsed, state) => {
          updateCoverCutaway(cover, palette.coverShell, state.cutawayOpen, dt);
          const pressed = state.primaryActive ? 1 : 0;
          actuatorGroup.position.y = THREE.MathUtils.damp(
            actuatorGroup.position.y,
            -pressed * 0.24,
            12,
            dt,
          );
          spring.scale.y = THREE.MathUtils.damp(spring.scale.y, 1 - pressed * 0.32, 12, dt);
          updateBeadTrack(ncBeads, !state.primaryActive, 1.5, elapsed, dt);
          updateBeadTrack(noBeads, state.primaryActive, 1.5, elapsed, dt);
        },
      };
    }

    case 'toggle_switch': {
      const box = createCutawayBoxHousing(1.55, 1.45, 0.95, 0.12, palette.housing, palette.cutRim);
      root.add(box);

      const leverPivot = new THREE.Group();
      leverPivot.position.set(0, 0.65, 0);
      const lever = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.05, 0.72, 16), palette.stainless);
      lever.position.y = 0.36;
      leverPivot.add(lever);
      root.add(leverPivot);

      const bladePivot = new THREE.Group();
      bladePivot.position.set(-0.4, -0.22, 0);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.09, 0.2), palette.copper);
      blade.position.x = 0.42;
      bladePivot.add(blade);
      root.add(bladePivot);

      const targetPad = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.22), palette.silver);
      targetPad.position.set(0.42, -0.32, 0);
      root.add(targetPad);

      const snapSpring = new THREE.Mesh(createHelixSpringGeometry(0.11, 0.44, 5, 0.022), palette.spring);
      snapSpring.position.set(0, 0.18, 0);
      root.add(snapSpring);

      const beads = createBeadTrack(root, 5, new THREE.Vector3(-0.6, -0.25, 0.15), new THREE.Vector3(0.6, -0.25, 0.15), 0xfbbf24);
      const cover = createFrontCover(1.55, 1.45, 0.08, 0.48, palette.coverShell);
      root.add(cover);

      return {
        root,
        palette,
        update: (dt, elapsed, state) => {
          updateCoverCutaway(cover, palette.coverShell, state.cutawayOpen, dt);
          const on = state.primaryActive;
          leverPivot.rotation.z = THREE.MathUtils.damp(leverPivot.rotation.z, on ? -0.48 : 0.48, 12, dt);
          bladePivot.rotation.z = THREE.MathUtils.damp(bladePivot.rotation.z, on ? -0.08 : 0.45, 14, dt);
          updateBeadTrack(beads, on, 1.5, elapsed, dt);
        },
      };
    }

    case 'limit_switch_no':
    case 'limit_switch_nc': {
      const isNC = type === 'limit_switch_nc';
      const box = createCutawayBoxHousing(1.5, 1.65, 0.95, 0.12, palette.housingLight, palette.cutRim);
      box.position.y = -0.2;
      root.add(box);

      // Top cam shaft + lever + roller
      const armPivot = new THREE.Group();
      armPivot.position.set(0, 0.72, 0.15);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.75, 0.12), palette.stainless);
      arm.position.y = 0.35;
      armPivot.add(arm);
      const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.22, 20), palette.rubber);
      roller.rotation.x = Math.PI / 2;
      roller.position.y = 0.76;
      armPivot.add(roller);
      root.add(armPivot);

      const plunger = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.56, 14), palette.stainless);
      plunger.position.set(0, 0.34, 0);
      root.add(plunger);

      const bladePivot = new THREE.Group();
      bladePivot.position.set(-0.42, -0.25, 0);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.08, 0.18), palette.brass);
      blade.position.x = 0.43;
      bladePivot.add(blade);
      root.add(bladePivot);

      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.2), palette.silver);
      pad.position.set(0.42, isNC ? -0.18 : -0.45, 0);
      root.add(pad);

      const beads = createBeadTrack(root, 5, new THREE.Vector3(-0.6, -0.32, 0.14), new THREE.Vector3(0.6, -0.32, 0.14), 0xfbbf24);
      const cover = createFrontCover(1.5, 1.65, 0.08, 0.48, palette.coverShell);
      cover.position.y = -0.2;
      cover.userData.baseY = -0.2;
      root.add(cover);

      return {
        root,
        palette,
        update: (dt, elapsed, state) => {
          updateCoverCutaway(cover, palette.coverShell, state.cutawayOpen, dt);
          const trig = state.primaryActive ? 1 : 0;
          armPivot.rotation.z = THREE.MathUtils.damp(armPivot.rotation.z, -trig * 0.65, 10, dt);
          plunger.position.y = THREE.MathUtils.damp(plunger.position.y, 0.34 - trig * 0.22, 10, dt);
          const contactClosed = isNC ? !state.primaryActive : state.primaryActive;
          bladePivot.rotation.z = THREE.MathUtils.damp(
            bladePivot.rotation.z,
            isNC ? (contactClosed ? 0.06 : -0.28) : (contactClosed ? -0.2 : 0.12),
            12,
            dt,
          );
          updateBeadTrack(beads, contactClosed, 1.5, elapsed, dt);
        },
      };
    }

    case 'reed_sensor': {
      const capsule = new THREE.Mesh(
        createCutawayTubeGeometry(0.46, 0.38, 2.2, Math.PI * 0.28, Math.PI * 1.72),
        palette.coverGlass,
      );
      capsule.rotation.y = Math.PI / 2;
      root.add(capsule);

      const reedL = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.04, 0.16), palette.brass);
      reedL.position.set(-0.46, 0.05, 0);
      root.add(reedL);
      const reedR = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.04, 0.16), palette.brass);
      reedR.position.set(0.46, -0.05, 0);
      root.add(reedR);

      // External sliding magnet representing cylinder piston magnet
      const magnetGroup = new THREE.Group();
      const magN = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.38, 0.42), palette.redPlastic);
      magN.position.x = -0.24;
      magnetGroup.add(magN);
      const magS = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.38, 0.42), palette.blueInsulation);
      magS.position.x = 0.24;
      magnetGroup.add(magS);
      magnetGroup.position.set(0, 0.85, 0);
      root.add(magnetGroup);

      const beads = createBeadTrack(root, 6, new THREE.Vector3(-1.05, 0, 0.12), new THREE.Vector3(1.05, 0, 0.12), 0xfbbf24);
      return {
        root,
        palette,
        update: (dt, elapsed, state) => {
          const active = state.primaryActive;
          magnetGroup.position.x = THREE.MathUtils.damp(magnetGroup.position.x, active ? 0 : -1.5, 6, dt);
          magnetGroup.position.y = THREE.MathUtils.damp(magnetGroup.position.y, active ? 0.72 : 1.05, 6, dt);
          reedL.position.y = THREE.MathUtils.damp(reedL.position.y, active ? 0.015 : 0.08, 12, dt);
          reedR.position.y = THREE.MathUtils.damp(reedR.position.y, active ? -0.015 : -0.08, 12, dt);
          updateBeadTrack(beads, active, 1.5, elapsed, dt);
        },
      };
    }

    case 'proximity_pnp': {
      const barrel = new THREE.Mesh(
        createCutawayTubeGeometry(0.54, 0.42, 2.1, Math.PI * 0.28, Math.PI * 1.72),
        palette.brass,
      );
      barrel.rotation.y = Math.PI / 2;
      barrel.position.x = -0.35;
      root.add(barrel);

      // Ferrite cup + copper coil near front face (+X)
      const ferrite = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 24), palette.ironCore);
      ferrite.rotation.z = Math.PI / 2;
      ferrite.position.x = 0.55;
      root.add(ferrite);
      const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.22, 20), palette.copper);
      coil.rotation.z = Math.PI / 2;
      coil.position.x = 0.42;
      root.add(coil);

      const pcb = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.45), palette.pcb);
      pcb.position.x = -0.45;
      root.add(pcb);

      const ledMat = palette.amberEmissive.clone();
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), ledMat);
      led.position.set(-1.15, 0.32, 0.2);
      root.add(led);

      // Inductive sensing cone + metal target
      const fieldMat = palette.pneuHigh.clone();
      const fieldCone = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.85, 24), fieldMat);
      fieldCone.rotation.z = Math.PI / 2;
      fieldCone.position.x = 1.05;
      root.add(fieldCone);

      const target = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.95, 0.85), palette.stainless);
      target.position.set(1.85, 0, 0);
      root.add(target);

      const cover = createCylinderFrontCover(0.54, 2.1, palette.brass, 'x');
      cover.position.x = -0.35;
      cover.userData.baseX = -0.35;
      root.add(cover);

      return {
        root,
        palette,
        update: (dt, elapsed, state) => {
          updateCoverCutaway(cover, palette.brass, state.cutawayOpen, dt, 0.92);
          target.position.x = THREE.MathUtils.damp(target.position.x, state.primaryActive ? 1.15 : 2.1, 7, dt);
          fieldMat.opacity = THREE.MathUtils.damp(
            fieldMat.opacity,
            state.primaryActive ? 0.5 : 0.22 + 0.08 * Math.sin(elapsed * 5),
            8,
            dt,
          );
          ledMat.emissiveIntensity = THREE.MathUtils.damp(ledMat.emissiveIntensity, state.primaryActive ? 1.8 : 0.05, 10, dt);
        },
      };
    }

    case 'pressure_switch': {
      const box = createCutawayBoxHousing(1.6, 1.75, 0.95, 0.12, palette.housing, palette.cutRim);
      root.add(box);
      const port = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.35, 16), palette.brass);
      port.position.y = -1.0;
      root.add(port);

      const diaph = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.07, 24), palette.rubber);
      diaph.position.y = -0.45;
      root.add(diaph);

      const spring = new THREE.Mesh(createHelixSpringGeometry(0.22, 0.56, 5, 0.028), palette.spring);
      spring.position.y = 0.02;
      root.add(spring);

      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.08, 0.2), palette.brass);
      bridge.position.y = 0.38;
      root.add(bridge);

      for (const sx of [-0.34, 0.34]) {
        const pad = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.22), palette.silver);
        pad.position.set(sx, 0.58, 0);
        root.add(pad);
      }
      const cover = createFrontCover(1.6, 1.75, 0.08, 0.48, palette.coverShell);
      root.add(cover);

      return {
        root,
        palette,
        update: (dt, _elapsed, state) => {
          updateCoverCutaway(cover, palette.coverShell, state.cutawayOpen, dt);
          const p = state.primaryActive ? 1 : 0;
          diaph.position.y = THREE.MathUtils.damp(diaph.position.y, -0.45 + p * 0.18, 9, dt);
          spring.scale.y = THREE.MathUtils.damp(spring.scale.y, 1 - p * 0.3, 9, dt);
          bridge.position.y = THREE.MathUtils.damp(bridge.position.y, 0.38 + p * 0.14, 10, dt);
        },
      };
    }

    case 'contact_no':
    case 'contact_nc': {
      const isNC = type === 'contact_nc';
      const box = createCutawayBoxHousing(1.75, 1.55, 0.95, 0.12, palette.housing, palette.cutRim);
      root.add(box);

      // Fixed terminal bars entering from left & right with silver contact tips
      const termY = isNC ? 0.2 : -0.26;
      const rivetY = isNC ? 0.13 : -0.19;
      for (const side of [-1, 1]) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.24), palette.brass);
        arm.position.set(side * 0.56, termY, 0);
        root.add(arm);

        const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.07, 16), palette.silver);
        rivet.position.set(side * 0.42, rivetY, 0);
        root.add(rivet);
      }

      // Moving insulated carrier + copper contact bridge
      const carrierGroup = new THREE.Group();
      const crossbar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.88, 0.28), palette.housingLight);
      crossbar.position.y = isNC ? -0.14 : 0.14;
      carrierGroup.add(crossbar);

      const bridge = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.08, 0.26), palette.copper);
      bridge.position.y = isNC ? 0.055 : 0.06;
      carrierGroup.add(bridge);

      for (const side of [-1, 1]) {
        const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.04, 14), palette.silver);
        tip.position.set(side * 0.42, (isNC ? 0.055 : 0.06) + (isNC ? 0.04 : -0.04), 0);
        carrierGroup.add(tip);
      }
      root.add(carrierGroup);

      // Bottom compression spring pushing carrier upward at rest
      const spring = new THREE.Mesh(createHelixSpringGeometry(0.15, 0.44, 5, 0.024), palette.spring);
      spring.position.y = -0.44;
      root.add(spring);

      const beads = createBeadTrack(
        root,
        6,
        new THREE.Vector3(-0.76, termY, 0.18),
        new THREE.Vector3(0.76, termY, 0.18),
        isNC ? 0x34d399 : 0xfbbf24,
      );
      const cover = createFrontCover(1.75, 1.55, 0.08, 0.48, palette.coverShell);
      root.add(cover);

      return {
        root,
        palette,
        update: (dt, elapsed, state) => {
          updateCoverCutaway(cover, palette.coverShell, state.cutawayOpen, dt);
          const pull = state.primaryActive ? 1 : 0;
          // Both NC and NO carriers plunge downward when energized:
          // NC starts flush against upper 11-12 pads (y=0) and pulls down (-0.34) to OPEN!
          // NO starts above lower 13-14 pads (y=0) and plunges down (-0.21) to CLOSE!
          carrierGroup.position.y = THREE.MathUtils.damp(
            carrierGroup.position.y,
            isNC ? -pull * 0.34 : -pull * 0.21,
            12,
            dt,
          );
          spring.scale.y = THREE.MathUtils.damp(spring.scale.y, 1 - pull * 0.34, 12, dt);
          const closed = isNC ? !state.primaryActive : state.primaryActive;
          updateBeadTrack(beads, closed, 1.5, elapsed, dt);
        },
      };
    }

    case 'contact_3p': {
      const box = createCutawayBoxHousing(2.65, 1.65, 1.15, 0.12, palette.housing, palette.cutRim);
      root.add(box);

      const poleXs = [-0.72, 0, 0.72];
      const carrierGroup = new THREE.Group();
      const crossbar = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.16, 0.34), palette.housingLight);
      crossbar.position.y = 0.28;
      carrierGroup.add(crossbar);

      const beadTracks: ReturnType<typeof createBeadTrack>[] = [];
      for (const px of poleXs) {
        for (const side of [-1, 1]) {
          const pad = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.24), palette.brass);
          pad.position.set(px, -0.26, side * 0.28);
          root.add(pad);
        }
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.09, 0.72), palette.copper);
        bridge.position.set(px, 0.08, 0);
        carrierGroup.add(bridge);

        const stem = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.14), palette.housingLight);
        stem.position.set(px, 0.18, 0);
        carrierGroup.add(stem);

        beadTracks.push(
          createBeadTrack(
            root,
            5,
            new THREE.Vector3(px, -0.26, -0.44),
            new THREE.Vector3(px, -0.26, 0.44),
            0xfbbf24,
          ),
        );
      }
      root.add(carrierGroup);

      const spring = new THREE.Mesh(createHelixSpringGeometry(0.14, 0.44, 5, 0.024), palette.spring);
      spring.position.y = -0.44;
      root.add(spring);

      const cover = createFrontCover(2.65, 1.65, 0.08, 0.58, palette.coverShell);
      root.add(cover);

      return {
        root,
        palette,
        update: (dt, elapsed, state) => {
          updateCoverCutaway(cover, palette.coverShell, state.cutawayOpen, dt);
          const pull = state.primaryActive ? 1 : 0;
          carrierGroup.position.y = THREE.MathUtils.damp(carrierGroup.position.y, -pull * 0.28, 12, dt);
          spring.scale.y = THREE.MathUtils.damp(spring.scale.y, 1 - pull * 0.34, 12, dt);
          for (const track of beadTracks) {
            updateBeadTrack(track, state.primaryActive, 1.6, elapsed, dt);
          }
        },
      };
    }

    case 'relay_coil':
    case 'contactor_coil':
    case 'relay_dpdt':
    case 'contactor_3p':
    case 'timer_ton':
    case 'timer_tof': {
      const isTimer = type === 'timer_ton' || type === 'timer_tof';
      const isTof = type === 'timer_tof';
      const isContactor3P = type === 'contactor_3p';
      const isRelayDPDT = type === 'relay_dpdt';
      const isCoilOnly = type === 'relay_coil' || type === 'contactor_coil';
      const width = isContactor3P ? 3.05 : isRelayDPDT ? 2.25 : 2.05;
      const height = 2.15;
      const box = createCutawayBoxHousing(width, height, 1.1, 0.12, palette.housing, palette.cutRim);
      root.add(box);

      // Lower electromagnet coil + E-core
      const coil = new THREE.Mesh(
        createCutawayTubeGeometry(0.42, 0.2, 0.72, Math.PI * 0.28, Math.PI * 1.72),
        palette.copper,
      );
      coil.rotation.x = Math.PI / 2;
      coil.position.y = -0.46;
      root.add(coil);

      const coreBot = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.66, 0.56), palette.ironCore);
      coreBot.position.set(0, -0.5, -0.08);
      root.add(coreBot);

      const fluxMat = palette.fluxGlow.clone();
      const flux = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 12), fluxMat);
      flux.position.y = -0.44;
      root.add(flux);

      // Moving armature / crossbar carrier (idle y = +0.08 -> energized y = -0.16)
      const carrier = new THREE.Group();
      carrier.position.y = 0.08;
      const armature = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.2, 0.52), palette.ironCore);
      armature.position.y = -0.02;
      carrier.add(armature);

      const beadTracksNC: ReturnType<typeof createBeadTrack>[] = [];
      const beadTracksNO: ReturnType<typeof createBeadTrack>[] = [];

      if (isRelayDPDT) {
        // 2x Changeover (CO) poles: each pole has UPPER NC pad (12/22) + LOWER NO pad (14/24)
        for (const px of [-0.52, 0.52]) {
          // Upper stationary NC contact (y = 0.76, bottom contact face = 0.71)
          const ncPad = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.26), palette.silver);
          ncPad.position.set(px, 0.76, 0.08);
          root.add(ncPad);

          // Lower stationary NO contact (y = 0.34, top contact face = 0.39)
          const noPad = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.26), palette.silver);
          noPad.position.set(px, 0.34, 0.08);
          root.add(noPad);

          // Moving changeover bridge on carrier:
          // At idle (carrier.y = +0.08): local y=0.59 => world y=0.67 (flushes against NC pad 0.71!)
          // At energized (carrier.y = -0.16): local y=0.59 => world y=0.43 (flushes onto NO pad 0.39!)
          const stem = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.56, 0.16), palette.housingLight);
          stem.position.set(px, 0.32, 0.08);
          carrier.add(stem);

          const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.32), palette.copper);
          bridge.position.set(px, 0.59, 0.08);
          carrier.add(bridge);

          beadTracksNC.push(
            createBeadTrack(
              root,
              4,
              new THREE.Vector3(px - 0.3, 0.78, 0.24),
              new THREE.Vector3(px + 0.3, 0.78, 0.24),
              0x34d399,
              0.036,
            ),
          );
          beadTracksNO.push(
            createBeadTrack(
              root,
              4,
              new THREE.Vector3(px - 0.3, 0.32, 0.24),
              new THREE.Vector3(px + 0.3, 0.32, 0.24),
              0xfbbf24,
              0.036,
            ),
          );
        }
      } else if (isContactor3P) {
        // 3 Main NO Power Poles on left/center (L1-T1, L2-T2, L3-T3)
        for (const px of [-0.95, -0.35, 0.25]) {
          const noPad = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.32), palette.silver);
          noPad.position.set(px, 0.36, 0.08);
          root.add(noPad);

          const powerBridge = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.09, 0.46), palette.copper);
          powerBridge.position.set(px, 0.6, 0.08);
          carrier.add(powerBridge);

          const stem = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.52, 0.16), palette.housingLight);
          stem.position.set(px, 0.32, 0.08);
          carrier.add(stem);

          beadTracksNO.push(
            createBeadTrack(
              root,
              4,
              new THREE.Vector3(px - 0.22, 0.36, 0.28),
              new THREE.Vector3(px + 0.22, 0.36, 0.28),
              0xfbbf24,
              0.036,
            ),
          );
        }

        // Integrated Side Auxiliary Block: BOTH NO (13-14) & NC (21-22) driven by same crossbar!
        const auxX = 0.96;
        const auxSep = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.85, 0.62), palette.housingLight);
        auxSep.position.set(0.6, 0.52, 0.04);
        root.add(auxSep);

        // Upper Auxiliary NC 21-22
        const auxNcPad = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.24), palette.silver);
        auxNcPad.position.set(auxX, 0.78, 0.08);
        root.add(auxNcPad);

        const auxNcBridge = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.07, 0.28), palette.brass);
        auxNcBridge.position.set(auxX, 0.63, 0.08); // idle +0.08 => 0.71 (touches NC pad!)
        carrier.add(auxNcBridge);

        // Lower Auxiliary NO 13-14
        const auxNoPad = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.24), palette.silver);
        auxNoPad.position.set(auxX, 0.28, 0.08);
        root.add(auxNoPad);

        const auxNoBridge = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.07, 0.28), palette.brass);
        auxNoBridge.position.set(auxX, 0.51, 0.08); // energized -0.16 => 0.35 (touches NO pad!)
        carrier.add(auxNoBridge);

        const auxStem = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.58, 0.16), palette.housingLight);
        auxStem.position.set(auxX, 0.35, 0.08);
        carrier.add(auxStem);

        beadTracksNC.push(
          createBeadTrack(
            root,
            4,
            new THREE.Vector3(auxX - 0.32, 0.78, 0.24),
            new THREE.Vector3(auxX + 0.32, 0.78, 0.24),
            0x34d399,
            0.036,
          ),
        );
        beadTracksNO.push(
          createBeadTrack(
            root,
            4,
            new THREE.Vector3(auxX - 0.32, 0.28, 0.24),
            new THREE.Vector3(auxX + 0.32, 0.28, 0.24),
            0xfbbf24,
            0.036,
          ),
        );
      } else if (isCoilOnly || isTimer) {
        // Show paired NC (left) and NO (right) output contacts driven by the coil / timer relay!
        const contactYBase = isTimer ? 0.12 : 0;

        // Left: NC Contact Pair (21-22 for coil, 15-16 for timer)
        const ncX = -0.48;
        const ncPad = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.24), palette.silver);
        ncPad.position.set(ncX, 0.74 + contactYBase, 0.08);
        root.add(ncPad);

        const ncBridge = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.07, 0.28), palette.brass);
        ncBridge.position.set(ncX, 0.59 + contactYBase, 0.08);
        carrier.add(ncBridge);

        const ncStem = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.55, 0.14), palette.housingLight);
        ncStem.position.set(ncX, 0.32 + contactYBase * 0.5, 0.08);
        carrier.add(ncStem);

        // Right: NO Contact Pair (13-14 for coil, 15-18 for timer)
        const noX = 0.48;
        const noPad = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.24), palette.silver);
        noPad.position.set(noX, 0.32 + contactYBase, 0.08);
        root.add(noPad);

        const noBridge = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.07, 0.28), palette.brass);
        noBridge.position.set(noX, 0.55 + contactYBase, 0.08);
        carrier.add(noBridge);

        const noStem = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.52, 0.14), palette.housingLight);
        noStem.position.set(noX, 0.3 + contactYBase * 0.5, 0.08);
        carrier.add(noStem);

        beadTracksNC.push(
          createBeadTrack(
            root,
            4,
            new THREE.Vector3(ncX - 0.3, 0.74 + contactYBase, 0.24),
            new THREE.Vector3(ncX + 0.3, 0.74 + contactYBase, 0.24),
            0x34d399,
            0.036,
          ),
        );
        beadTracksNO.push(
          createBeadTrack(
            root,
            4,
            new THREE.Vector3(noX - 0.3, 0.32 + contactYBase, 0.24),
            new THREE.Vector3(noX + 0.3, 0.32 + contactYBase, 0.24),
            0xfbbf24,
            0.036,
          ),
        );
      }

      root.add(carrier);

      const spring = new THREE.Mesh(createHelixSpringGeometry(0.18, 0.38, 4, 0.025), palette.spring);
      spring.position.set(0, -0.1, 0.2);
      root.add(spring);

      // Timer PCB & progress ring nestled in front-middle window
      let dialNeedle: THREE.Group | null = null;
      let timerBarMat: THREE.MeshStandardMaterial | null = null;
      if (isTimer) {
        const pcb = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.42, 0.08), palette.pcb);
        pcb.position.set(0, 0.04, 0.24);
        root.add(pcb);

        dialNeedle = new THREE.Group();
        dialNeedle.position.set(-0.38, 0.04, 0.32);
        const needle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.04), palette.amberEmissive);
        needle.position.y = 0.07;
        dialNeedle.add(needle);
        root.add(dialNeedle);

        timerBarMat = palette.amberEmissive.clone();
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.06), timerBarMat);
        bar.position.set(0.32, 0.04, 0.31);
        root.add(bar);
      }

      const cover = createFrontCover(width, height, 0.08, 0.54, palette.coverShell);
      root.add(cover);

      let timerProgress = 0;
      return {
        root,
        palette,
        update: (dt, elapsed, state) => {
          updateCoverCutaway(cover, palette.coverShell, state.cutawayOpen, dt);
          let relayPulled = state.primaryActive;

          if (isTimer) {
            if (!isTof) {
              timerProgress = state.primaryActive ? Math.min(1, timerProgress + dt * 0.65) : 0;
              relayPulled = timerProgress >= 0.99;
            } else {
              timerProgress = state.primaryActive ? 1 : Math.max(0, timerProgress - dt * 0.55);
              relayPulled = timerProgress > 0.02;
            }
            if (dialNeedle) {
              dialNeedle.rotation.z = -timerProgress * Math.PI * 1.5;
            }
            if (timerBarMat) {
              timerBarMat.emissiveIntensity = relayPulled ? 1.5 : 0.2 + timerProgress * 0.7;
            }
          }

          carrier.position.y = THREE.MathUtils.damp(carrier.position.y, relayPulled ? -0.16 : 0.08, 12, dt);
          spring.scale.y = THREE.MathUtils.damp(spring.scale.y, relayPulled ? 0.52 : 1.0, 12, dt);
          fluxMat.opacity = THREE.MathUtils.damp(fluxMat.opacity, state.primaryActive ? 0.42 : 0, 10, dt);

          for (const ncTrack of beadTracksNC) {
            updateBeadTrack(ncTrack, !relayPulled, 1.5, elapsed, dt);
          }
          for (const noTrack of beadTracksNO) {
            updateBeadTrack(noTrack, relayPulled, 1.5, elapsed, dt);
          }
        },
      };
    }

    case 'indicator_lamp': {
      const base = createCutawayBoxHousing(1.3, 1.15, 0.95, 0.12, palette.housing, palette.cutRim);
      base.position.y = -0.35;
      root.add(base);

      const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.1, 0.65), palette.pcb);
      pcb.position.y = -0.25;
      root.add(pcb);

      const ledMat = palette.greenPlastic.clone();
      ledMat.emissive.setHex(0x22c55e);
      ledMat.emissiveIntensity = 0.05;
      const ledChip = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.18, 20), ledMat);
      ledChip.position.y = -0.1;
      root.add(ledChip);

      const domeMat = palette.greenPlastic.clone();
      domeMat.transparent = true;
      domeMat.opacity = 0.55;
      domeMat.emissive.setHex(0x22c55e);
      domeMat.emissiveIntensity = 0.04;
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.56, 24, 16, 0, Math.PI * 1.35, 0, Math.PI * 0.55),
        domeMat,
      );
      dome.rotation.y = Math.PI * 0.78;
      dome.position.y = 0.22;
      root.add(dome);

      return {
        root,
        palette,
        update: (dt, _elapsed, state) => {
          const on = state.primaryActive;
          ledMat.emissiveIntensity = THREE.MathUtils.damp(ledMat.emissiveIntensity, on ? 2.4 : 0.05, 10, dt);
          domeMat.emissiveIntensity = THREE.MathUtils.damp(domeMat.emissiveIntensity, on ? 1.1 : 0.04, 10, dt);
        },
      };
    }

    case 'buzzer': {
      const cup = new THREE.Mesh(
        createCutawayTubeGeometry(0.78, 0.66, 1.1, Math.PI * 0.28, Math.PI * 1.72),
        palette.housing,
      );
      cup.rotation.x = Math.PI / 2;
      root.add(cup);

      const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.45, 20), palette.copper);
      coil.position.y = -0.22;
      root.add(coil);

      const diaph = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.05, 28), palette.stainless);
      diaph.position.y = 0.32;
      root.add(diaph);

      const ringMat = palette.amberEmissive.clone();
      ringMat.transparent = true;
      ringMat.opacity = 0;
      const waveRing = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.035, 10, 28), ringMat);
      waveRing.rotation.x = Math.PI / 2;
      waveRing.position.y = 0.72;
      root.add(waveRing);

      const cover = createCylinderFrontCover(0.78, 1.1, palette.coverShell, 'y');
      root.add(cover);

      return {
        root,
        palette,
        update: (dt, elapsed, state) => {
          updateCoverCutaway(cover, palette.coverShell, state.cutawayOpen, dt);
          if (state.primaryActive) {
            diaph.position.y = 0.32 + Math.sin(elapsed * 55) * 0.045;
            const pulse = (elapsed * 2.2) % 1;
            waveRing.position.y = 0.55 + pulse * 0.85;
            waveRing.scale.setScalar(0.8 + pulse * 0.75);
            ringMat.opacity = (1 - pulse) * 0.8;
          } else {
            diaph.position.y = THREE.MathUtils.damp(diaph.position.y, 0.32, 12, dt);
            ringMat.opacity = THREE.MathUtils.damp(ringMat.opacity, 0, 12, dt);
          }
        },
      };
    }

    case 'solenoid_coil': {
      const yoke = createCutawayBoxHousing(1.45, 1.65, 1.05, 0.14, palette.housing, palette.cutRim);
      root.add(yoke);
      const coil = new THREE.Mesh(
        createCutawayTubeGeometry(0.46, 0.24, 1.05, Math.PI * 0.28, Math.PI * 1.72),
        palette.copper,
      );
      coil.rotation.x = Math.PI / 2;
      root.add(coil);

      const plunger = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 1.1, 20), palette.ironCore);
      plunger.position.y = 0.35;
      root.add(plunger);

      const spring = new THREE.Mesh(createHelixSpringGeometry(0.16, 0.45, 5, 0.025), palette.spring);
      spring.position.y = 0.65;
      root.add(spring);

      const fluxMat = palette.fluxGlow.clone();
      const flux = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), fluxMat);
      root.add(flux);

      const cover = createFrontCover(1.45, 1.65, 0.08, 0.52, palette.coverShell);
      root.add(cover);

      return {
        root,
        palette,
        update: (dt, _elapsed, state) => {
          updateCoverCutaway(cover, palette.coverShell, state.cutawayOpen, dt);
          const pull = state.primaryActive ? 1 : 0;
          plunger.position.y = THREE.MathUtils.damp(plunger.position.y, 0.35 - pull * 0.42, 12, dt);
          spring.scale.y = THREE.MathUtils.damp(spring.scale.y, 1 - pull * 0.35, 12, dt);
          fluxMat.opacity = THREE.MathUtils.damp(fluxMat.opacity, pull * 0.45, 10, dt);
        },
      };
    }

    case 'motor_dc':
    case 'motor_1ph':
    case 'motor_3ph':
    case 'motor_3ph_6t':
    default: {
      const isDC = type === 'motor_dc';
      const is1Ph = type === 'motor_1ph';
      const is6T = type === 'motor_3ph_6t';
      const frameLen = 2.4;

      // Finned outer stator frame cutaway
      const frame = new THREE.Mesh(
        createCutawayTubeGeometry(0.98, 0.82, frameLen, Math.PI * 0.28, Math.PI * 1.72),
        palette.housing,
      );
      frame.rotation.y = Math.PI / 2;
      root.add(frame);

      // End bells left & right
      const bellL = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.96, 0.16, 28), palette.housingLight);
      bellL.rotation.z = Math.PI / 2;
      bellL.position.x = -frameLen / 2 - 0.06;
      root.add(bellL);
      const bellR = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.96, 0.16, 28), palette.housingLight);
      bellR.rotation.z = Math.PI / 2;
      bellR.position.x = frameLen / 2 + 0.06;
      root.add(bellR);

      // Copper stator windings (or N/S permanent magnets for DC)
      if (isDC) {
        const magN = new THREE.Mesh(
          createCutawayTubeGeometry(0.8, 0.64, 1.5, Math.PI * 0.6, Math.PI * 1.05),
          palette.redPlastic,
        );
        magN.rotation.y = Math.PI / 2;
        root.add(magN);
        const magS = new THREE.Mesh(
          createCutawayTubeGeometry(0.8, 0.64, 1.5, Math.PI * 1.15, Math.PI * 1.6),
          palette.blueInsulation,
        );
        magS.rotation.y = Math.PI / 2;
        root.add(magS);
      } else {
        const statorCoils = new THREE.Mesh(
          createCutawayTubeGeometry(0.8, 0.64, 1.85, Math.PI * 0.3, Math.PI * 1.7),
          palette.copper,
        );
        statorCoils.rotation.y = Math.PI / 2;
        root.add(statorCoils);
      }

      // Optional top Capacitor (1ph) or 6-terminal Star/Delta terminal box (6t)
      let starLinks: THREE.Mesh[] = [];
      let deltaLinks: THREE.Mesh[] = [];
      if (is1Ph) {
        const capCan = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.72, 20), palette.stainless);
        capCan.rotation.z = Math.PI / 2;
        capCan.position.set(0, 1.16, 0);
        root.add(capCan);
      } else if (is6T) {
        const tBox = createCutawayBoxHousing(1.15, 0.56, 0.85, 0.08, palette.housing, palette.cutRim);
        tBox.position.set(0, 1.24, 0);
        root.add(tBox);
        for (let col = -1; col <= 1; col += 1) {
          for (const rowZ of [-0.18, 0.18]) {
            const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.22, 12), palette.brass);
            stud.position.set(col * 0.3, 1.15, rowZ);
            root.add(stud);
          }
          const dBar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.42), palette.copper);
          dBar.position.set(col * 0.3, 1.22, 0);
          root.add(dBar);
          deltaLinks.push(dBar);
        }
        const sBar = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.05, 0.12), palette.copper);
        sBar.position.set(0, 1.22, -0.18);
        root.add(sBar);
        starLinks = [sBar];
      }

      // Spinning Rotor + Shaft + Commutator/End Rings + Cooling Fan
      const rotorGroup = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 3.4, 20), palette.stainless);
      shaft.rotation.z = Math.PI / 2;
      shaft.position.x = 0.2;
      rotorGroup.add(shaft);

      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 1.25, 24), palette.ironCore);
      core.rotation.z = Math.PI / 2;
      rotorGroup.add(core);

      // Visible rotor bars / commutator segments so spinning is unmistakably clear!
      const barCount = 8;
      for (let i = 0; i < barCount; i += 1) {
        const a = (i / barCount) * Math.PI * 2;
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(1.3, 0.05, 0.07),
          isDC ? palette.copper : palette.stainless,
        );
        bar.position.set(0, Math.cos(a) * 0.52, Math.sin(a) * 0.52);
        rotorGroup.add(bar);
      }

      if (isDC) {
        const comm = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.32, 16), palette.copper);
        comm.rotation.z = Math.PI / 2;
        comm.position.x = 0.85;
        rotorGroup.add(comm);
      } else {
        // Rear cooling fan blades
        for (let b = 0; b < 6; b += 1) {
          const blade = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.65, 0.1), palette.stainless);
          blade.position.x = -0.92;
          blade.rotation.x = (b / 6) * Math.PI;
          rotorGroup.add(blade);
        }
      }
      root.add(rotorGroup);

      const cover = createCylinderFrontCover(0.98, frameLen, palette.coverShell, 'x');
      root.add(cover);

      let spinSpeed = 0;
      return {
        root,
        palette,
        update: (dt, _elapsed, state) => {
          updateCoverCutaway(cover, palette.coverShell, state.cutawayOpen, dt, 0.92);
          const running = state.primaryActive || (is6T && state.secondaryActive);
          const reverseDir = (isDC || type === 'motor_3ph') && state.secondaryActive;
          const targetSpeed = !running ? 0 : reverseDir ? -10 : is6T && !state.secondaryActive ? 6 : 10;
          spinSpeed = THREE.MathUtils.damp(spinSpeed, targetSpeed, 4, dt);
          rotorGroup.rotation.x += spinSpeed * dt;

          if (is6T) {
            const isDelta = state.secondaryActive;
            for (const s of starLinks) s.visible = !isDelta;
            for (const d of deltaLinks) d.visible = isDelta;
          }
        },
      };
    }
  }
}
