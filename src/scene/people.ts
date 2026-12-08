import * as THREE from 'three';
import { getTerrainHeight } from './terrain';
import { InteractiveMeta } from './types';

function tagInteractive(obj: THREE.Object3D, meta: InteractiveMeta) {
  obj.userData.interactive = meta;
  obj.traverse((child) => {
    child.userData.interactive = meta;
  });
}

function buildPersonMesh(coatColor: string, pantsColor: string, hairColor = '#2c221e') {
  const person = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: '#f2cab0', roughness: 0.75 });
  const coatMat = new THREE.MeshStandardMaterial({ color: coatColor, roughness: 0.82 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.85 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.88 });

  const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.42, 7), pantsMat);
  leftLeg.position.set(-0.075, 0.21, 0);
  leftLeg.castShadow = true;

  const rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.42, 7), pantsMat);
  rightLeg.position.set(0.075, 0.21, 0);
  rightLeg.castShadow = true;

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.45, 8), coatMat);
  torso.position.y = 0.62;
  torso.castShadow = true;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), skinMat);
  head.position.y = 0.96;
  head.castShadow = true;

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
  hair.position.y = 0.98;
  hair.rotation.x = -0.15;

  person.add(leftLeg, rightLeg, torso, head, hair);
  return { person, leftLeg, rightLeg, torso, head };
}

export interface PeopleSystem {
  group: THREE.Group;
  update: (dt: number, time: number) => void;
}

