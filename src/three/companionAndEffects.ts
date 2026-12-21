import * as THREE from 'three';
import { PetId } from '../types/pai';

export interface AnimatedPetRefs {
  petId: PetId;
  group: THREE.Group;
  body: THREE.Object3D;
  wingL?: THREE.Object3D;
  wingR?: THREE.Object3D;
  legs?: THREE.Object3D[];
  ring?: THREE.Object3D;
}

export function buildPetCompanion(petId: PetId): AnimatedPetRefs | null {
  if (petId === 'none') return null;

  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  if (petId === 'merpati') {
    const white = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.45 });
    const beakMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.4 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.36, 0.62), white);
    torso.position.y = 0.85;
    torso.castShadow = true;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), white);
    head.position.set(0, 1.08, 0.28);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 4), beakMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 1.06, 0.46);

    const wingL = new THREE.Group();
    wingL.position.set(-0.24, 0.92, 0);
    const wMeshL = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.38), white);
    wMeshL.position.x = -0.22;
    wingL.add(wMeshL);

    const wingR = new THREE.Group();
    wingR.position.set(0.24, 0.92, 0);
    const wMeshR = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.38), white);
    wMeshR.position.x = 0.22;
    wingR.add(wMeshR);

    body.add(torso, head, beak, wingL, wingR);
    return { petId, group, body, wingL, wingR };
  }

  if (petId === 'unta') {
    const sand = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.7 });
    const humpMat = new THREE.MeshStandardMaterial({ color: '#ca8a04', roughness: 0.7 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.48, 0.82), sand);
    torso.position.y = 0.62;
    torso.castShadow = true;
    const hump = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, 0.42), humpMat);
    hump.position.y = 0.94;
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.45, 0.22), sand);
    neck.position.set(0, 0.9, 0.38);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.36), sand);
    head.position.set(0, 1.15, 0.48);
    const legs: THREE.Object3D[] = [];
    [
      [-0.18, 0.28],
      [0.18, 0.28],
      [-0.18, -0.28],
      [0.18, -0.28],
    ].forEach(([lx, lz]) => {
      const legP = new THREE.Group();
      legP.position.set(lx, 0.42, lz);
      const lm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.14), humpMat);
      lm.position.y = -0.21;
      legP.add(lm);
      body.add(legP);
      legs.push(legP);
    });
    body.add(torso, hump, neck, head);
    return { petId, group, body, legs };
  }

  if (petId === 'penyu') {
    const shellMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.45 });
    const skinMat = new THREE.MeshStandardMaterial({ color: '#4ade80', roughness: 0.55 });
    const shell = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.34, 0.78), shellMat);
    shell.position.y = 0.52;
    shell.castShadow = true;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.32), skinMat);
    head.position.set(0, 0.52, 0.48);

    const wingL = new THREE.Group();
    wingL.position.set(-0.36, 0.44, 0.16);
    const finL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.24), skinMat);
    finL.position.x = -0.16;
    wingL.add(finL);

    const wingR = new THREE.Group();
    wingR.position.set(0.36, 0.44, 0.16);
    const finR = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.24), skinMat);
    finR.position.x = 0.16;
    wingR.add(finR);

    body.add(shell, head, wingL, wingR);
    return { petId, group, body, wingL, wingR };
  }

  if (petId === 'badut') {
    const orange = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.35 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.64), orange);
    torso.position.y = 0.9;
    torso.castShadow = true;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.44, 0.18), stripeMat);
    stripe.position.set(0, 0.9, 0.04);
    const tail = new THREE.Group();
    tail.position.set(0, 0.9, -0.34);
    const tailMesh = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.26), orange);
    tailMesh.position.z = -0.12;
    tail.add(tailMesh);
    body.add(torso, stripe, tail);
    return { petId, group, body, wingL: tail };
  }

  // 'roket' Drone Falak
  const hullMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    metalness: 0.55,
    roughness: 0.25,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#0284c7',
    emissiveIntensity: 0.9,
  });
  const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 1), hullMat);
  orb.position.y = 1.25;
  const eye = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.12), coreMat);
  eye.position.set(0, 1.28, 0.31);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.52, 0.055, 8, 24),
    new THREE.MeshStandardMaterial({
      color: '#a855f7',
      emissive: '#7e22ce',
      emissiveIntensity: 0.6,
    })
  );
  ring.rotation.x = Math.PI / 2.4;
  ring.position.y = 1.25;
  body.add(orb, eye, ring);
  return { petId, group, body, ring };
}

