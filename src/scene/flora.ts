import * as THREE from 'three';
import { createSoftGlowTexture, createWoodTexture } from './textures';
import { getPathFactor, getTerrainHeight, POND_CENTER } from './terrain';
import { InteractiveMeta } from './types';

function tagInteractive(obj: THREE.Object3D, meta: InteractiveMeta) {
  obj.userData.interactive = meta;
  obj.traverse((child) => {
    child.userData.interactive = meta;
  });
}

export interface SwayingTree {
  group: THREE.Group;
  canopy: THREE.Group;
  phase: number;
}

export function createTree(
  x: number,
  z: number,
  type: 'maple' | 'sakura' | 'goldMaple',
  scale: number,
  meta: InteractiveMeta
): SwayingTree {
  const group = new THREE.Group();
  const baseY = getTerrainHeight(x, z);
  group.position.set(x, baseY, z);
  group.scale.setScalar(scale);

  const barkTex = createWoodTexture('#4e3326', '#2c1b13');
  const barkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.94 });

  // Curved main trunk
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.14, 1.3, 0.08),
    new THREE.Vector3(-0.08, 2.7, -0.06),
    new THREE.Vector3(0.05, 3.8, 0.04),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 12, 0.24, 8, false), barkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  group.add(trunk);

  // Secondary branches
  const branches = [
    [new THREE.Vector3(0, 2.4, 0), new THREE.Vector3(-1.1, 3.4, 0.5), new THREE.Vector3(-1.8, 3.9, 0.7)],
    [new THREE.Vector3(0, 2.6, 0), new THREE.Vector3(1.2, 3.5, -0.4), new THREE.Vector3(1.9, 4.0, -0.5)],
    [new THREE.Vector3(0, 2.9, 0), new THREE.Vector3(0.2, 3.8, 1.1), new THREE.Vector3(0.4, 4.3, 1.6)],
  ];
  branches.forEach((pts) => {
    const bGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.1, 6, false);
    const bMesh = new THREE.Mesh(bGeo, barkMat);
    bMesh.castShadow = true;
    group.add(bMesh);
  });

  // Layered foliage canopy
  const canopy = new THREE.Group();
  canopy.position.set(0, 3.5, 0);

  const palettes = {
    maple: ['#b83327', '#d85527', '#ea822a', '#f0aa38'],
    goldMaple: ['#d96528', '#ea952e', '#f4bd41', '#f7cf63'],
    sakura: ['#f5b5c6', '#fbd2de', '#fde6ed', '#f29fb7'],
  };
  const cols = palettes[type];

  const clusterSpots = [
    [0, 1.1, 0, 1.55],
    [-1.4, 0.4, 0.5, 1.25],
    [1.45, 0.5, -0.4, 1.25],
    [0.3, 0.7, 1.25, 1.18],
    [-0.4, 0.65, -1.15, 1.18],
    [-0.75, 1.45, 0.2, 1.05],
    [0.85, 1.4, -0.1, 1.05],
  ];

  clusterSpots.forEach(([cx, cy, cz, cr], i) => {
    const mat = new THREE.MeshStandardMaterial({
      color: cols[i % cols.length],
      roughness: 0.85,
      emissive: cols[i % cols.length],
      emissiveIntensity: type === 'sakura' ? 0.12 : 0.08,
    });
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(cr, 1), mat);
    puff.position.set(cx, cy, cz);
    puff.scale.set(1.22, 0.82, 1.15);
    puff.rotation.set(i * 0.4, i * 0.7, 0);
    puff.castShadow = true;
    puff.receiveShadow = true;
    canopy.add(puff);
  });

  group.add(canopy);
  tagInteractive(group, meta);

  return { group, canopy, phase: x * 0.4 + z * 0.3 };
}

export interface AnimatedRose {
  group: THREE.Group;
  head: THREE.Group;
  outerPetals: THREE.Mesh[];
  innerPetals: THREE.Mesh[];
  delay: number;
}

export interface RoseGardenSystem {
  group: THREE.Group;
  roses: AnimatedRose[];
}