export function createCountrysidePeople(): PeopleSystem {
  const group = new THREE.Group();

  // 1. Couple sitting near the pond on a wooden bench
  const coupleGroup = new THREE.Group();
  const bx = 6.5;
  const bz = 1.6;
  coupleGroup.position.set(bx, getTerrainHeight(bx, bz), bz);
  coupleGroup.rotation.y = -Math.PI * 0.65; // facing pond

  const benchMat = new THREE.MeshStandardMaterial({ color: '#6b4328', roughness: 0.85 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.38), benchMat);
  seat.position.y = 0.34;
  seat.castShadow = true;
  coupleGroup.add(seat);

  [-0.45, 0.45].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.3), benchMat);
    leg.position.set(lx, 0.17, 0);
    coupleGroup.add(leg);
  });

  const p1 = buildPersonMesh('#4d6d7d', '#34404d');
  p1.leftLeg.rotation.x = -Math.PI / 2.2;
  p1.rightLeg.rotation.x = -Math.PI / 2.2;
  p1.person.position.set(-0.24, 0.12, 0.04);
  coupleGroup.add(p1.person);

  const p2 = buildPersonMesh('#c86b68', '#444b57', '#3b2922');
  p2.leftLeg.rotation.x = -Math.PI / 2.2;
  p2.rightLeg.rotation.x = -Math.PI / 2.2;
  p2.person.position.set(0.24, 0.12, 0.04);
  coupleGroup.add(p2.person);

  tagInteractive(coupleGroup, {
    id: 'couple',
    title: 'Couple by the Pond',
    activity: 'Sitting side by side, quietly watching ripples drift over the water.',
    condition: 'Peaceful & relaxed • Enjoying the warm afternoon sun',
    tag: 'Life',
  });
  group.add(coupleGroup);

  // 2. Person reading a book under the left maple tree
  const readerGroup = new THREE.Group();
  const rx = -6.9;
  const rz = 2.65;
  readerGroup.position.set(rx, getTerrainHeight(rx, rz), rz);
  readerGroup.rotation.y = 0.55;

  const reader = buildPersonMesh('#d67856', '#384e68');
  reader.leftLeg.rotation.x = -Math.PI / 2.1;
  reader.rightLeg.rotation.x = -Math.PI / 2.1;
  reader.person.position.set(0, -0.05, 0);
  readerGroup.add(reader.person);

  const book = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.04, 0.18),
    new THREE.MeshStandardMaterial({ color: '#fff9ee', roughness: 0.7 })
  );
  book.position.set(0, 0.54, 0.24);
  book.rotation.x = -0.45;
  readerGroup.add(book);

  tagInteractive(readerGroup, {
    id: 'reader',
    title: 'Reader Under the Maple',
    activity: 'Reading a favorite novel while crimson leaves drift down.',
    condition: 'Deeply absorbed • Sheltered in dappled shade',
    tag: 'Life',
  });
  group.add(readerGroup);

  // 3. Cyclist riding along the countryside lane (z ~ -8.2)
  const cyclistGroup = new THREE.Group();
  const bikeMat = new THREE.MeshStandardMaterial({ color: '#86432e', roughness: 0.5, metalness: 0.35 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#2b2826', roughness: 0.9 });

  const wheelGeo = new THREE.TorusGeometry(0.26, 0.035, 8, 18);
  const backWheel = new THREE.Mesh(wheelGeo, tireMat);
  backWheel.position.set(-0.38, 0.26, 0);
  const frontWheel = new THREE.Mesh(wheelGeo, tireMat);
  frontWheel.position.set(0.38, 0.26, 0);

  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.06, 0.05), bikeMat);
  frame.position.set(0, 0.44, 0);

  const rider = buildPersonMesh('#3c5e78', '#333b44');
  rider.person.scale.setScalar(0.88);
  rider.person.position.set(-0.08, 0.32, 0);
  rider.person.rotation.y = Math.PI / 2;
  rider.torso.rotation.x = 0.25;

  cyclistGroup.add(backWheel, frontWheel, frame, rider.person);
  tagInteractive(cyclistGroup, {
    id: 'cyclist',
    title: 'Countryside Cyclist',
    activity: 'Pedaling along the sunlit village lane past the wooden houses.',
    condition: 'Moving briskly • Feeling the crisp autumn breeze',
    tag: 'Life',
  });
  group.add(cyclistGroup);

  // 4. Two walkers strolling along the garden walkway
  const walker1 = buildPersonMesh('#8b5d3b', '#344350');
  walker1.person.scale.setScalar(0.9);
  tagInteractive(walker1.person, {
    id: 'walker-1',
    title: 'Garden Stroller',
    activity: 'Taking an unhurried afternoon walk toward the wooden bridge.',
    condition: 'Calm pace • Admiring the blooming roses',
    tag: 'Life',
  });
  group.add(walker1.person);

  const walker2 = buildPersonMesh('#c77a63', '#434d5b');
  walker2.person.scale.setScalar(0.86);
  tagInteractive(walker2.person, {
    id: 'walker-2',
    title: 'Evening Visitor',
    activity: 'Wandering along the gravel path enjoying the autumn air.',
    condition: 'Unhurried & cheerful',
    tag: 'Life',
  });
  group.add(walker2.person);

  // 5. Two children playing in the sunlit right meadow
  const childrenGroup = new THREE.Group();
  const child1 = buildPersonMesh('#e8a748', '#485b73');
  child1.person.scale.setScalar(0.68);
  const child2 = buildPersonMesh('#d96b7e', '#485b73', '#3c2a22');
  child2.person.scale.setScalar(0.64);
  childrenGroup.add(child1.person, child2.person);

  tagInteractive(childrenGroup, {
    id: 'children',
    title: 'Children in the Meadow',
    activity: 'Playfully chasing butterflies across the warm golden grass.',
    condition: 'Joyful & energetic • Full of laughter',
    tag: 'Life',
  });
  group.add(childrenGroup);

  let cyclistX = -15;
  let walker1X = -9;
  let walker2X = 11;

  const update = (dt: number, time: number) => {
    // Subtle breathing / leaning for seated figures
    reader.head.rotation.x = 0.22 + Math.sin(time * 1.4) * 0.05;
    p2.torso.rotation.z = Math.sin(time * 0.9) * 0.04;

    // Cyclist riding along z ~ -8.2
    cyclistX += dt * 2.1;
    if (cyclistX > 18) cyclistX = -18;
    const roadZ = -8.2 + Math.sin(cyclistX * 0.12) * 0.65;
    const roadY = getTerrainHeight(cyclistX, roadZ);
    cyclistGroup.position.set(cyclistX, roadY, roadZ);
    const slopeZ = Math.cos(cyclistX * 0.12) * 0.65 * 0.12;
    cyclistGroup.rotation.y = -Math.atan(slopeZ);
    backWheel.rotation.z -= dt * 7;
    frontWheel.rotation.z -= dt * 7;

    // Walker 1 strolling left -> right on walkway
    walker1X += dt * 0.62;
    if (walker1X > 12.5) walker1X = -12.5;
    const w1z = 6.2 + Math.sin(walker1X * 0.22) * 1.4 - Math.exp(-Math.pow((walker1X - 2.2) / 3.8, 2)) * 2.7;
    const w1y = getTerrainHeight(walker1X, w1z);
    // Elevate slightly when crossing over bridge
    const bridgeBoost1 = Math.exp(-Math.pow((walker1X - 2.2) / 2.2, 2)) * 0.72;
    walker1.person.position.set(walker1X, Math.max(w1y, -0.35 + bridgeBoost1), w1z);
    walker1.person.rotation.y = Math.PI / 2;
    const stride1 = Math.sin(time * 4.5) * 0.42;
    walker1.leftLeg.rotation.x = stride1;
    walker1.rightLeg.rotation.x = -stride1;

    // Walker 2 strolling right -> left
    walker2X -= dt * 0.54;
    if (walker2X < -12.5) walker2X = 12.5;
    const w2z = 6.45 + Math.sin(walker2X * 0.22) * 1.4 - Math.exp(-Math.pow((walker2X - 2.2) / 3.8, 2)) * 2.7;
    const w2y = getTerrainHeight(walker2X, w2z);
    const bridgeBoost2 = Math.exp(-Math.pow((walker2X - 2.2) / 2.2, 2)) * 0.72;
    walker2.person.position.set(walker2X, Math.max(w2y, -0.35 + bridgeBoost2), w2z);
    walker2.person.rotation.y = -Math.PI / 2;
    const stride2 = Math.sin(time * 4.1 + 1.2) * 0.38;
    walker2.leftLeg.rotation.x = stride2;
    walker2.rightLeg.rotation.x = -stride2;

    // Children hopping/playing in circle near (11.2, 3.3)
    const cAngle = time * 0.85;
    const c1x = 11.2 + Math.cos(cAngle) * 1.1;
    const c1z = 3.2 + Math.sin(cAngle) * 0.9;
    const hop1 = Math.abs(Math.sin(time * 4.5)) * 0.14;
    child1.person.position.set(c1x, getTerrainHeight(c1x, c1z) + hop1, c1z);
    child1.person.rotation.y = -cAngle;

    const c2x = 11.2 + Math.cos(cAngle + 2.4) * 1.05;
    const c2z = 3.2 + Math.sin(cAngle + 2.4) * 0.85;
    const hop2 = Math.abs(Math.sin(time * 4.5 + 1.1)) * 0.14;
    child2.person.position.set(c2x, getTerrainHeight(c2x, c2z) + hop2, c2z);
    child2.person.rotation.y = -(cAngle + 2.4);
  };

  return { group, update };
}