export function animatePetCompanion(
  refs: AnimatedPetRefs,
  elapsed: number,
  moving: boolean
) {
  if (refs.petId === 'merpati' || refs.petId === 'penyu') {
    const flapSpeed = moving ? 11 : 5;
    const amp = refs.petId === 'merpati' ? 0.55 : 0.35;
    const flap = Math.sin(elapsed * flapSpeed) * amp;
    if (refs.wingL) refs.wingL.rotation.z = flap;
    if (refs.wingR) refs.wingR.rotation.z = -flap;
    refs.body.position.y = Math.sin(elapsed * 3.4) * 0.14;
  } else if (refs.petId === 'badut') {
    if (refs.wingL) refs.wingL.rotation.y = Math.sin(elapsed * (moving ? 14 : 7)) * 0.5;
    refs.body.position.y = Math.sin(elapsed * 3.2) * 0.16;
  } else if (refs.petId === 'unta' && refs.legs) {
    const swing = moving ? Math.sin(elapsed * 11) * 0.55 : 0;
    refs.legs[0].rotation.x = swing;
    refs.legs[1].rotation.x = -swing;
    refs.legs[2].rotation.x = -swing;
    refs.legs[3].rotation.x = swing;
  } else if (refs.petId === 'roket') {
    refs.body.position.y = Math.sin(elapsed * 3.8) * 0.18;
    if (refs.ring) refs.ring.rotation.z += 0.04;
  }
}

export interface TreasureChestRefs {
  group: THREE.Group;
  lidPivot: THREE.Group;
  bookCore: THREE.Mesh;
  ring: THREE.Mesh;
}

export function buildTreasureChestKitab(): TreasureChestRefs {
  const group = new THREE.Group();

  const woodMat = new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.65 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#fbbf24',
    metalness: 0.65,
    roughness: 0.25,
    emissive: '#b45309',
    emissiveIntensity: 0.25,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.58, 0.82), woodMat);
  base.position.y = 0.29;
  base.castShadow = true;
  const trim = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.12, 0.88), goldMat);
  trim.position.y = 0.56;
  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.1), goldMat);
  lock.position.set(0, 0.45, 0.44);

  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.58, -0.41);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.28, 0.82), woodMat);
  lid.position.set(0, 0.14, 0.41);
  const lidTrim = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.1, 0.86), goldMat);
  lidTrim.position.set(0, 0.26, 0.41);
  lidPivot.add(lid, lidTrim);

  const bookCore = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.62, 0.16),
    new THREE.MeshStandardMaterial({
      color: '#fde047',
      emissive: '#f59e0b',
      emissiveIntensity: 0.85,
      roughness: 0.2,
    })
  );
  bookCore.position.set(0, 0.95, 0);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 1.05, 20),
    new THREE.MeshBasicMaterial({
      color: '#fbbf24',
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;

  group.add(base, trim, lock, lidPivot, bookCore, ring);
  return { group, lidPivot, bookCore, ring };
}

interface ActiveSpark {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

export class ParticleBurstManager {
  private pool: THREE.Mesh[] = [];
  private active: ActiveSpark[] = [];
  private parent: THREE.Object3D;

  constructor(parent: THREE.Object3D, count = 48) {
    this.parent = parent;
    const geo = new THREE.OctahedronGeometry(0.16, 0);
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(
        geo,
        new THREE.MeshBasicMaterial({ color: '#fbbf24' })
      );
      m.visible = false;
      this.parent.add(m);
      this.pool.push(m);
    }
  }

  public spawnBurst(x: number, y: number, z: number, colorHex = '#fbbf24', amount = 14) {
    for (let i = 0; i < amount; i++) {
      const m = this.pool.pop();
      if (!m) break;
      (m.material as THREE.MeshBasicMaterial).color.set(colorHex);
      m.position.set(x, y, z);
      m.scale.setScalar(1);
      m.visible = true;
      const a = Math.random() * Math.PI * 2;
      const spd = 2.2 + Math.random() * 4.2;
      this.active.push({
        mesh: m,
        vx: Math.cos(a) * spd,
        vy: 3.5 + Math.random() * 4.5,
        vz: Math.sin(a) * spd,
        life: 0,
        maxLife: 0.75 + Math.random() * 0.35,
      });
    }
  }

  public update(dt: number) {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const sp = this.active[i];
      sp.life += dt;
      sp.vy -= 12 * dt;
      sp.mesh.position.x += sp.vx * dt;
      sp.mesh.position.y += sp.vy * dt;
      sp.mesh.position.z += sp.vz * dt;
      sp.mesh.rotation.y += dt * 6;
      const frac = 1 - sp.life / sp.maxLife;
      sp.mesh.scale.setScalar(Math.max(0.01, frac));
      if (sp.life >= sp.maxLife) {
        sp.mesh.visible = false;
        this.pool.push(sp.mesh);
        this.active.splice(i, 1);
      }
    }
  }
}
