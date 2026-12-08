import * as THREE from 'three';
import {
  createRoofTileTexture,
  createShojiTexture,
  createWaterNormalTexture,
  createWoodTexture,
} from './textures';
import { getTerrainHeight, POND_CENTER, WATER_LEVEL } from './terrain';
import { InteractiveMeta } from './types';

function tagInteractive(group: THREE.Object3D, meta: InteractiveMeta) {
  group.userData.interactive = meta;
  group.traverse((child) => {
    child.userData.interactive = meta;
  });
}

export function createJapaneseHouse(
  x: number,
  z: number,
  rotY: number,
  scale: number,
  meta: InteractiveMeta
): THREE.Group {
  const group = new THREE.Group();
  const baseY = getTerrainHeight(x, z);
  group.position.set(x, baseY, z);
  group.rotation.y = rotY;
  group.scale.setScalar(scale);

  const woodTex = createWoodTexture('#6b4228', '#422614');
  const roofTex = createRoofTileTexture();
  const shojiTex = createShojiTexture();

  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.85 });
  const wallMat = new THREE.MeshStandardMaterial({ color: '#f3e7d3', roughness: 0.92 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#7d7870', roughness: 0.95 });
  const roofMat = new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.72, metalness: 0.1 });
  const shojiMat = new THREE.MeshStandardMaterial({
    map: shojiTex,
    emissive: '#ffcf7d',
    emissiveIntensity: 0.55,
    roughness: 0.6,
  });

  // Stone foundation
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.55, 4.2), stoneMat);
  plinth.position.y = 0.2;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  // Wooden engawa veranda deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.16, 4.6), woodMat);
  deck.position.y = 0.54;
  deck.castShadow = true;
  deck.receiveShadow = true;
  group.add(deck);

  // Main house plaster body
  const body = new THREE.Mesh(new THREE.BoxGeometry(5.0, 2.3, 3.6), wallMat);
  body.position.y = 1.75;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Timber corner columns
  const colPositions = [
    [-2.52, -1.82],
    [2.52, -1.82],
    [-2.52, 1.82],
    [2.52, 1.82],
    [0, 1.82],
  ];
  colPositions.forEach(([cx, cz]) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.4, 0.18), woodMat);
    col.position.set(cx, 1.75, cz);
    col.castShadow = true;
    group.add(col);
  });

  // Glowing shoji windows on front
  const winLeft = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.35), shojiMat);
  winLeft.position.set(-1.25, 1.75, 1.815);
  group.add(winLeft);

  const winRight = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.35), shojiMat);
  winRight.position.set(1.25, 1.75, 1.815);
  group.add(winRight);

  // Side window
  const winSide = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.15), shojiMat);
  winSide.rotation.y = Math.PI / 2;
  winSide.position.set(2.515, 1.8, 0);
  group.add(winSide);

  // Warm interior glow spill onto veranda
  const porchGlow = new THREE.PointLight('#ffcb77', 1.4, 7, 1.8);
  porchGlow.position.set(0, 1.9, 2.4);
  group.add(porchGlow);

  // Pitched Japanese kawara roof (hipped eaves + upper gable ridge)
  const roofLower = new THREE.Mesh(new THREE.ConeGeometry(4.4, 1.85, 4), roofMat);
  roofLower.rotation.y = Math.PI / 4;
  roofLower.scale.set(1.16, 1, 0.88);
  roofLower.position.y = 3.68;
  roofLower.castShadow = true;
  roofLower.receiveShadow = true;
  group.add(roofLower);

  const ridgeBeam = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.24, 0.28),
    new THREE.MeshStandardMaterial({ color: '#2b303c', roughness: 0.7 })
  );
  ridgeBeam.position.y = 4.56;
  ridgeBeam.castShadow = true;
  group.add(ridgeBeam);

  tagInteractive(group, meta);
  return group;
}

export interface PondSystem {
  group: THREE.Group;
  waterNormal: THREE.CanvasTexture;
  ripples: THREE.Mesh[];
  spawnRipple: (wx?: number, wz?: number) => void;
}