export function createRoseGarden(): RoseGardenSystem {
  const group = new THREE.Group();
  const roses: AnimatedRose[] = [];

  const rosePalettes = {
    red: { outer: '#be2638', inner: '#ea5266' },
    pink: { outer: '#e26f96', inner: '#f9b3ca' },
    white: { outer: '#e8ddd3', inner: '#fffaf5' },
    peach: { outer: '#ea8462', inner: '#ffc4a8' },
  };

  const spots: Array<{ x: number; z: number; variant: keyof typeof rosePalettes; delay: number }> = [
    // Left rose border
    { x: -8.6, z: 5.8, variant: 'red', delay: 0.2 },
    { x: -7.8, z: 6.4, variant: 'peach', delay: 0.6 },
    { x: -6.9, z: 5.7, variant: 'white', delay: 0.9 },
    { x: -6.2, z: 6.8, variant: 'pink', delay: 1.2 },
    { x: -5.2, z: 6.1, variant: 'red', delay: 1.5 },
    // Near bridge & path
    { x: -1.6, z: 6.9, variant: 'pink', delay: 0.8 },
    { x: -0.8, z: 7.4, variant: 'peach', delay: 1.1 },
    { x: -0.1, z: 6.7, variant: 'white', delay: 1.4 },
    // Right meadow rose garden
    { x: 6.8, z: 5.9, variant: 'white', delay: 0.5 },
    { x: 7.6, z: 6.6, variant: 'red', delay: 0.9 },
    { x: 8.5, z: 6.1, variant: 'peach', delay: 1.3 },
    { x: 9.2, z: 6.9, variant: 'pink', delay: 1.7 },
    { x: 10.1, z: 6.3, variant: 'red', delay: 2.0 },
    { x: 10.9, z: 7.1, variant: 'white', delay: 2.3 },
    { x: 11.7, z: 6.4, variant: 'peach', delay: 2.6 },
  ];

  const stemMat = new THREE.MeshStandardMaterial({ color: '#396231', roughness: 0.85 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#4c7e3e', roughness: 0.8 });
  const petalGeo = new THREE.SphereGeometry(0.11, 8, 6);
  petalGeo.scale(1.0, 1.35, 0.35);

  spots.forEach((spot, idx) => {
    const roseGroup = new THREE.Group();
    const y = getTerrainHeight(spot.x, spot.z);
    roseGroup.position.set(spot.x, y, spot.z);

    // Stem
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.028, 0.62, 6), stemMat);
    stem.position.y = 0.31;
    stem.castShadow = true;
    roseGroup.add(stem);

    // Two leaves
    [-1, 1].forEach((dir, lIdx) => {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 5), leafMat);
      leaf.scale.set(1.4, 0.25, 0.7);
      leaf.position.set(dir * 0.1, 0.26 + lIdx * 0.12, 0);
      leaf.rotation.z = dir * 0.45;
      roseGroup.add(leaf);
    });

    // Rose head
    const head = new THREE.Group();
    head.position.y = 0.64;

    const pal = rosePalettes[spot.variant];
    const outerMat = new THREE.MeshStandardMaterial({
      color: pal.outer,
      roughness: 0.55,
      emissive: pal.outer,
      emissiveIntensity: 0.08,
    });
    const innerMat = new THREE.MeshStandardMaterial({
      color: pal.inner,
      roughness: 0.48,
      emissive: pal.inner,
      emissiveIntensity: 0.12,
    });

    const core = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), innerMat);
    head.add(core);

    const outerPetals: THREE.Mesh[] = [];
    const innerPetals: THREE.Mesh[] = [];

    for (let p = 0; p < 6; p++) {
      const a = (p / 6) * Math.PI * 2;
      const petal = new THREE.Mesh(petalGeo, outerMat);
      petal.position.set(Math.cos(a) * 0.07, 0.02, Math.sin(a) * 0.07);
      petal.rotation.y = -a + Math.PI / 2;
      petal.rotation.x = 0.15;
      head.add(petal);
      outerPetals.push(petal);
    }

    for (let p = 0; p < 4; p++) {
      const a = (p / 4) * Math.PI * 2 + 0.4;
      const petal = new THREE.Mesh(petalGeo, innerMat);
      petal.scale.setScalar(0.76);
      petal.position.set(Math.cos(a) * 0.04, 0.04, Math.sin(a) * 0.04);
      petal.rotation.y = -a + Math.PI / 2;
      petal.rotation.x = 0.1;
      head.add(petal);
      innerPetals.push(petal);
    }

    roseGroup.add(head);
    roseGroup.rotation.y = idx * 0.9;
    group.add(roseGroup);

    roses.push({
      group: roseGroup,
      head,
      outerPetals,
      innerPetals,
      delay: spot.delay,
    });
  });

  // Small wildflower clusters scattered across the meadow
  const wfColors = ['#fde68a', '#fed7aa', '#fbcfe8', '#fffbeb'];
  for (let i = 0; i < 42; i++) {
    const wx = (Math.random() - 0.5) * 28;
    const wz = 0 + Math.random() * 11;
    if (Math.hypot((wx - POND_CENTER.x) / 5.9, (wz - POND_CENTER.z) / 3.9) < 1.1) continue;
    if (getPathFactor(wx, wz) > 0.35) continue;

    const wy = getTerrainHeight(wx, wz);
    const flower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.02, 0.06, 6),
      new THREE.MeshStandardMaterial({
        color: wfColors[i % wfColors.length],
        emissive: wfColors[i % wfColors.length],
        emissiveIntensity: 0.15,
      })
    );
    flower.position.set(wx, wy + 0.14, wz);
    group.add(flower);
  }

  tagInteractive(group, {
    id: 'roses',
    title: 'Autumn Rose Garden',
    activity: 'Red, pink, white, and peach roses gradually opening in the sun.',
    condition: 'Blooming steadily • Butterflies visiting nearby',
    tag: 'Flora',
  });

  return { group, roses };
}

