import * as THREE from 'three';
import { InteractiveMeta } from './types';

export const POND_CENTER = { x: 2.2, z: 3.5 };
export const WATER_LEVEL = -0.35;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function getPathFactor(x: number, z: number): number {
  // Main garden walkway winding from left foreground -> bridge -> right foreground
  const pathZ = 6.2 + Math.sin(x * 0.22) * 1.4 - Math.exp(-Math.pow((x - 2.2) / 3.8, 2)) * 2.7;
  const distGarden = Math.abs(z - pathZ);
  const gardenMask = 1 - smoothstep(0.65, 1.35, distGarden);

  // Country cycling lane in midground
  const roadZ = -8.2 + Math.sin(x * 0.12) * 0.65;
  const distRoad = Math.abs(z - roadZ);
  const roadMask = 1 - smoothstep(0.7, 1.45, distRoad);

  return Math.max(gardenMask, roadMask * 0.85);
}

export function getTerrainHeight(x: number, z: number): number {
  // Base gentle meadow undulation
  let h =
    Math.sin(x * 0.11) * Math.cos(z * 0.13) * 0.35 +
    Math.sin(x * 0.27 + z * 0.21) * 0.12;

  // Flatten slightly around houses & garden walkways
  const roadFlatten = 1 - smoothstep(0.8, 2.5, Math.abs(z + 8.2));
  h *= 1 - roadFlatten * 0.65;

  // Rolling hills behind the village (z < -13)
  if (z < -13) {
    const hillDist = -13 - z;
    const hillRise =
      Math.pow(hillDist * 0.16, 1.35) *
      (0.75 + 0.35 * Math.sin(x * 0.09 + 0.6) + 0.2 * Math.cos(x * 0.17));
    h += Math.min(14, hillRise);
  }

  // Gentle side framing hills
  const sideRise = Math.max(0, Math.abs(x) - 16) * 0.14;
  h += sideRise;

  // Carve pond basin at (POND_CENTER.x, POND_CENTER.z)
  const dx = (x - POND_CENTER.x) / 5.4;
  const dz = (z - POND_CENTER.z) / 3.4;
  const pondDist = Math.hypot(dx, dz);
  if (pondDist < 1.35) {
    const depth = (1 - smoothstep(0.45, 1.28, pondDist)) * 1.15;
    h -= depth;
  }

  return h;
}

export function createSkyDome(): { mesh: THREE.Mesh; uniforms: { uTime: { value: number } } } {
  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.42, 0.28, -0.86).normalize() },
  };

  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec3 vWorldPos;
      uniform vec3 uSunDir;
      uniform float uTime;

      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, -0.2, 1.0);

        vec3 zenith = vec3(0.44, 0.64, 0.80);
        vec3 midSky = vec3(0.84, 0.86, 0.82);
        vec3 horizon = vec3(0.97, 0.78, 0.56);

        vec3 col = mix(horizon, midSky, smoothstep(0.0, 0.26, h));
        col = mix(col, zenith, smoothstep(0.24, 0.85, h));

        float sunDot = max(dot(dir, uSunDir), 0.0);
        float sunGlow = pow(sunDot, 10.0) * 0.42 + pow(sunDot, 90.0) * 0.7;
        float sunDisc = smoothstep(0.9975, 0.9992, sunDot);

        col += vec3(1.0, 0.88, 0.64) * sunGlow;
        col = mix(col, vec3(1.0, 0.98, 0.90), sunDisc);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(140, 32, 24), mat);
  return { mesh, uniforms };
}