export function createPondAndBridge(): PondSystem {
  const group = new THREE.Group();

  const waterNormal = createWaterNormalTexture();
  const woodTex = createWoodTexture('#8a512f', '#522e18');
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.78 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#56321b', roughness: 0.85 });
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#d8a64e',
    metalness: 0.72,
    roughness: 0.28,
  });

  // Pond water surface
  const waterGeo = new THREE.CircleGeometry(5.6, 56);
  waterGeo.rotateX(-Math.PI / 2);
  waterGeo.scale(1.0, 1.0, 0.64);

  const waterMat = new THREE.MeshPhysicalMaterial({
    color: '#4e7e94',
    roughness: 0.1,
    metalness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    normalMap: waterNormal,
    normalScale: new THREE.Vector2(0.35, 0.35),
    transparent: true,
    opacity: 0.88,
  });

  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.set(POND_CENTER.x, WATER_LEVEL, POND_CENTER.z);
  water.receiveShadow = true;
  group.add(water);

  tagInteractive(water, {
    id: 'pond',
    title: 'Tranquil Garden Pond',
    activity: 'Mirror-still water gently rippling beneath autumn leaves.',
    condition: 'Water calm • Golden sky reflections active',
    tag: 'Water',
  });

  // Expanding ripple rings
  const ripples: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const ringGeo = new THREE.RingGeometry(0.18, 0.24, 32);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#fff6dc',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(POND_CENTER.x, WATER_LEVEL + 0.015, POND_CENTER.z);
    ring.userData = { age: i * 1.1, maxAge: 4.2, active: true };
    group.add(ring);
    ripples.push(ring);
  }

  const spawnRipple = (wx?: number, wz?: number) => {
    const r = ripples[Math.floor(Math.random() * ripples.length)];
    r.position.x = wx ?? POND_CENTER.x + (Math.random() - 0.5) * 5.2;
    r.position.z = wz ?? POND_CENTER.z + (Math.random() - 0.5) * 3.0;
    r.userData.age = 0;
  };

  // Shoreline rocks & lily pads
  const rockMat = new THREE.MeshStandardMaterial({ color: '#7d776e', roughness: 0.94 });
  const rockSpots = [
    [-2.7, 2.1, 0.55],
    [-3.1, 3.0, 0.42],
    [-1.8, 1.3, 0.38],
    [6.9, 2.8, 0.62],
    [7.2, 3.8, 0.44],
    [5.8, 5.4, 0.48],
    [-1.5, 5.5, 0.5],
  ];
  rockSpots.forEach(([rx, rz, rs], idx) => {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rs, 1), rockMat);
    rock.position.set(rx, getTerrainHeight(rx, rz) + rs * 0.2, rz);
    rock.scale.set(1.25, 0.72, 1.0);
    rock.rotation.y = idx * 1.1;
    rock.castShadow = true;
    rock.receiveShadow = true;
    group.add(rock);
  });

  const padMat = new THREE.MeshStandardMaterial({ color: '#4c7943', roughness: 0.7 });
  const lotusMat = new THREE.MeshStandardMaterial({
    color: '#f8bfd0',
    emissive: '#f59ab6',
    emissiveIntensity: 0.15,
    roughness: 0.5,
  });
  const pads = [
    [0.1, 4.3, 0.34, true],
    [-0.5, 4.7, 0.26, false],
    [4.4, 4.1, 0.38, true],
    [4.9, 3.6, 0.28, false],
  ] as const;

  pads.forEach(([px, pz, pr, hasFlower]) => {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(pr, pr, 0.03, 18), padMat);
    pad.position.set(px, WATER_LEVEL + 0.02, pz);
    group.add(pad);
    if (hasFlower) {
      const lotus = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.18, 7), lotusMat);
      lotus.position.set(px, WATER_LEVEL + 0.11, pz);
      lotus.rotation.x = Math.PI;
      group.add(lotus);
    }
  });

  // Curved Wooden Taiko-bashi Bridge spanning across the pond
  const bridge = new THREE.Group();
  bridge.position.set(POND_CENTER.x, WATER_LEVEL + 0.08, POND_CENTER.z);

  const plankCount = 15;
  const span = 5.4;
  const archHeight = 0.92;

  for (let i = 0; i < plankCount; i++) {
    const t = i / (plankCount - 1) - 0.5; // -0.5..0.5
    const px = t * span;
    const py = Math.cos(t * Math.PI) * archHeight;
    const slope = -Math.sin(t * Math.PI) * (archHeight / (span * 0.35));

    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 1.55), woodMat);
    plank.position.set(px, py, 0);
    plank.rotation.z = Math.atan(slope);
    plank.castShadow = true;
    plank.receiveShadow = true;
    bridge.add(plank);
  }

  // Side arch beams & railings
  [-0.74, 0.74].forEach((rz) => {
    const beamPts: THREE.Vector3[] = [];
    const railPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12 - 0.5;
      const px = t * span;
      const py = Math.cos(t * Math.PI) * archHeight;
      beamPts.push(new THREE.Vector3(px, py - 0.04, rz));
      railPts.push(new THREE.Vector3(px, py + 0.68, rz));
    }

    const beamGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(beamPts), 24, 0.06, 8, false);
    const railGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 24, 0.045, 8, false);
    const beam = new THREE.Mesh(beamGeo, darkWoodMat);
    const rail = new THREE.Mesh(railGeo, woodMat);
    beam.castShadow = true;
    rail.castShadow = true;
    bridge.add(beam, rail);

    // Bridge posts with brass giboshi finials
    [-0.45, -0.15, 0.15, 0.45].forEach((pt, pidx) => {
      const px = pt * span;
      const py = Math.cos(pt * Math.PI) * archHeight;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.76, 0.09), darkWoodMat);
      post.position.set(px, py + 0.34, rz);
      post.castShadow = true;
      bridge.add(post);

      if (pidx === 0 || pidx === 3) {
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), brassMat);
        cap.position.set(px, py + 0.77, rz);
        bridge.add(cap);
      }
    });
  });

  tagInteractive(bridge, {
    id: 'bridge',
    title: 'Cedar Taiko-bashi Bridge',
    activity: 'Connecting the sunlit rose beds over the koi pond.',
    condition: 'Warm afternoon sun on weathered cedar planks',
    tag: 'Garden',
  });
  group.add(bridge);

  return { group, waterNormal, ripples, spawnRipple };
}