export function createInstancedGrass(): {
  mesh: THREE.InstancedMesh;
  uniforms: { uTime: { value: number } };
} {
  const count = 2400;
  const bladeGeo = new THREE.ConeGeometry(0.045, 0.52, 3);
  bladeGeo.translate(0, 0.26, 0);

  const uniforms = { uTime: { value: 0 } };

  const mat = new THREE.MeshStandardMaterial({
    color: '#6e9444',
    roughness: 0.88,
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.vertexShader =
      `uniform float uTime;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vec4 worldBase = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float tipFactor = clamp(position.y / 0.52, 0.0, 1.0);
        float wave = sin(uTime * 1.9 + worldBase.x * 0.45 + worldBase.z * 0.35) * 0.16;
        transformed.x += wave * tipFactor * tipFactor;
        transformed.z += cos(uTime * 1.4 + worldBase.z * 0.5) * 0.06 * tipFactor;
        `
      );
  };

  const mesh = new THREE.InstancedMesh(bladeGeo, mat, count);
  mesh.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let placed = 0;
  let attempts = 0;

  while (placed < count && attempts < count * 5) {
    attempts++;
    const x = (Math.random() - 0.5) * 34;
    const z = -6 + Math.random() * 19;

    // Skip pond & pathways
    if (Math.hypot((x - POND_CENTER.x) / 5.7, (z - POND_CENTER.z) / 3.7) < 1.08) continue;
    if (getPathFactor(x, z) > 0.3) continue;

    const y = getTerrainHeight(x, z);
    dummy.position.set(x, y - 0.03, z);
    dummy.rotation.y = Math.random() * Math.PI * 2;
    const s = 0.7 + Math.random() * 0.9;
    dummy.scale.set(s, s * (0.8 + Math.random() * 0.6), s);
    dummy.updateMatrix();
    mesh.setMatrixAt(placed, dummy.matrix);

    color.setHSL(0.22 + Math.random() * 0.06, 0.42, 0.36 + Math.random() * 0.14);
    mesh.setColorAt(placed, color);
    placed++;
  }

  mesh.count = placed;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

  return { mesh, uniforms };
}

