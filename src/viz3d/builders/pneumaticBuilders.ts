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

function addPortFitting(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  palette: ReturnType<typeof createMaterialPalette>,
  rotZ = 0,
): THREE.Mesh {
  const fitting = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.13, 0.24, 16),
    palette.brass,
  );
  fitting.position.set(x, y, z);
  fitting.rotation.z = rotZ;
  fitting.castShadow = true;
  parent.add(fitting);

  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.13, 0.07, 16),
    palette.blueInsulation,
  );
  collar.position.set(x, y - (rotZ === 0 ? 0.1 : 0), z);
  collar.rotation.z = rotZ;
  parent.add(collar);
  return fitting;
}

export function buildPneumaticCutaway(type: string): CutawayAssembly {
  const root = new THREE.Group();
  const palette = createMaterialPalette();

  switch (type) {
    case 'cylinder_single':
    case 'cylinder_double': {
      const isSingle = type === 'cylinder_single';
      const barrelLen = 3.2;
      const barrelGeo = createCutawayTubeGeometry(0.62, 0.5, barrelLen, Math.PI * 0.28, Math.PI * 1.72);
      const barrel = new THREE.Mesh(barrelGeo, palette.housingLight);
      barrel.rotation.y = Math.PI / 2;
      barrel.castShadow = true;
      barrel.receiveShadow = true;
      root.add(barrel);

      // Crimson cut rim accent along front cutaway edges
      const rimTop = new THREE.Mesh(new THREE.BoxGeometry(barrelLen, 0.03, 0.08), palette.cutRim);
      rimTop.position.set(0, 0.43, 0.34);
      rimTop.rotation.x = -0.35;
      root.add(rimTop);

      const rimBot = new THREE.Mesh(new THREE.BoxGeometry(barrelLen, 0.03, 0.08), palette.cutRim);
      rimBot.position.set(0, -0.43, 0.34);
      rimBot.rotation.x = 0.35;
      root.add(rimBot);

      // Left & right end caps
      const capLeft = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.32, 1.32), palette.housing);
      capLeft.position.set(-barrelLen / 2 - 0.1, 0, 0);
      capLeft.castShadow = true;
      root.add(capLeft);

      const capRight = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.32, 1.32), palette.housing);
      capRight.position.set(barrelLen / 2 + 0.1, 0, 0);
      capRight.castShadow = true;
      root.add(capRight);

      // Bronze front rod bushing
      const bushing = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.34, 24), palette.brass);
      bushing.rotation.z = Math.PI / 2;
      bushing.position.set(barrelLen / 2 + 0.12, 0, 0);
      root.add(bushing);

      // Pneumatic ports A (left) and B (right, if double acting; vent if single)
      addPortFitting(root, -barrelLen / 2 + 0.22, -0.72, 0, palette);
      if (!isSingle) {
        addPortFitting(root, barrelLen / 2 - 0.22, -0.72, 0, palette);
      } else {
        const breather = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.18, 12), palette.sinterBronze);
        breather.position.set(barrelLen / 2 - 0.22, -0.7, 0);
        root.add(breather);
      }

      // Chamber air glow volumes
      const chamberAGeo = new THREE.CylinderGeometry(0.47, 0.47, 1, 24);
      const chamberAMat = palette.pneuHigh.clone();
      const chamberA = new THREE.Mesh(chamberAGeo, chamberAMat);
      chamberA.rotation.z = Math.PI / 2;
      root.add(chamberA);

      const chamberBMat = palette.pneuHigh.clone();
      const chamberB = new THREE.Mesh(chamberAGeo, chamberBMat);
      chamberB.rotation.z = Math.PI / 2;
      root.add(chamberB);

      // Moving Piston + dual O-rings + magnetic ring + stainless rod
      const pistonGroup = new THREE.Group();
      const pistonHead = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.42, 28), palette.stainless);
      pistonHead.rotation.z = Math.PI / 2;
      pistonGroup.add(pistonHead);

      const ringGeo = new THREE.TorusGeometry(0.475, 0.036, 10, 28);
      const sealL = new THREE.Mesh(ringGeo, palette.rubber);
      sealL.rotation.y = Math.PI / 2;
      sealL.position.x = -0.14;
      pistonGroup.add(sealL);

      const sealR = new THREE.Mesh(ringGeo, palette.rubber);
      sealR.rotation.y = Math.PI / 2;
      sealR.position.x = 0.14;
      pistonGroup.add(sealR);

      const magnetBand = new THREE.Mesh(new THREE.CylinderGeometry(0.485, 0.485, 0.08, 28), palette.redPlastic);
      magnetBand.rotation.z = Math.PI / 2;
      pistonGroup.add(magnetBand);

      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 3.2, 24), palette.stainless);
      rod.rotation.z = Math.PI / 2;
      rod.position.x = 1.68;
      rod.castShadow = true;
      pistonGroup.add(rod);

      const clevis = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.24, 16), palette.housing);
      clevis.rotation.z = Math.PI / 2;
      clevis.position.x = 3.26;
      pistonGroup.add(clevis);

      root.add(pistonGroup);

      // Optional single-acting return spring
      let springMesh: THREE.Mesh | null = null;
      if (isSingle) {
        const springGeo = createHelixSpringGeometry(0.32, 2.1, 10, 0.035);
        springMesh = new THREE.Mesh(springGeo, palette.spring);
        springMesh.rotation.z = Math.PI / 2;
        root.add(springMesh);
      }

      const flowInA = createBeadTrack(
        root,
        6,
        new THREE.Vector3(-barrelLen / 2 + 0.22, -0.82, 0),
        new THREE.Vector3(-barrelLen / 2 + 0.22, -0.1, 0),
        0x38bdf8,
      );
      const flowInB = createBeadTrack(
        root,
        6,
        new THREE.Vector3(barrelLen / 2 - 0.22, -0.82, 0),
        new THREE.Vector3(barrelLen / 2 - 0.22, -0.1, 0),
        0x38bdf8,
      );

      const cover = createCylinderFrontCover(0.62, barrelLen, palette.coverShell, 'x');
      root.add(cover);

      let stroke = 0;
      root.position.set(-0.35, 0, 0);

      return {
        root,
        palette,
        update: (dt, elapsed, state) => {
          updateCoverCutaway(cover, palette.coverShell, state.cutawayOpen, dt, 0.92);
          const targetStroke = isSingle
            ? state.primaryActive
              ? 1
              : 0
            : state.primaryActive && !state.secondaryActive
              ? 1
              : state.secondaryActive && !state.primaryActive
                ? 0
                : stroke;
          stroke = THREE.MathUtils.damp(stroke, targetStroke, 4.5, dt);

          const minX = -barrelLen / 2 + 0.34;
          const maxX = barrelLen / 2 - 0.42;
          const pistonX = THREE.MathUtils.lerp(minX, maxX, stroke);
          pistonGroup.position.x = pistonX;

          // Update Chamber A size & opacity
          const lenA = Math.max(0.08, pistonX - 0.2 - (-barrelLen / 2 + 0.02));
          chamberA.scale.set(1, lenA, 1);
          chamberA.position.x = -barrelLen / 2 + 0.02 + lenA / 2;
          chamberAMat.opacity = THREE.MathUtils.damp(
            chamberAMat.opacity,
            state.primaryActive ? 0.38 : 0.04,
            7,
            dt,
          );

          // Update Chamber B size & opacity
          const lenB = Math.max(0.08, barrelLen / 2 - 0.02 - (pistonX + 0.2));
          chamberB.scale.set(1, lenB, 1);
          chamberB.position.x = pistonX + 0.2 + lenB / 2;
          chamberBMat.opacity = THREE.MathUtils.damp(
            chamberBMat.opacity,
            !isSingle && state.secondaryActive ? 0.38 : 0.04,
            7,
            dt,
          );

          if (springMesh) {
            const springLen = Math.max(0.45, barrelLen / 2 - 0.08 - (pistonX + 0.22));
            springMesh.scale.y = springLen / 2.1;
            springMesh.position.x = pistonX + 0.22 + springLen / 2;
          }

          updateBeadTrack(flowInA, state.primaryActive && stroke < 0.96, 1.4, elapsed, dt, false);
          updateBeadTrack(
            flowInB,
            !isSingle && state.secondaryActive && stroke > 0.04,
            1.4,
            elapsed,
            dt,
            false,
          );
        },
      };
    }

    case 'valve_32':
    case 'valve_32_manual':
    case 'valve_32_solenoid':
    case 'valve_42':
    case 'valve_43':
    case 'valve_52':
    case 'valve_52_single':
    case 'valve_52_double':
    case 'valve_53':
    case 'valve_53_center': {
      const is3Port =
        type === 'valve_32' || type === 'valve_32_manual' || type === 'valve_32_solenoid';
      const is4Port = type === 'valve_42' || type === 'valve_43';
      const isManual = type === 'valve_32_manual';
      const hasRightSolenoid =
        type === 'valve_43' ||
        type === 'valve_52_double' ||
        type === 'valve_53' ||
        type === 'valve_53_center';
      const isCenter53 = type === 'valve_43' || type === 'valve_53' || type === 'valve_53_center';
      const bodyW = is3Port ? 2.4 : is4Port ? 2.8 : 3.1;

      const body = createCutawayBoxHousing(bodyW, 1.25, 1.0, 0.14, palette.housingLight, palette.cutRim);
      root.add(body);

      // Internal bore lands (stationary separator rings inside valve gallery)
      const landCount = is3Port ? 2 : is4Port ? 3 : 4;
      for (let i = 0; i < landCount; i += 1) {
        const lx = -bodyW * 0.28 + (i / Math.max(1, landCount - 1)) * (bodyW * 0.56);
        const boreRing = new THREE.Mesh(
          new THREE.CylinderGeometry(0.28, 0.28, 0.12, 20, 1, true, Math.PI * 0.35, Math.PI * 1.3),
          palette.brass,
        );
        boreRing.rotation.z = Math.PI / 2;
        boreRing.position.set(lx, 0, 0);
        root.add(boreRing);
      }

      // Port drill holes on top & bottom
      if (is3Port) {
        addPortFitting(root, 0, -0.74, 0, palette); // Port 1
        addPortFitting(root, 0.65, -0.74, 0, palette); // Port 3
        addPortFitting(root, 0, 0.74, 0, palette, Math.PI); // Port 2
      } else if (is4Port) {
        addPortFitting(root, -0.55, -0.74, 0, palette); // Port 1
        addPortFitting(root, 0.55, -0.74, 0, palette); // Port 3 (shared exhaust)
        addPortFitting(root, -0.55, 0.74, 0, palette, Math.PI); // Port 4
        addPortFitting(root, 0.55, 0.74, 0, palette, Math.PI); // Port 2
      } else {
        addPortFitting(root, 0, -0.74, 0, palette); // Port 1
        addPortFitting(root, -0.75, -0.74, 0, palette); // Port 3
        addPortFitting(root, 0.75, -0.74, 0, palette); // Port 5
        addPortFitting(root, -0.45, 0.74, 0, palette, Math.PI); // Port 2
        addPortFitting(root, 0.45, 0.74, 0, palette, Math.PI); // Port 4
      }

      // Sliding multi-land Spool
      const spoolGroup = new THREE.Group();
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.085, bodyW + 0.15, 20),
        palette.stainless,
      );
      stem.rotation.z = Math.PI / 2;
      spoolGroup.add(stem);

      const landOffsets = is3Port
        ? [-0.52, 0.18, 0.68]
        : is4Port
          ? [-0.82, 0, 0.82]
          : [-0.95, -0.32, 0.32, 0.95];
      for (const ox of landOffsets) {
        const land = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.2, 24), palette.stainless);
        land.rotation.z = Math.PI / 2;
        land.position.x = ox;
        spoolGroup.add(land);

        const oring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 10, 22), palette.rubber);
        oring.rotation.y = Math.PI / 2;
        oring.position.x = ox;
        spoolGroup.add(oring);
      }
      root.add(spoolGroup);

      // Left Actuator: Manual button OR Solenoid 14 cutaway
      const leftActGroup = new THREE.Group();
      leftActGroup.position.set(-bodyW / 2 - 0.55, 0, 0);
      let leftPlunger: THREE.Mesh | null = null;
      const leftFluxMat = palette.fluxGlow.clone();
      if (isManual) {
        const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.35, 20), palette.housing);
        collar.rotation.z = Math.PI / 2;
        leftActGroup.add(collar);

        leftPlunger = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.45, 20), palette.greenPlastic);
        leftPlunger.rotation.z = Math.PI / 2;
        leftPlunger.position.x = -0.2;
        leftActGroup.add(leftPlunger);
      } else {
        const solBox = createCutawayBoxHousing(0.95, 0.95, 0.85, 0.1, palette.housing, palette.cutRim);
        leftActGroup.add(solBox);
        const coil = new THREE.Mesh(
          createCutawayTubeGeometry(0.32, 0.16, 0.64, Math.PI * 0.28, Math.PI * 1.72),
          palette.copper,
        );
        coil.rotation.y = Math.PI / 2;
        leftActGroup.add(coil);
        leftPlunger = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.65, 20), palette.ironCore);
        leftPlunger.rotation.z = Math.PI / 2;
        leftActGroup.add(leftPlunger);

        const flux = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12), leftFluxMat);
        leftActGroup.add(flux);
      }
      root.add(leftActGroup);

      // Right Actuator: Return spring, Double Solenoid 12, or Dual Centering Springs + Solenoid 12
      const rightActGroup = new THREE.Group();
      rightActGroup.position.set(bodyW / 2 + 0.52, 0, 0);
      let rightSpring: THREE.Mesh | null = null;
      let leftSpring53: THREE.Mesh | null = null;
      let rightPlunger: THREE.Mesh | null = null;
      const rightFluxMat = palette.fluxGlow.clone();

      if (!hasRightSolenoid) {
        const cap = createCutawayBoxHousing(0.75, 0.85, 0.85, 0.1, palette.housing, palette.cutRim);
        rightActGroup.add(cap);
        rightSpring = new THREE.Mesh(createHelixSpringGeometry(0.18, 0.56, 6, 0.028), palette.spring);
        rightSpring.rotation.z = Math.PI / 2;
        rightActGroup.add(rightSpring);
      } else {
        const solR = createCutawayBoxHousing(0.95, 0.95, 0.85, 0.1, palette.housing, palette.cutRim);
        rightActGroup.add(solR);
        const coilR = new THREE.Mesh(
          createCutawayTubeGeometry(0.32, 0.16, 0.64, Math.PI * 0.28, Math.PI * 1.72),
          palette.copper,
        );
        coilR.rotation.y = Math.PI / 2;
        rightActGroup.add(coilR);
        rightPlunger = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.65, 20), palette.ironCore);
        rightPlunger.rotation.z = Math.PI / 2;
        rightActGroup.add(rightPlunger);

        const fluxR = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12), rightFluxMat);
        rightActGroup.add(fluxR);

        if (isCenter53) {
          rightSpring = new THREE.Mesh(createHelixSpringGeometry(0.18, 0.36, 4, 0.025), palette.spring);
          rightSpring.rotation.z = Math.PI / 2;
          rightSpring.position.x = -0.25;
          rightActGroup.add(rightSpring);

          leftSpring53 = new THREE.Mesh(createHelixSpringGeometry(0.18, 0.36, 4, 0.025), palette.spring);
          leftSpring53.rotation.z = Math.PI / 2;
          leftSpring53.position.x = 0.25;
          leftActGroup.add(leftSpring53);
        }
      }
      root.add(rightActGroup);

      // Flow particle tracks showing air routing
      const trackActive = createBeadTrack(
        root,
        6,
        new THREE.Vector3(0, -0.68, 0.12),
        is3Port ? new THREE.Vector3(0, 0.68, 0.12) : new THREE.Vector3(0.45, 0.68, 0.12),
        0x38bdf8,
      );
      const trackIdle = createBeadTrack(
        root,
        6,
        is3Port ? new THREE.Vector3(0, 0.68, 0.12) : new THREE.Vector3(0, -0.68, 0.12),
        is3Port ? new THREE.Vector3(0.65, -0.68, 0.12) : new THREE.Vector3(-0.45, 0.68, 0.12),
        0x7dd3fc,
      );

      const cover = createFrontCover(bodyW, 1.25, 0.08, 0.5, palette.coverShell);
      root.add(cover);

      let spoolShift = isCenter53 ? 0 : -1; // -1 = left rest, 0 = center (5/3), +1 = right shifted
      return {
        root,
        palette,
        update: (dt, elapsed, state) => {
          updateCoverCutaway(cover, palette.coverShell, state.cutawayOpen, dt, 0.92);

          let target = spoolShift;
          if (isCenter53) {
            if (state.primaryActive && !state.secondaryActive) target = 1;
            else if (state.secondaryActive && !state.primaryActive) target = -1;
            else target = 0;
          } else if (type === 'valve_52_double') {
            if (state.primaryActive && !state.secondaryActive) target = 1;
            else if (state.secondaryActive && !state.primaryActive) target = -1;
          } else {
            target = state.primaryActive ? 1 : -1;
          }

          spoolShift = THREE.MathUtils.damp(spoolShift, target, 9, dt);
          spoolGroup.position.x = spoolShift * 0.26;

          if (leftPlunger) {
            leftPlunger.position.x = isManual
              ? -0.2 + (spoolShift > 0 ? 0.18 : 0)
              : spoolShift * 0.16;
          }
          if (rightPlunger) {
            rightPlunger.position.x = spoolShift * 0.16;
          }
          leftFluxMat.opacity = THREE.MathUtils.damp(
            leftFluxMat.opacity,
            !isManual && state.primaryActive ? 0.45 : 0,
            8,
            dt,
          );
          rightFluxMat.opacity = THREE.MathUtils.damp(
            rightFluxMat.opacity,
            hasRightSolenoid && state.secondaryActive ? 0.45 : 0,
            8,
            dt,
          );

          if (rightSpring) {
            rightSpring.scale.y = 1 - spoolShift * 0.28;
          }
          if (leftSpring53) {
            leftSpring53.scale.y = 1 + spoolShift * 0.28;
          }

          const showRightRoute = spoolShift > 0.25;
          const showLeftRoute = spoolShift < -0.25;
          updateBeadTrack(trackActive, showRightRoute, 1.5, elapsed, dt);
          updateBeadTrack(trackIdle, showLeftRoute, 1.5, elapsed, dt);
        },
      };
    }

    case 'pressure_gauge': {
      const caseTube = new THREE.Mesh(
        createCutawayTubeGeometry(1.1, 0.96, 0.48, Math.PI * 0.35, Math.PI * 1.65),
        palette.housing,
      );
      caseTube.castShadow = true;
      root.add(caseTube);

      // Rear cream dial plate with scale arcs
      const dialBack = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.06, 36), palette.silver);
      dialBack.rotation.x = Math.PI / 2;
      dialBack.position.z = -0.18;
      root.add(dialBack);

      // Scale ticks (10 ticks along 240 deg)
      for (let i = 0; i <= 10; i += 1) {
        const ang = THREE.MathUtils.degToRad(210 - i * 24);
        const tick = new THREE.Mesh(
          new THREE.BoxGeometry(0.03, i % 2 === 0 ? 0.14 : 0.08, 0.02),
          i >= 8 ? palette.redPlastic : palette.ironCore,
        );
        tick.position.set(Math.cos(ang) * 0.78, Math.sin(ang) * 0.78, -0.13);
        tick.rotation.z = ang - Math.PI / 2;
        root.add(tick);
      }

      // Bottom inlet stem
      addPortFitting(root, 0, -1.25, 0, palette);

      // C-shaped brass Bourdon tube inside
      const bourdonGroup = new THREE.Group();
      const bourdon = new THREE.Mesh(
        new THREE.TorusGeometry(0.56, 0.068, 12, 32, Math.PI * 1.38),
        palette.brass,
      );
      bourdon.rotation.z = -Math.PI * 0.22;
      bourdonGroup.add(bourdon);
      root.add(bourdonGroup);

      // Brass toothed sector + center pinion + red needle
      const sectorPivot = new THREE.Group();
      sectorPivot.position.set(0.18, -0.25, 0.04);
      const sectorArm = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.04), palette.brass);
      sectorArm.position.x = -0.14;
      sectorPivot.add(sectorArm);
      root.add(sectorPivot);

      const needlePivot = new THREE.Group();
      needlePivot.position.set(0, 0, 0.1);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.1, 16), palette.brass);
      hub.rotation.x = Math.PI / 2;
      needlePivot.add(hub);
      const needle = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.74, 0.03), palette.redPlastic);
      needle.position.y = 0.28;
      needlePivot.add(needle);
      root.add(needlePivot);

      const cover = new THREE.Mesh(new THREE.CylinderGeometry(1.04, 1.04, 0.08, 36), palette.coverGlass);
      cover.rotation.x = Math.PI / 2;
      cover.position.z = 0.26;
      cover.userData.baseZ = 0.26;
      root.add(cover);

      let pressureLevel = 0;
      return {
        root,
        palette,
        update: (dt, _elapsed, state) => {
          updateCoverCutaway(cover, palette.coverGlass, state.cutawayOpen, dt, 0.42);
          pressureLevel = THREE.MathUtils.damp(pressureLevel, state.primaryActive ? 1 : 0, 5, dt);

          // Bourdon tube slightly uncoils under pressure
          bourdonGroup.scale.set(1 + pressureLevel * 0.05, 1 + pressureLevel * 0.05, 1);
          sectorPivot.rotation.z = pressureLevel * 0.45;
          // Sweep needle from 0 bar (+120 deg) to 6 bar (-60 deg)
          needlePivot.rotation.z = THREE.MathUtils.degToRad(120 - pressureLevel * 180);
        },
      };
    }

    case 'compressor': {
      const crankcase = createCutawayBoxHousing(1.6, 1.1, 1.0, 0.12, palette.housing, palette.cutRim);
      crankcase.position.y = -0.45;
      root.add(crankcase);

      const cylWall = new THREE.Mesh(
        createCutawayTubeGeometry(0.55, 0.44, 1.15, Math.PI * 0.28, Math.PI * 1.72),
        palette.housingLight,
      );
      cylWall.rotation.x = Math.PI / 2;
      cylWall.position.y = 0.62;
      root.add(cylWall);

      const head = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.26, 1.0), palette.housing);
      head.position.y = 1.28;
      root.add(head);
      addPortFitting(root, 0.72, 1.28, 0, palette, -Math.PI / 2);

      // Crankshaft + eccentric disc
      const crankGroup = new THREE.Group();
      crankGroup.position.set(0, -0.45, 0);
      const flywheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.16, 24), palette.ironCore);
      flywheel.rotation.x = Math.PI / 2;
      flywheel.position.z = -0.25;
      crankGroup.add(flywheel);

      const crankPin = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.26, 16), palette.brass);
      crankPin.rotation.x = Math.PI / 2;
      crankPin.position.set(0, 0.24, 0);
      crankGroup.add(crankPin);
      root.add(crankGroup);

      // Con-rod & Piston
      const conRod = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.9, 0.12), palette.stainless);
      root.add(conRod);

      const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.34, 24), palette.stainless);
      root.add(piston);

      const beadOut = createBeadTrack(
        root,
        5,
        new THREE.Vector3(0.4, 1.28, 0.15),
        new THREE.Vector3(1.5, 1.28, 0.15),
        0x38bdf8,
      );

      const cover = createFrontCover(1.6, 2.2, 0.08, 0.56, palette.coverShell);
      cover.position.y = 0.1;
      cover.userData.baseY = 0.1;
      root.add(cover);

      let angle = 0;
      let speed = 0;
      return {
        root,
        palette,
        update: (dt, elapsed, state) => {
          updateCoverCutaway(cover, palette.coverShell, state.cutawayOpen, dt, 0.9);
          speed = THREE.MathUtils.damp(speed, state.primaryActive ? 8.5 : 0, 4, dt);
          angle += speed * dt;
          crankGroup.rotation.z = angle;

          const pinX = -Math.sin(angle) * 0.24;
          const pinY = -0.45 + Math.cos(angle) * 0.24;
          const pistonY = 0.62 + Math.cos(angle) * 0.24;
          piston.position.y = pistonY;

          conRod.position.set(pinX * 0.5, (pinY + pistonY) * 0.5, 0);
          conRod.rotation.z = Math.atan2(-pinX, pistonY - pinY);

          updateBeadTrack(beadOut, state.primaryActive, 1.7, elapsed, dt);
        },
      };
    }

    case 'frl_unit': {
      // Top Regulator body + Bottom polycarbonate filter bowl
      const regBody = createCutawayBoxHousing(1.4, 0.95, 0.95, 0.12, palette.housing, palette.cutRim);
      regBody.position.y = 0.45;
      root.add(regBody);

      addPortFitting(root, -0.82, 0.45, 0, palette, Math.PI / 2);
      addPortFitting(root, 0.82, 0.45, 0, palette, -Math.PI / 2);

      // Adjustment knob + spring + diaphragm
      const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.34, 20), palette.ironCore);
      knob.position.y = 1.08;
      root.add(knob);

      const regSpring = new THREE.Mesh(createHelixSpringGeometry(0.18, 0.42, 5, 0.025), palette.spring);
      regSpring.position.y = 0.65;
      root.add(regSpring);

      const diaphragm = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.06, 24), palette.rubber);
      diaphragm.position.y = 0.36;
      root.add(diaphragm);

      // Filter bowl & sintered bronze core
      const bowl = new THREE.Mesh(
        createCutawayTubeGeometry(0.56, 0.48, 1.05, Math.PI * 0.28, Math.PI * 1.72),
        palette.coverGlass,
      );
      bowl.rotation.x = Math.PI / 2;
      bowl.position.y = -0.58;
      root.add(bowl);

      const filterCore = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.72, 24), palette.sinterBronze);
      filterCore.position.y = -0.52;
      root.add(filterCore);

      const airBeads = createBeadTrack(
        root,
        6,
        new THREE.Vector3(-0.7, 0.45, 0.12),
        new THREE.Vector3(0.7, 0.45, 0.12),
        0x38bdf8,
      );

      const cover = createFrontCover(1.4, 1.9, 0.08, 0.56, palette.coverShell);
      cover.position.y = -0.1;
      cover.userData.baseY = -0.1;
      root.add(cover);

      return {
        root,
        palette,
        update: (dt, elapsed, state) => {
          updateCoverCutaway(cover, palette.coverShell, state.cutawayOpen, dt, 0.88);
          const press = state.primaryActive ? 1 : 0;
          diaphragm.position.y = THREE.MathUtils.damp(diaphragm.position.y, 0.36 + press * 0.08, 8, dt);
          regSpring.scale.y = THREE.MathUtils.damp(regSpring.scale.y, 1 - press * 0.22, 8, dt);
          updateBeadTrack(airBeads, state.primaryActive, 1.4, elapsed, dt);
        },
      };
    }

    case 'manifold_3':
    case 'exhaust_vent':
    case 'port_plug': {
      if (type === 'manifold_3') {
        const block = createCutawayBoxHousing(2.4, 0.9, 0.9, 0.14, palette.housingLight, palette.cutRim);
        root.add(block);
        addPortFitting(root, -1.3, 0, 0, palette, Math.PI / 2);
        addPortFitting(root, -0.55, 0.56, 0, palette, Math.PI);
        addPortFitting(root, 0, 0.56, 0, palette, Math.PI);
        addPortFitting(root, 0.55, 0.56, 0, palette, Math.PI);

        const chamberMat = palette.pneuHigh.clone();
        const plenum = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.48, 0.52), chamberMat);
        root.add(plenum);

        const beads = createBeadTrack(
          root,
          6,
          new THREE.Vector3(-1.1, 0, 0.1),
          new THREE.Vector3(0.9, 0, 0.1),
          0x38bdf8,
        );
        const cover = createFrontCover(2.4, 0.9, 0.08, 0.48, palette.coverShell);
        root.add(cover);
        return {
          root,
          palette,
          update: (dt, elapsed, state) => {
            updateCoverCutaway(cover, palette.coverShell, state.cutawayOpen, dt);
            chamberMat.opacity = THREE.MathUtils.damp(chamberMat.opacity, state.primaryActive ? 0.4 : 0.04, 8, dt);
            updateBeadTrack(beads, state.primaryActive, 1.5, elapsed, dt);
          },
        };
      }

      if (type === 'exhaust_vent') {
        const hexBase = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.42, 6), palette.brass);
        hexBase.position.y = -0.55;
        root.add(hexBase);
        const cone = new THREE.Mesh(
          createCutawayTubeGeometry(0.42, 0.18, 0.95, Math.PI * 0.28, Math.PI * 1.72),
          palette.sinterBronze,
        );
        cone.rotation.x = Math.PI / 2;
        cone.position.y = 0.15;
        root.add(cone);

        const airBeadsL = createBeadTrack(root, 4, new THREE.Vector3(0, 0.05, 0.1), new THREE.Vector3(-0.9, 0.6, 0.2), 0x7dd3fc, 0.036);
        const airBeadsR = createBeadTrack(root, 4, new THREE.Vector3(0, 0.05, 0.1), new THREE.Vector3(0.9, 0.6, 0.2), 0x7dd3fc, 0.036);
        const cover = createCylinderFrontCover(0.44, 0.95, palette.sinterBronze, 'y');
        cover.position.y = 0.15;
        cover.userData.baseY = 0.15;
        root.add(cover);

        return {
          root,
          palette,
          update: (dt, elapsed, state) => {
            updateCoverCutaway(cover, palette.sinterBronze, state.cutawayOpen, dt, 0.92);
            updateBeadTrack(airBeadsL, state.primaryActive, 1.2, elapsed, dt);
            updateBeadTrack(airBeadsR, state.primaryActive, 1.2, elapsed, dt);
          },
        };
      }

      // port_plug
      const hexHead = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.36, 6), palette.brass);
      hexHead.position.y = 0.45;
      root.add(hexHead);
      const threadBody = new THREE.Mesh(
        createCutawayTubeGeometry(0.4, 0.1, 0.72, Math.PI * 0.28, Math.PI * 1.72),
        palette.stainless,
      );
      threadBody.rotation.x = Math.PI / 2;
      threadBody.position.y = -0.1;
      root.add(threadBody);
      const oRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 12, 28), palette.rubber);
      oRing.rotation.x = Math.PI / 2;
      oRing.position.y = 0.26;
      root.add(oRing);
      const blockedMat = palette.pneuHigh.clone();
      const trappedAir = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.42, 20), blockedMat);
      trappedAir.position.y = -0.68;
      root.add(trappedAir);

      return {
        root,
        palette,
        update: (dt, _elapsed, state) => {
          blockedMat.opacity = THREE.MathUtils.damp(blockedMat.opacity, state.primaryActive ? 0.5 : 0.05, 8, dt);
          oRing.scale.setScalar(state.primaryActive ? 1.05 : 1.0);
        },
      };
    }

    case 'flow_control':
    case 'check_valve': {
      const isFlow = type === 'flow_control';
      const body = createCutawayBoxHousing(2.3, 1.2, 0.95, 0.14, palette.housingLight, palette.cutRim);
      root.add(body);
      addPortFitting(root, -1.26, 0, 0, palette, Math.PI / 2);
      addPortFitting(root, 1.26, 0, 0, palette, -Math.PI / 2);

      // Conical seat
      const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.14, 0.24, 20), palette.brass);
      seat.rotation.z = Math.PI / 2;
      seat.position.set(-0.22, isFlow ? -0.18 : 0, 0);
      root.add(seat);

      // Check ball + spring
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 16), palette.stainless);
      ball.position.set(0.08, isFlow ? -0.18 : 0, 0);
      root.add(ball);

      const spring = new THREE.Mesh(createHelixSpringGeometry(0.14, 0.45, 5, 0.024), palette.spring);
      spring.rotation.z = Math.PI / 2;
      spring.position.set(0.45, isFlow ? -0.18 : 0, 0);
      root.add(spring);

      // Tapered throttle needle screw (for flow_control)
      let needleGroup: THREE.Group | null = null;
      if (isFlow) {
        needleGroup = new THREE.Group();
        const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.26, 16), palette.blueInsulation);
        knob.position.y = 0.85;
        needleGroup.add(knob);
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.65, 16), palette.brass);
        shaft.position.y = 0.45;
        needleGroup.add(shaft);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 16), palette.brass);
        tip.rotation.x = Math.PI;
        tip.position.y = 0.12;
        needleGroup.add(tip);
        root.add(needleGroup);
      }

      const beadsFwd = createBeadTrack(
        root,
        6,
        new THREE.Vector3(-1.05, isFlow ? 0.12 : 0, 0.1),
        new THREE.Vector3(1.05, isFlow ? 0.12 : 0, 0.1),
        0x38bdf8,
      );
      const cover = createFrontCover(2.3, 1.2, 0.08, 0.5, palette.coverShell);
      root.add(cover);

      return {
        root,
        palette,
        update: (dt, elapsed, state) => {
          updateCoverCutaway(cover, palette.coverShell, state.cutawayOpen, dt);
          const forward = state.primaryActive && !state.secondaryActive;
          const reverse = state.secondaryActive;
          // In check_valve: primary pushes ball right (open); secondary pushes ball left onto seat (closed).
          // In flow_control: primary = metered (check closed, goes slow top needle gap), secondary = free return via check ball open!
          const ballOpen = isFlow ? reverse : forward;
          const targetBallX = ballOpen ? 0.28 : -0.02;
          ball.position.x = THREE.MathUtils.damp(ball.position.x, targetBallX, 10, dt);
          spring.scale.y = THREE.MathUtils.damp(spring.scale.y, ballOpen ? 0.6 : 1.0, 10, dt);

          if (needleGroup) {
            needleGroup.position.y = THREE.MathUtils.damp(needleGroup.position.y, forward ? 0.08 : 0.18, 6, dt);
          }

          updateBeadTrack(
            beadsFwd,
            forward || (isFlow && reverse),
            isFlow && forward ? 0.55 : 1.5,
            elapsed,
            dt,
            isFlow && reverse,
          );
        },
      };
    }

    case 'shuttle_or':
    case 'dual_pressure_and':
    default: {
      const isAnd = type === 'dual_pressure_and';
      const body = createCutawayBoxHousing(2.4, 1.15, 0.95, 0.14, palette.housingLight, palette.cutRim);
      root.add(body);
      addPortFitting(root, -1.3, 0, 0, palette, Math.PI / 2); // Inlet 1
      addPortFitting(root, 1.3, 0, 0, palette, -Math.PI / 2); // Inlet 1b
      addPortFitting(root, 0, 0.72, 0, palette, Math.PI); // Outlet 2

      // Moving shuttle element: Sphere for OR, H-Spool for AND
      const shuttleGroup = new THREE.Group();
      if (!isAnd) {
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 18), palette.stainless);
        shuttleGroup.add(ball);
      } else {
        const hBar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.95, 20), palette.stainless);
        hBar.rotation.z = Math.PI / 2;
        shuttleGroup.add(hBar);
        const discL = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.12, 20), palette.stainless);
        discL.rotation.z = Math.PI / 2;
        discL.position.x = -0.45;
        shuttleGroup.add(discL);
        const discR = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.12, 20), palette.stainless);
        discR.rotation.z = Math.PI / 2;
        discR.position.x = 0.45;
        shuttleGroup.add(discR);
      }
      root.add(shuttleGroup);

      const beadsOut = createBeadTrack(
        root,
        5,
        new THREE.Vector3(0, 0, 0.1),
        new THREE.Vector3(0, 0.7, 0.1),
        0x38bdf8,
      );
      const cover = createFrontCover(2.4, 1.15, 0.08, 0.5, palette.coverShell);
      root.add(cover);

      return {
        root,
        palette,
        update: (dt, elapsed, state) => {
          updateCoverCutaway(cover, palette.coverShell, state.cutawayOpen, dt);
          let targetX = 0;
          let outletOpen = false;
          if (!isAnd) {
            if (state.primaryActive && !state.secondaryActive) {
              targetX = 0.55; // seals right inlet 1b
              outletOpen = true;
            } else if (state.secondaryActive) {
              targetX = -0.55; // seals left inlet 1
              outletOpen = true;
            }
          } else {
            // AND valve: primary alone pushes spool right sealing outlet 2! Both active (secondaryActive) balances at center & opens!
            if (state.secondaryActive) {
              targetX = 0;
              outletOpen = true;
            } else if (state.primaryActive) {
              targetX = 0.46;
              outletOpen = false;
            }
          }
          shuttleGroup.position.x = THREE.MathUtils.damp(shuttleGroup.position.x, targetX, 10, dt);
          updateBeadTrack(beadsOut, outletOpen, 1.6, elapsed, dt);
        },
      };
    }
  }
}