export function createStoneLantern(x: number, z: number): THREE.Group {
  const group = new THREE.Group();
  group.position.set(x, getTerrainHeight(x, z), z);

  const stoneMat = new THREE.MeshStandardMaterial({ color: '#918b82', roughness: 0.94 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: '#ffe8a3',
    emissive: '#ffbe55',
    emissiveIntensity: 1.4,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.25, 6), stoneMat);
  base.position.y = 0.12;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.85, 8), stoneMat);
  shaft.position.y = 0.65;
  const platform = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.16, 6), stoneMat);
  platform.position.y = 1.12;
  const firebox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.3, 0.28), glowMat);
  firebox.position.y = 1.35;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.28, 6), stoneMat);
  roof.position.y = 1.63;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), stoneMat);
  finial.position.y = 1.81;

  [base, shaft, platform, roof, finial].forEach((m) => {
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  });
  group.add(firebox);

  const light = new THREE.PointLight('#ffbe5c', 1.2, 6.5, 1.8);
  light.position.y = 1.38;
  group.add(light);

  tagInteractive(group, {
    id: 'lantern',
    title: 'Stone Garden Lantern (Tōrō)',
    activity: 'Casting a soft amber glow beside the pond shore.',
    condition: 'Lit softly as golden hour approaches',
    tag: 'Heritage',
  });

  return group;
}

export function createGardenFence(): THREE.Group {
  const fence = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: '#785035', roughness: 0.9 });

  for (let i = 0; i < 9; i++) {
    const fx = -13.5 + i * 1.4;
    const fz = -4.2;
    const fy = getTerrainHeight(fx, fz);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.75, 7), woodMat);
    post.position.set(fx, fy + 0.35, fz);
    post.castShadow = true;
    fence.add(post);

    if (i < 8) {
      const nextY = getTerrainHeight(fx + 1.4, fz);
      const midY = (fy + nextY) * 0.5;
      [0.24, 0.52].forEach((h) => {
        const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.42, 6), woodMat);
        rail.rotation.z = Math.PI / 2;
        rail.position.set(fx + 0.7, midY + h, fz);
        rail.castShadow = true;
        fence.add(rail);
      });
    }
  }
  return fence;
}