export interface FallingLeavesSystem {
  mesh: THREE.InstancedMesh;
  update: (dt: number, time: number) => void;
  burstFrom: (x: number, y: number, z: number) => void;
}

export function createFallingLeaves(): FallingLeavesSystem {
  const count = 140;
  const geo = new THREE.PlaneGeometry(0.18, 0.18, 2, 2);
  // Subtle curve so leaves look organic
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    p.setZ(i, Math.sin(p.getX(i) * 8) * 0.03);
  }
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    side: THREE.DoubleSide,
    roughness: 0.75,
  });

  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.castShadow = true;

  const palette = ['#c93d2b', '#e26a2c', '#eca232', '#f4c44e', '#f8cdd6', '#fde2e7'];
  const c = new THREE.Color();

  const states = Array.from({ length: count }, (_, i) => {
    c.set(palette[i % palette.length]);
    mesh.setColorAt(i, c);
    return {
      x: (Math.random() - 0.5) * 26,
      y: 0.5 + Math.random() * 9,
      z: -6 + Math.random() * 17,
      vy: 0.55 + Math.random() * 0.55,
      vx: 0.25 + Math.random() * 0.35,
      rx: Math.random() * Math.PI,
      ry: Math.random() * Math.PI,
      rz: Math.random() * Math.PI,
      spin: 1.0 + Math.random() * 1.6,
      phase: Math.random() * Math.PI * 2,
    };
  });
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

  const dummy = new THREE.Object3D();

  const update = (dt: number, time: number) => {
    for (let i = 0; i < count; i++) {
      const s = states[i];
      s.y -= s.vy * dt;
      s.x += (s.vx + Math.sin(time * 1.3 + s.phase) * 0.45) * dt;
      s.z += Math.cos(time * 1.1 + s.phase) * 0.22 * dt;
      s.rx += s.spin * dt;
      s.ry += s.spin * 0.7 * dt;

      if (s.y < getTerrainHeight(s.x, s.z) + 0.05 || s.x > 16) {
        s.x = -13 + Math.random() * 24;
        s.y = 6.5 + Math.random() * 3.5;
        s.z = -5 + Math.random() * 15;
      }

      dummy.position.set(s.x, s.y, s.z);
      dummy.rotation.set(s.rx, s.ry, s.rz);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };

  const burstFrom = (x: number, y: number, z: number) => {
    for (let i = 0; i < 14; i++) {
      const s = states[Math.floor(Math.random() * count)];
      s.x = x + (Math.random() - 0.5) * 2.2;
      s.y = y + Math.random() * 1.5;
      s.z = z + (Math.random() - 0.5) * 2.2;
    }
  };

  return { mesh, update, burstFrom };
}

export interface WildlifeSystem {
  group: THREE.Group;
  update: (dt: number, time: number) => void;
}