export function createTerrainAndMountains(): {
  terrain: THREE.Mesh;
  mtFuji: THREE.Group;
  clouds: THREE.Group[];
} {
  // 1. Sculpted vertex-colored 3D terrain
  const geo = new THREE.PlaneGeometry(130, 105, 150, 120);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cMeadow = new THREE.Color('#6f9147');
  const cSunMeadow = new THREE.Color('#95a84c');
  const cAutumnHill = new THREE.Color('#8e7c44');
  const cPath = new THREE.Color('#d8c6a4');
  const cPondBed = new THREE.Color('#4a5f58');
  const cDistantMt = new THREE.Color('#747f94');
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i) - 10; // shift terrain slightly backward for deeper vista
    pos.setZ(i, z);

    const y = getTerrainHeight(x, z);
    pos.setY(i, y);

    // Compute natural biome blend color
    const sunPatch = Math.sin(x * 0.14 + 0.8) * Math.cos(z * 0.15) * 0.5 + 0.5;
    tmp.copy(cMeadow).lerp(cSunMeadow, sunPatch * 0.72);

    if (z < -16) {
      const hillBlend = smoothstep(-16, -34, z);
      tmp.lerp(cAutumnHill, hillBlend * 0.5);
      tmp.lerp(cDistantMt, smoothstep(-26, -52, z) * 0.75);
    }

    const pathFactor = getPathFactor(x, z);
    if (pathFactor > 0.01 && y > WATER_LEVEL + 0.08) {
      tmp.lerp(cPath, pathFactor * 0.88);
    }

    if (y < WATER_LEVEL + 0.08) {
      tmp.lerp(cPondBed, smoothstep(WATER_LEVEL + 0.08, WATER_LEVEL - 0.5, y));
    }

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.02,
  });

  const terrain = new THREE.Mesh(geo, mat);
  terrain.receiveShadow = true;

  // 2. Distant Sacred Mountain (Mt. Fuji-inspired silhouette)
  const mtFuji = new THREE.Group();
  mtFuji.position.set(1.5, -1.5, -52);

  const fujiBase = new THREE.Mesh(
    new THREE.ConeGeometry(26, 17, 48, 8, true),
    new THREE.MeshStandardMaterial({
      color: '#7f8aa3',
      roughness: 0.95,
      flatShading: false,
    })
  );
  fujiBase.position.y = 8.5;
  mtFuji.add(fujiBase);

  const snowCap = new THREE.Mesh(
    new THREE.ConeGeometry(7.9, 5.2, 48, 1),
    new THREE.MeshStandardMaterial({
      color: '#fff8ef',
      roughness: 0.85,
      emissive: '#fbe5cb',
      emissiveIntensity: 0.12,
    })
  );
  snowCap.position.y = 14.42;
  mtFuji.add(snowCap);

  const mtMeta: InteractiveMeta = {
    id: 'mountains',
    title: 'Distant Autumn Mountains',
    activity: 'Wrapped in golden valley mist under the afternoon sun.',
    condition: 'Clear alpine air • Light mist drifting softly',
    tag: 'Landscape',
  };
  mtFuji.userData.interactive = mtMeta;

  // 3. Soft Drifting 3D Cloud Clusters
  const clouds: THREE.Group[] = [];
  const cloudMat = new THREE.MeshStandardMaterial({
    color: '#fff9f0',
    roughness: 1,
    emissive: '#fde3c4',
    emissiveIntensity: 0.25,
    transparent: true,
    opacity: 0.9,
  });

  const cloudPositions = [
    { x: -24, y: 17, z: -38, s: 1.4 },
    { x: 4, y: 20, z: -44, s: 1.7 },
    { x: 26, y: 16, z: -35, s: 1.25 },
    { x: -10, y: 15, z: -28, s: 1.05 },
  ];

  cloudPositions.forEach((cp) => {
    const cloud = new THREE.Group();
    const puffs = [
      { x: 0, y: 0, z: 0, r: 2.3 },
      { x: -2.0, y: -0.35, z: 0.3, r: 1.75 },
      { x: 2.1, y: -0.25, z: -0.2, r: 1.85 },
      { x: 0.7, y: 0.75, z: 0.2, r: 1.65 },
      { x: -0.9, y: 0.55, z: -0.2, r: 1.55 },
    ];
    puffs.forEach((p) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(p.r, 14, 12), cloudMat);
      m.position.set(p.x, p.y, p.z);
      m.scale.set(1.25, 0.72, 0.95);
      cloud.add(m);
    });
    cloud.position.set(cp.x, cp.y, cp.z);
    cloud.scale.setScalar(cp.s);
    clouds.push(cloud);
  });

  return { terrain, mtFuji, clouds };
}