export function createWildlife(): WildlifeSystem {
  const group = new THREE.Group();

  // 1. 3D Butterflies fluttering between rose beds
  const butterflyColors = ['#fef08a', '#fed7aa', '#fbcfe8', '#ffffff', '#fde68a', '#fdba74', '#f9a8d4'];
  const butterflies = Array.from({ length: 7 }, (_, i) => {
    const bGroup = new THREE.Group();
    const wingMat = new THREE.MeshStandardMaterial({
      color: butterflyColors[i % butterflyColors.length],
      emissive: butterflyColors[i % butterflyColors.length],
      emissiveIntensity: 0.22,
      side: THREE.DoubleSide,
    });
    const wingGeo = new THREE.CircleGeometry(0.085, 6);
    wingGeo.translate(0.07, 0, 0);

    const leftWing = new THREE.Mesh(wingGeo, wingMat);
    const rightWing = new THREE.Mesh(wingGeo, wingMat);
    rightWing.scale.x = -1;

    bGroup.add(leftWing, rightWing);
    const anchorX = i < 3 ? -7.2 + i * 1.1 : 7.5 + (i - 3) * 1.1;
    const anchorZ = 6.2 + (i % 2) * 0.7;
    const anchorY = getTerrainHeight(anchorX, anchorZ) + 0.85;
    bGroup.position.set(anchorX, anchorY, anchorZ);

    tagInteractive(bGroup, {
      id: 'butterflies',
      title: 'Garden Butterflies',
      activity: 'Fluttering gently from rose to rose.',
      condition: 'Playful & unhurried in warm sunlight',
      tag: 'Wildlife',
    });

    group.add(bGroup);
    return {
      group: bGroup,
      leftWing,
      rightWing,
      anchorX,
      anchorY,
      anchorZ,
      phase: i * 1.4,
      speed: 0.75 + (i % 3) * 0.18,
    };
  });

  // 2. Distant 3D gliding birds
  const birdMat = new THREE.MeshStandardMaterial({ color: '#453835', side: THREE.DoubleSide });
  const birds = Array.from({ length: 4 }, (_, i) => {
    const bird = new THREE.Group();
    const wingGeo = new THREE.PlaneGeometry(0.45, 0.14);
    wingGeo.translate(0.22, 0, 0);
    const leftW = new THREE.Mesh(wingGeo, birdMat);
    const rightW = new THREE.Mesh(wingGeo, birdMat);
    rightW.scale.x = -1;
    bird.add(leftW, rightW);
    bird.rotation.x = Math.PI / 2;
    bird.position.set(-22 + i * 3.2, 11.5 + (i % 2) * 1.4, -22 - i * 2);
    group.add(bird);
    return { bird, leftW, rightW, speed: 2.2 + i * 0.25, phase: i * 1.2 };
  });

  // 3. Soft glowing fireflies near pond & meadow
  const glowTex = createSoftGlowTexture();
  const fireflyCount = 24;
  const fPos = new Float32Array(fireflyCount * 3);
  const fBase = Array.from({ length: fireflyCount }, () => {
    const fx = -9 + Math.random() * 22;
    const fz = 0 + Math.random() * 10;
    const fy = getTerrainHeight(fx, fz) + 0.45 + Math.random() * 1.2;
    return { x: fx, y: fy, z: fz, phase: Math.random() * Math.PI * 2, speed: 0.6 + Math.random() * 0.6 };
  });

  const fGeo = new THREE.BufferGeometry();
  fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
  const fMat = new THREE.PointsMaterial({
    map: glowTex,
    size: 0.42,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const fireflies = new THREE.Points(fGeo, fMat);
  group.add(fireflies);

  const update = (dt: number, time: number) => {
    // Butterflies
    for (const b of butterflies) {
      const t = time * b.speed + b.phase;
      const nx = b.anchorX + Math.sin(t) * 1.3;
      const nz = b.anchorZ + Math.cos(t * 0.8) * 0.9;
      const ny = b.anchorY + Math.sin(t * 1.9) * 0.28;
      b.group.position.set(nx, ny, nz);
      b.group.rotation.y = Math.atan2(Math.cos(t), -Math.sin(t * 0.8));

      const flap = Math.sin(time * 13 + b.phase) * 0.95;
      b.leftWing.rotation.z = flap;
      b.rightWing.rotation.z = -flap;
    }

    // Birds
    for (const bd of birds) {
      bd.bird.position.x += bd.speed * dt;
      bd.bird.position.y += Math.sin(time * 1.8 + bd.phase) * 0.3 * dt;
      if (bd.bird.position.x > 30) {
        bd.bird.position.x = -30;
      }
      const flap = Math.sin(time * 7.5 + bd.phase) * 0.55;
      bd.leftW.rotation.y = flap;
      bd.rightW.rotation.y = -flap;
    }

    // Fireflies
    const attr = fGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < fireflyCount; i++) {
      const fb = fBase[i];
      const t = time * fb.speed + fb.phase;
      attr.setXYZ(i, fb.x + Math.sin(t) * 0.55, fb.y + Math.cos(t * 1.3) * 0.3, fb.z + Math.sin(t * 0.7) * 0.5);
    }
    attr.needsUpdate = true;
    fMat.opacity = 0.55 + 0.35 * Math.sin(time * 2.1);
  };

  return { group, update };
}
