import * as THREE from 'three';
import { InteractableHint, WorldId, ZoneDefinition } from '../types/pai';
import {
  buildAstrolabeLandmark,
  buildCoralReef,
  buildDesertDwelling,
  buildFish,
  buildKampungStiltHouse,
  buildMosqueLandmark,
  buildNusantaraTree,
  buildPalmTree,
  buildSeaHabitatDome,
  buildSnowMountain,
  buildSpaceHabitatModule,
  buildTownShop,
  createFloatingLabelSprite,
} from './proceduralAssets';

export const DISPERSED_OTHER_SLOTS: [number, number, number][] = [
  [-78, 56, Math.PI * 0.72],
  [82, 46, -Math.PI * 0.68],
  [-88, -52, Math.PI * 0.28],
  [76, -68, -Math.PI * 0.24],
  [4, 102, Math.PI],
];

export interface ZoneInteractTarget {
  kind: InteractableHint['kind'];
  id: string;
  label: string;
  sublabel?: string;
  x: number;
  z: number;
  radius: number;
  targetWorld?: WorldId;
}

export interface ZoneColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface RichZoneSceneryHandle {
  update: (dt: number, elapsed: number) => void;
}

function createEarthTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(0, 0, 256, 128);

  const continents = [
    [40, 35, 34, 24],
    [95, 30, 44, 30],
    [118, 62, 26, 32],
    [165, 38, 48, 28],
    [195, 76, 26, 20],
    [52, 74, 22, 30],
  ];
  ctx.fillStyle = '#22c55e';
  continents.forEach(([x, y, rx, ry]) => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0.3, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  for (let i = 0; i < 18; i++) {
    ctx.beginPath();
    ctx.ellipse((i * 43) % 256, 16 + ((i * 29) % 96), 18, 5, 0.1, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildSeaTurtle(): THREE.Group {
  const g = new THREE.Group();
  const shellMat = new THREE.MeshLambertMaterial({ color: '#15803d' });
  const skinMat = new THREE.MeshLambertMaterial({ color: '#84cc16' });
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 8), shellMat);
  shell.scale.set(1.0, 0.45, 1.3);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), skinMat);
  head.position.set(0, 0.05, 1.25);
  const fL = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.1, 0.42), skinMat);
  fL.position.set(-0.95, -0.05, 0.45);
  fL.rotation.y = 0.35;
  fL.name = 'flipper_l';
  const fR = fL.clone();
  fR.position.x = 0.95;
  fR.rotation.y = -0.35;
  fR.name = 'flipper_r';
  g.add(shell, head, fL, fR);
  return g;
}

function buildMantaRay(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: '#334155', side: THREE.DoubleSide });
  const wingGeo = new THREE.ConeGeometry(2.4, 2.2, 4);
  wingGeo.scale(1.6, 0.12, 0.95);
  const body = new THREE.Mesh(wingGeo, mat);
  const tail = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.06, 2.4, 5),
    mat
  );
  tail.rotation.x = Math.PI / 2;
  tail.position.z = -1.7;
  g.add(body, tail);
  return g;
}

function buildJellyfish(colorHex: string): THREE.Group {
  const g = new THREE.Group();
  const bell = new THREE.Mesh(
    new THREE.SphereGeometry(0.85, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.78 })
  );
  g.add(bell);
  const tentMat = new THREE.MeshBasicMaterial({ color: '#e9d5ff' });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.02, 1.6, 5), tentMat);
    t.position.set(Math.cos(a) * 0.42, -0.75, Math.sin(a) * 0.42);
    g.add(t);
  }
  return g;
}

function buildSubmarineDock(dockLabel: string): THREE.Group {
  const g = new THREE.Group();
  const hullMat = new THREE.MeshLambertMaterial({ color: '#fbbf24' });
  const trimMat = new THREE.MeshLambertMaterial({ color: '#0284c7' });
  const glassMat = new THREE.MeshBasicMaterial({ color: '#bae6fd' });

  const base = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.5, 5.0), trimMat);
  base.position.y = 0.25;
  const hull = new THREE.Mesh(new THREE.CapsuleGeometry(1.35, 3.6, 6, 12), hullMat);
  hull.rotation.z = Math.PI / 2;
  hull.position.set(0, 1.85, 0);
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.8, 1.3, 10), trimMat);
  tower.position.set(0.2, 3.25, 0);
  const periscope = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.0, 0.2), hullMat);
  periscope.position.set(0.2, 4.15, 0);
  [-1.0, 0, 1.0].forEach((px) => {
    const port = new THREE.Mesh(new THREE.CircleGeometry(0.32, 12), glassMat);
    port.position.set(px, 1.9, 1.36);
    g.add(port);
  });
  const label = createFloatingLabelSprite(dockLabel, 'Pilih 3 Wilayah [E]', '#22d3ee', 5.8, 1.8);
  label.position.set(0, 5.6, 0);
  g.add(base, hull, tower, periscope, label);
  return g;
}

function buildRocketPadDock(dockLabel: string): THREE.Group {
  const g = new THREE.Group();
  const padMat = new THREE.MeshLambertMaterial({ color: '#334155' });
  const whiteMat = new THREE.MeshLambertMaterial({ color: '#f8fafc' });
  const redMat = new THREE.MeshLambertMaterial({ color: '#ef4444' });

  const pad = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.4, 0.6, 12), padMat);
  pad.position.y = 0.3;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 5.2, 14), whiteMat);
  body.position.y = 3.6;
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.98, 2.2, 14), redMat);
  nose.position.y = 7.3;
  const windowGlass = new THREE.Mesh(
    new THREE.CircleGeometry(0.38, 14),
    new THREE.MeshBasicMaterial({ color: '#38bdf8' })
  );
  windowGlass.position.set(0, 4.5, 1.02);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.6, 1.1), redMat);
    fin.position.set(Math.cos(a) * 1.15, 1.5, Math.sin(a) * 1.15);
    fin.rotation.y = -a + Math.PI / 2;
    g.add(fin);
  }
  const glow = new THREE.Mesh(
    new THREE.ConeGeometry(0.75, 1.3, 10),
    new THREE.MeshBasicMaterial({ color: '#fbbf24' })
  );
  glow.rotation.x = Math.PI;
  glow.position.y = 0.9;

  const label = createFloatingLabelSprite(dockLabel, 'Pilih Planet / Stasiun [E]', '#fbbf24', 5.8, 1.8);
  label.position.set(0, 9.4, 0);
  g.add(pad, body, nose, windowGlass, glow, label);
  return g;
}

function buildCamelProp(colorHex = '#d97706'): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: colorHex });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.95, 2.0), mat);
  body.position.y = 1.45;
  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 8), mat);
  hump.position.set(0, 2.0, 0);
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.15, 0.4), mat);
  neck.position.set(0, 2.0, 1.05);
  neck.rotation.x = 0.3;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.42, 0.65), mat);
  head.position.set(0, 2.55, 1.35);
  [
    [-0.36, 0.72],
    [0.36, 0.72],
    [-0.36, -0.72],
    [0.36, -0.72],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.05, 0.22), mat);
    leg.position.set(lx, 0.52, lz);
    g.add(leg);
  });
  g.add(body, hump, neck, head);
  return g;
}

function buildTongkonanHouse(): THREE.Group {
  const g = new THREE.Group();
  const wood = new THREE.MeshLambertMaterial({ color: '#78350f' });
  const roofMat = new THREE.MeshLambertMaterial({ color: '#1e293b' });
  const trimMat = new THREE.MeshLambertMaterial({ color: '#dc2626' });
  const goldMat = new THREE.MeshLambertMaterial({ color: '#fbbf24' });

  for (const sx of [-2.0, 2.0]) {
    for (const sz of [-2.4, 2.4]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.0, 0.32), wood);
      p.position.set(sx, 1.0, sz);
      g.add(p);
    }
  }
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.2, 5.2), wood);
  cabin.position.y = 3.0;
  cabin.castShadow = true;
  const band = new THREE.Mesh(new THREE.BoxGeometry(4.55, 0.45, 5.35), trimMat);
  band.position.y = 2.2;
  const horn = new THREE.Mesh(new THREE.BoxGeometry(4.55, 0.22, 5.35), goldMat);
  horn.position.y = 3.7;

  // Curved boat-like saddle roof using two tilted wings + front/back peaks
  const roofCenter = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.2, 6.2), roofMat);
  roofCenter.position.y = 4.6;
  const peakF = new THREE.Mesh(new THREE.ConeGeometry(2.6, 2.8, 4), roofMat);
  peakF.position.set(0, 5.9, 3.2);
  peakF.rotation.x = 0.38;
  peakF.rotation.y = Math.PI / 4;
  const peakB = peakF.clone();
  peakB.position.z = -3.2;
  peakB.rotation.x = -0.38;

  g.add(cabin, band, horn, roofCenter, peakF, peakB);
  return g;
}

export function buildRichZoneScenery(opts: {
  worldGroup: THREE.Group;
  zoneDef: ZoneDefinition;
  colliders: ZoneColliderBox[];
  interactTargets: ZoneInteractTarget[];
}): RichZoneSceneryHandle {
  const { worldGroup, zoneDef, colliders, interactTargets } = opts;
  const wId = zoneDef.worldId;
  const zId = zoneDef.id;

  const kelps: { mesh: THREE.Object3D; phase: number }[] = [];
  const fishes: { mesh: THREE.Object3D; cx: number; cz: number; y: number; r: number; speed: number; phase: number }[] = [];
  const turtles: { mesh: THREE.Object3D; cx: number; cz: number; y: number; r: number; speed: number; phase: number }[] = [];
  const jellies: { mesh: THREE.Object3D; baseY: number; phase: number }[] = [];
  const spinners: { mesh: THREE.Object3D; axis: 'x' | 'y' | 'z'; speed: number }[] = [];
  const flyers: { mesh: THREE.Object3D; cx: number; cz: number; y: number; r: number; speed: number; phase: number }[] = [];
  let bubbles: THREE.Points | null = null;
  let manta: THREE.Object3D | null = null;

  const BUILDING_SLOTS_2D: [number, number][] = DISPERSED_OTHER_SLOTS.map(([bx, bz]) => [bx, bz]);
  const inhabitantCenters: [number, number][] = [];
  const nearBuildingSlot = (x: number, z: number, minDist = 11) =>
    BUILDING_SLOTS_2D.some(([bx, bz]) => Math.hypot(x - bx, z - bz) < minDist) ||
    inhabitantCenters.some(([hx, hz]) => Math.hypot(x - hx, z - hz) < 8.5);

  // 1. Central Dock / Vehicle (lets player pick between the 3 sub-zones in 3D!)
  const dockPos: [number, number] = [0, -18];
  if (wId === 'samudra') {
    const sub = buildSubmarineDock('🚢 Kapal Selam');
    sub.position.set(dockPos[0], 0, dockPos[1]);
    worldGroup.add(sub);
    colliders.push({ minX: -3.2, maxX: 3.2, minZ: dockPos[1] - 2.3, maxZ: dockPos[1] + 2.3 });
    interactTargets.push({
      kind: 'zone_dock',
      id: 'dock-samudra',
      label: '🚢 Dermaga Kapal Selam (Pilih Tujuan)',
      sublabel: 'Taman Karang · Kapal Karam · Palung',
      x: dockPos[0],
      z: dockPos[1] + 4.2,
      radius: 4.5,
    });
  } else if (wId === 'falak') {
    const pad = buildRocketPadDock('🚀 Landasan Roket');
    pad.position.set(dockPos[0], 0, dockPos[1]);
    worldGroup.add(pad);
    colliders.push({ minX: -3.6, maxX: 3.6, minZ: dockPos[1] - 3.6, maxZ: dockPos[1] + 3.6 });
    interactTargets.push({
      kind: 'zone_dock',
      id: 'dock-falak',
      label: '🚀 Landasan Roket (Pilih Planet)',
      sublabel: 'Stasiun Orbit · Bulan · Mars',
      x: dockPos[0],
      z: dockPos[1] + 4.8,
      radius: 4.6,
    });
  } else if (wId === 'nusantara') {
    const dockLabel = createFloatingLabelSprite(
      '⛵ Dermaga Pinisi',
      'Berlayar ke 3 Wilayah [E]',
      '#06b6d4',
      5.8,
      1.8
    );
    dockLabel.position.set(0, 5.2, -26);
    worldGroup.add(dockLabel);
    interactTargets.push({
      kind: 'zone_dock',
      id: 'dock-nusantara',
      label: '⛵ Dermaga Pinisi (Pilih Wilayah)',
      sublabel: 'Pesisir · Tongkonan · Serambi Aceh',
      x: 0,
      z: -24,
      radius: 4.8,
    });
  } else if (wId === 'hijrah') {
    const caravan = new THREE.Group();
    caravan.position.set(0, 0, -18);
    const tent = new THREE.Mesh(
      new THREE.ConeGeometry(3.4, 3.0, 4),
      new THREE.MeshLambertMaterial({ color: '#b91c1c' })
    );
    tent.rotation.y = Math.PI / 4;
    tent.position.set(-2.6, 1.5, 0);
    const camel = buildCamelProp('#d97706');
    camel.position.set(2.4, 0, 0.5);
    camel.rotation.y = -0.4;
    const label = createFloatingLabelSprite(
      '🐪 Pos Kafilah Hijrah',
      'Pindah Wilayah Sirah [E]',
      '#f59e0b',
      5.8,
      1.8
    );
    label.position.set(0, 4.6, 0);
    caravan.add(tent, camel, label);
    worldGroup.add(caravan);
    colliders.push({ minX: -5, maxX: 4.5, minZ: -20.5, maxZ: -15.5 });
    interactTargets.push({
      kind: 'zone_dock',
      id: 'dock-hijrah',
      label: '🐪 Pos Kafilah (Pindah Wilayah)',
      sublabel: 'Oasis Quba · Jabal Nur · Kebun Kurma',
      x: 0,
      z: -13.5,
      radius: 4.6,
    });
  }

  // 2. SAMUDRA HIKMAH (karang / kapal / palung)
  if (wId === 'samudra') {
    const coralCols =
      zId === 'palung'
        ? ['#a855f7', '#22d3ee', '#ec4899', '#6366f1']
        : ['#f43f5e', '#f97316', '#a855f7', '#10b981', '#eab308', '#ec4899'];

    // Underwater Inhabitant Research Pods & Diver Stations
    const seaHabitats: [number, number, number][] = [
      [-42, 18, 0.4],
      [44, 12, -0.5],
      [-42, -46, 0.8],
      [50, -38, -0.7],
      [-18, 62, 0.2],
      [38, 72, -0.3],
      [-74, 6, 1.1],
    ];
    seaHabitats.forEach(([hx, hz, rot], idx) => {
      inhabitantCenters.push([hx, hz]);
      const dome = buildSeaHabitatDome(idx);
      dome.position.set(hx, 0, hz);
      dome.rotation.y = rot;
      worldGroup.add(dome);
      colliders.push({ minX: hx - 4.4, maxX: hx + 4.4, minZ: hz - 4.4, maxZ: hz + 4.4 });
    });

    // Overhead shimmering sea surface + sunlight rays (except abyss palung)
    if (zId !== 'palung') {
      const seaTop = new THREE.Mesh(
        new THREE.PlaneGeometry(460, 460),
        new THREE.MeshBasicMaterial({
          color: zId === 'karang' ? '#7dd3fc' : '#38bdf8',
          transparent: true,
          opacity: 0.34,
          side: THREE.DoubleSide,
        })
      );
      seaTop.rotation.x = Math.PI / 2;
      seaTop.position.y = 26;
      worldGroup.add(seaTop);

      const rayMat = new THREE.MeshBasicMaterial({
        color: '#e0f2fe',
        transparent: true,
        opacity: zId === 'karang' ? 0.14 : 0.08,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      for (let r = 0; r < 8; r++) {
        const ray = new THREE.Mesh(new THREE.ConeGeometry(4.5, 28, 12, 1, true), rayMat);
        ray.position.set(-70 + r * 20, 14, -36 + (r % 3) * 32);
        ray.rotation.z = 0.16;
        worldGroup.add(ray);
      }
    }

    // Dense 108 inner corals + 52 horizon coral silhouettes
    for (let i = 0; i < 160; i++) {
      const isHorizon = i >= 108;
      const a = (i * 2.39996) % (Math.PI * 2);
      const rad = isHorizon ? 124 + (i % 6) * 14 : 18 + ((i * 11) % 98);
      const cx = Math.cos(a) * rad;
      const cz = Math.sin(a) * rad;
      if (!isHorizon && (Math.hypot(cx, cz + 18) < 9 || nearBuildingSlot(cx, cz))) continue;
      const coral = buildCoralReef(coralCols[i % coralCols.length]);
      const sc = isHorizon ? 1.9 + (i % 3) * 0.6 : 0.85 + (i % 4) * 0.25;
      coral.scale.setScalar(sc);
      coral.position.set(cx, 0, cz);
      coral.rotation.y = a;
      worldGroup.add(coral);
    }

    // 44 Sea Kelp stalks + 32 seabed boulders across expanded seabed
    const kelpMat = new THREE.MeshLambertMaterial({ color: zId === 'palung' ? '#0f766e' : '#16a34a' });
    const rockMat = new THREE.MeshLambertMaterial({ color: zId === 'palung' ? '#334155' : '#78716c' });
    for (let k = 0; k < 44; k++) {
      const a = (k / 44) * Math.PI * 2 + 0.2;
      const rad = 22 + (k % 7) * 13;
      const kx = Math.cos(a) * rad;
      const kz = Math.sin(a) * rad;
      if (nearBuildingSlot(kx, kz)) continue;
      const kg = new THREE.Group();
      for (let seg = 0; seg < 4; seg++) {
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.5, 0.16), kelpMat);
        leaf.position.set((seg % 2 ? 0.12 : -0.12), seg * 1.35 + 0.75, 0);
        kg.add(leaf);
      }
      kg.position.set(kx, 0, kz);
      worldGroup.add(kg);
      kelps.push({ mesh: kg, phase: k * 0.6 });
    }
    for (let rk = 0; rk < 32; rk++) {
      const a = (rk * 1.7) % (Math.PI * 2);
      const rad = 24 + (rk % 6) * 14;
      const rx = Math.cos(a) * rad;
      const rz = Math.sin(a) * rad;
      if (nearBuildingSlot(rx, rz)) continue;
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(1.1 + (rk % 3) * 0.65, 0),
        rockMat
      );
      rock.position.set(rx, 0.5, rz);
      rock.scale.y = 0.65;
      worldGroup.add(rock);
    }

    // Rising ocean bubbles (300 particles spread wide)
    const bPts: number[] = [];
    for (let b = 0; b < 300; b++) {
      bPts.push(
        (Math.random() - 0.5) * 210,
        Math.random() * 22 + 0.5,
        (Math.random() - 0.5) * 210
      );
    }
    const bGeo = new THREE.BufferGeometry();
    bGeo.setAttribute('position', new THREE.Float32BufferAttribute(bPts, 3));
    bubbles = new THREE.Points(
      bGeo,
      new THREE.PointsMaterial({ color: '#e0f2fe', size: 0.42, transparent: true, opacity: 0.75 })
    );
    worldGroup.add(bubbles);

    // 4 Schools of colorful fish (20 fish)
    for (let s = 0; s < 4; s++) {
      const cx = (s % 2 === 0 ? -1 : 1) * (16 + s * 5);
      const cz = (s < 2 ? -1 : 1) * (14 + s * 4);
      const col = coralCols[(s + 1) % coralCols.length];
      for (let f = 0; f < 5; f++) {
        const fish = buildFish(col);
        fish.scale.setScalar(0.85 + (f % 2) * 0.25);
        worldGroup.add(fish);
        fishes.push({
          mesh: fish,
          cx: cx + f * 0.8,
          cz: cz - f * 0.6,
          y: 3.2 + s * 1.3 + (f % 3) * 0.5,
          r: 6.5 + (f % 2) * 2.5,
          speed: 0.75 + s * 0.12,
          phase: f * 0.55 + s * 1.4,
        });
      }
    }

    // 2 Swimming Sea Turtles + 1 Gliding Manta Ray
    for (let t = 0; t < 2; t++) {
      const turtle = buildSeaTurtle();
      worldGroup.add(turtle);
      turtles.push({
        mesh: turtle,
        cx: t === 0 ? -12 : 14,
        cz: t === 0 ? -8 : 12,
        y: 5.5 + t * 2.5,
        r: 16 + t * 5,
        speed: 0.34,
        phase: t * Math.PI,
      });
    }
    const ray = buildMantaRay();
    worldGroup.add(ray);
    manta = ray;

    // Zone-specific Hero Landmarks
    if (zId === 'kapal') {
      const wreck = new THREE.Group();
      wreck.position.set(14, 0, -28);
      wreck.rotation.set(0.14, -0.55, -0.18);
      const hullMat = new THREE.MeshLambertMaterial({ color: '#78350f' });
      const hull = new THREE.Mesh(new THREE.BoxGeometry(16, 4.2, 5.8), hullMat);
      hull.position.y = 2.1;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.4, 5.2), new THREE.MeshLambertMaterial({ color: '#92400e' }));
      deck.position.y = 4.3;
      const mast1 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 11.5, 8), hullMat);
      mast1.position.set(-2.5, 9.2, 0);
      mast1.rotation.z = 0.16;
      const mast2 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 8.8, 8), hullMat);
      mast2.position.set(3.2, 7.8, 0);
      mast2.rotation.z = -0.12;
      const chest = new THREE.Mesh(
        new THREE.BoxGeometry(2.0, 1.3, 1.3),
        new THREE.MeshLambertMaterial({ color: '#fbbf24' })
      );
      chest.position.set(-4.5, 1.0, 4.2);
      wreck.add(hull, deck, mast1, mast2, chest);
      worldGroup.add(wreck);
      colliders.push({ minX: 6, maxX: 22, minZ: -34, maxZ: -22 });
    } else if (zId === 'palung') {
      const jellyCols = ['#a855f7', '#22d3ee', '#ec4899', '#38bdf8', '#c084fc', '#2dd4bf'];
      for (let j = 0; j < 8; j++) {
        const a = (j / 8) * Math.PI * 2;
        const rad = 16 + (j % 3) * 10;
        const jf = buildJellyfish(jellyCols[j % jellyCols.length]);
        const by = 4.5 + (j % 4) * 2.2;
        jf.position.set(Math.cos(a) * rad, by, Math.sin(a) * rad);
        worldGroup.add(jf);
        jellies.push({ mesh: jf, baseY: by, phase: j * 0.9 });
      }
      // Glowing deep-sea crystal spires
      for (let cr = 0; cr < 12; cr++) {
        const a = (cr / 12) * Math.PI * 2 + 0.3;
        const rad = 24 + (cr % 3) * 9;
        const spire = new THREE.Mesh(
          new THREE.ConeGeometry(0.75, 4.2 + (cr % 3) * 1.4, 5),
          new THREE.MeshBasicMaterial({ color: jellyCols[cr % jellyCols.length] })
        );
        spire.position.set(Math.cos(a) * rad, 2.0, Math.sin(a) * rad);
        worldGroup.add(spire);
      }
    }
  }

  // 3. ANGKASA & FALAK (orbit / bulan / mars)
  if (wId === 'falak') {
    // Rich starfield for orbit/bulan + distant glowing Earth
    if (zoneDef.stars) {
      const starGeo = new THREE.BufferGeometry();
      const pts: number[] = [];
      for (let i = 0; i < 650; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI * 0.48;
        const rad = 155 + Math.random() * 80;
        pts.push(
          Math.cos(theta) * Math.cos(phi) * rad,
          Math.sin(phi) * rad + 10,
          Math.sin(theta) * Math.cos(phi) * rad
        );
      }
      starGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      worldGroup.add(
        new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xfef08a, size: 1.4 }))
      );

      // Giant Textured Blue Earth in Sky
      const earth = new THREE.Mesh(
        new THREE.SphereGeometry(28, 24, 18),
        new THREE.MeshLambertMaterial({ map: createEarthTexture() })
      );
      earth.position.set(-72, 62, -110);
      worldGroup.add(earth);
      spinners.push({ mesh: earth, axis: 'y', speed: 0.08 });
    }

    const spaceHabitats: [number, number, number][] = [
      [-34, 20, 0.5],
      [34, 20, -0.5],
      [-36, -24, 2.3],
      [36, -24, -2.3],
      [-18, 44, 0.1],
      [22, -48, Math.PI],
    ];
    spaceHabitats.forEach(([hx, hz, rot], idx) => {
      inhabitantCenters.push([hx, hz]);
      const pod = buildSpaceHabitatModule(idx);
      pod.position.set(hx, 0, hz);
      pod.rotation.y = rot;
      worldGroup.add(pod);
      colliders.push({ minX: hx - 4.2, maxX: hx + 4.2, minZ: hz - 4.2, maxZ: hz + 4.2 });
    });

    if (zId === 'orbit') {
      // Octagonal Central Station Deck + 5 Skybridge Corridors to Outpost Landing Pads
      const deckMat = new THREE.MeshLambertMaterial({ color: '#334155' });
      const glowMat = new THREE.MeshBasicMaterial({ color: '#22d3ee' });

      const deck = new THREE.Mesh(
        new THREE.CylinderGeometry(48, 49, 0.9, 8),
        deckMat
      );
      deck.position.y = -0.35;
      deck.receiveShadow = true;
      const glowRing = new THREE.Mesh(
        new THREE.TorusGeometry(47.2, 0.35, 8, 8),
        glowMat
      );
      glowRing.rotation.x = Math.PI / 2;
      glowRing.rotation.z = Math.PI / 8;
      glowRing.position.y = 0.25;
      worldGroup.add(deck, glowRing);

      DISPERSED_OTHER_SLOTS.forEach(([bx, bz]) => {
        const pad = new THREE.Mesh(new THREE.CylinderGeometry(14, 15, 0.9, 8), deckMat);
        pad.position.set(bx, -0.35, bz);
        pad.receiveShadow = true;
        const padRing = new THREE.Mesh(new THREE.TorusGeometry(13.6, 0.28, 8, 8), glowMat);
        padRing.rotation.x = Math.PI / 2;
        padRing.rotation.z = Math.PI / 8;
        padRing.position.set(bx, 0.22, bz);
        worldGroup.add(pad, padRing);

        const dist = Math.hypot(bx, bz);
        const startR = 44;
        const endR = Math.max(startR + 6, dist - 11);
        const midR = (startR + endR) * 0.5;
        const len = endR - startR;
        const ang = Math.atan2(bx, bz);
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.55, len), deckMat);
        bridge.position.set(Math.sin(ang) * midR, -0.22, Math.cos(ang) * midR);
        bridge.rotation.y = ang;
        bridge.receiveShadow = true;
        const railL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, len), glowMat);
        railL.position.set(-2.5, 0.35, 0);
        const railR = railL.clone();
        railR.position.x = 2.5;
        bridge.add(railL, railR);
        worldGroup.add(bridge);
      });

      // 4 Giant Solar Panel Wings around the station
      const panelMat = new THREE.MeshLambertMaterial({ color: '#1d4ed8' });
      const frameMat = new THREE.MeshLambertMaterial({ color: '#cbd5e1' });
      for (let w = 0; w < 4; w++) {
        const a = (w / 4) * Math.PI * 2 + Math.PI / 4;
        const wing = new THREE.Group();
        const mast = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 18), frameMat);
        const panel = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.16, 15), panelMat);
        wing.add(mast, panel);
        wing.position.set(Math.sin(a) * 56, 1.5, Math.cos(a) * 56);
        wing.rotation.y = a;
        worldGroup.add(wing);
      }

      // Central Observatory Astrolabe Spire + Orbiting Satellite Drone
      const astro = buildAstrolabeLandmark();
      astro.position.set(0, 0, -34);
      worldGroup.add(astro);

      for (let s = 0; s < 2; s++) {
        const sat = new THREE.Group();
        const body = new THREE.Mesh(
          new THREE.BoxGeometry(1.4, 0.9, 1.4),
          new THREE.MeshLambertMaterial({ color: '#e2e8f0' })
        );
        const wingL = new THREE.Mesh(
          new THREE.BoxGeometry(2.6, 0.08, 0.9),
          new THREE.MeshLambertMaterial({ color: '#2563eb' })
        );
        wingL.position.x = -2.0;
        const wingR = wingL.clone();
        wingR.position.x = 2.0;
        sat.add(body, wingL, wingR);
        worldGroup.add(sat);
        flyers.push({
          mesh: sat,
          cx: 0,
          cz: 0,
          y: 13 + s * 4,
          r: 24 + s * 10,
          speed: 0.38 - s * 0.12,
          phase: s * Math.PI,
        });
      }
    } else if (zId === 'bulan') {
      // Raised Lunar Craters + Moon Boulders + Hilal Monument
      const craterMat = new THREE.MeshLambertMaterial({ color: '#6b7280' });
      const rockMat = new THREE.MeshLambertMaterial({ color: '#9ca3af' });
      for (let c = 0; c < 34; c++) {
        const a = (c * 2.1) % (Math.PI * 2);
        const rad = 20 + (c % 8) * 12;
        const cx = Math.cos(a) * rad;
        const cz = Math.sin(a) * rad;
        if (nearBuildingSlot(cx, cz)) continue;
        const size = 2.6 + (c % 4) * 1.4;
        const rim = new THREE.Mesh(new THREE.TorusGeometry(size, 0.48, 7, 18), craterMat);
        rim.rotation.x = Math.PI / 2;
        rim.position.set(cx, 0.2, cz);
        worldGroup.add(rim);
      }
      for (let r = 0; r < 42; r++) {
        const a = (r * 1.65) % (Math.PI * 2);
        const rad = 22 + (r % 9) * 11;
        const rx = Math.cos(a) * rad;
        const rz = Math.sin(a) * rad;
        if (nearBuildingSlot(rx, rz)) continue;
        const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9 + (r % 3) * 0.5, 0), rockMat);
        boulder.position.set(rx, 0.5, rz);
        worldGroup.add(boulder);
      }
      const astro = buildAstrolabeLandmark();
      astro.position.set(18, 0, -28);
      worldGroup.add(astro);
    } else if (zId === 'mars') {
      // Mars Mesas + 3 Green Biodomes
      const mesaMat = new THREE.MeshLambertMaterial({ color: '#9a3412' });
      for (let m = 0; m < 24; m++) {
        const a = (m / 24) * Math.PI * 2;
        const rad = 108 + (m % 3) * 16;
        const h = 8 + (m % 4) * 4;
        const mesa = new THREE.Mesh(new THREE.CylinderGeometry(4, 6.5, h, 7), mesaMat);
        mesa.position.set(Math.cos(a) * rad, h / 2, Math.sin(a) * rad);
        worldGroup.add(mesa);
      }
      const domePositions: [number, number][] = [
        [-18, -28],
        [18, -28],
        [0, -34],
      ];
      domePositions.forEach(([dx, dz]) => {
        const base = new THREE.Mesh(
          new THREE.CylinderGeometry(5.5, 5.8, 0.5, 18),
          new THREE.MeshLambertMaterial({ color: '#475569' })
        );
        base.position.set(dx, 0.25, dz);
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(5.2, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
          new THREE.MeshBasicMaterial({ color: '#86efac', transparent: true, opacity: 0.35 })
        );
        dome.position.set(dx, 0.4, dz);
        const tree = buildNusantaraTree(1.0, false);
        tree.position.set(dx, 0.5, dz);
        worldGroup.add(base, dome, tree);
        colliders.push({ minX: dx - 5.2, maxX: dx + 5.2, minZ: dz - 5.2, maxZ: dz + 5.2 });
      });
    }
  }

  // 4. KAMPUNG NUSANTARA (pesisir / toraja / aceh)
  if (wId === 'nusantara') {
    // Horizon mountains pushed out beyond expanded village
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const r = 250 + (i % 3) * 28;
      const mt = buildSnowMountain(64, 68 + (i % 3) * 20, i % 2 ? '#4f8548' : '#3d703b');
      mt.position.set(Math.sin(a) * r, 0, Math.cos(a) * r);
      worldGroup.add(mt);
    }

    // Inhabitant Kampung Stilt Houses & Warung Shops
    const kampungHouses: [number, number, number][] = [
      [-40, 16, Math.PI * 0.2],
      [42, 16, -Math.PI * 0.25],
      [-46, -24, Math.PI * 0.5],
      [46, -22, -Math.PI * 0.5],
      [-22, 56, Math.PI],
      [30, 56, Math.PI],
      [-64, -14, Math.PI * 0.35],
      [64, -12, -Math.PI * 0.35],
      [-56, 40, Math.PI * 0.7],
      [54, 38, -Math.PI * 0.75],
    ];
    kampungHouses.forEach(([hx, hz, rot], idx) => {
      inhabitantCenters.push([hx, hz]);
      const home = idx % 3 === 1 ? buildTownShop(idx) : buildKampungStiltHouse(idx);
      home.position.set(hx, 0, hz);
      home.rotation.y = rot;
      worldGroup.add(home);
      colliders.push({ minX: hx - 3.6, maxX: hx + 3.6, minZ: hz - 3.6, maxZ: hz + 3.6 });
    });

    // Lush Nusantara Trees & Palms across wide island
    for (let t = 0; t < 80; t++) {
      const a = (t / 80) * Math.PI * 2 + 0.15;
      const rad = 28 + (t % 8) * 12;
      const tx = Math.cos(a) * rad;
      const tz = Math.sin(a) * rad;
      if (zId === 'pesisir' && tz < -26) continue;
      if (Math.hypot(tx, tz) < 22 || nearBuildingSlot(tx, tz)) continue;
      const tree =
        zId === 'toraja'
          ? buildNusantaraTree(1.0 + (t % 3) * 0.2, true)
          : t % 2 === 0
          ? buildPalmTree(1.0 + (t % 3) * 0.16)
          : buildNusantaraTree(0.95 + (t % 3) * 0.2, false);
      tree.position.set(tx, 0, tz);
      worldGroup.add(tree);
    }

    if (zId === 'toraja') {
      const spots: [number, number, number][] = [
        [-14, -26, 0.2],
        [14, -26, -0.2],
        [-35, 6, Math.PI / 3],
        [35, 6, -Math.PI / 3],
      ];
      spots.forEach(([hx, hz, rot]) => {
        const house = buildTongkonanHouse();
        house.position.set(hx, 0, hz);
        house.rotation.y = rot;
        worldGroup.add(house);
        colliders.push({ minX: hx - 2.6, maxX: hx + 2.6, minZ: hz - 2.8, maxZ: hz + 2.8 });
      });
    } else if (zId === 'aceh') {
      const masjid = buildMosqueLandmark();
      masjid.position.set(0, 0, -40);
      worldGroup.add(masjid);
      colliders.push({ minX: -9, maxX: 9, minZ: -48, maxZ: -32 });

      const pool = new THREE.Mesh(
        new THREE.BoxGeometry(10, 0.12, 12),
        new THREE.MeshLambertMaterial({ color: '#38bdf8', transparent: true, opacity: 0.86 })
      );
      pool.position.set(0, 0.08, -28);
      worldGroup.add(pool);
    }

    // Circling coastal seabirds overhead in Nusantara
    const birdMat = new THREE.MeshLambertMaterial({ color: '#f8fafc' });
    for (let b = 0; b < 5; b++) {
      const bird = new THREE.Group();
      const bBody = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.25, 0.7), birdMat);
      const wL = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.35), birdMat);
      wL.position.set(-0.55, 0.06, 0);
      wL.rotation.z = 0.2;
      const wR = wL.clone();
      wR.position.x = 0.55;
      wR.rotation.z = -0.2;
      bird.add(bBody, wL, wR);
      worldGroup.add(bird);
      flyers.push({
        mesh: bird,
        cx: 0,
        cz: -10,
        y: 16 + (b % 3) * 2.5,
        r: 22 + b * 4,
        speed: 0.45 + b * 0.06,
        phase: b * 1.25,
      });
    }
  }

  // 5. LEMBAH HIJRAH (oasis / bukit / kebun)
  if (wId === 'hijrah') {
    const desertHomes: [number, number, number][] = [
      [-40, 18, 0.4],
      [42, 16, -0.4],
      [-46, -24, Math.PI * 0.4],
      [46, -26, -Math.PI * 0.4],
      [-24, 56, Math.PI],
      [28, 56, Math.PI],
      [-64, -12, Math.PI * 0.5],
      [64, -10, -Math.PI * 0.5],
      [-54, 40, Math.PI * 0.75],
      [54, 40, -Math.PI * 0.75],
    ];
    desertHomes.forEach(([hx, hz, rot], idx) => {
      inhabitantCenters.push([hx, hz]);
      const dwelling = buildDesertDwelling(idx);
      dwelling.position.set(hx, 0, hz);
      dwelling.rotation.y = rot;
      worldGroup.add(dwelling);
      colliders.push({ minX: hx - 4.0, maxX: hx + 4.0, minZ: hz - 3.6, maxZ: hz + 3.6 });
    });

    for (let t = 0; t < 76; t++) {
      const a = (t / 76) * Math.PI * 2 + 0.1;
      const rad = zId === 'kebun' ? 24 + (t % 8) * 11.5 : 32 + (t % 7) * 12;
      const tx = Math.cos(a) * rad;
      const tz = Math.sin(a) * rad;
      if (Math.hypot(tx, tz) < 18 || Math.hypot(tx, tz + 18) < 9 || nearBuildingSlot(tx, tz)) continue;
      const palm = buildPalmTree(0.95 + (t % 3) * 0.22);
      palm.position.set(tx, 0, tz);
      worldGroup.add(palm);
    }

    if (zId === 'bukit') {
      const rockMat = new THREE.MeshLambertMaterial({ color: '#b45309' });
      for (let c = 0; c < 18; c++) {
        const a = (c / 18) * Math.PI * 2;
        const rad = 104 + (c % 3) * 14;
        const h = 11 + (c % 4) * 5;
        const cliff = new THREE.Mesh(new THREE.ConeGeometry(8.2, h, 6), rockMat);
        cliff.position.set(Math.cos(a) * rad, h / 2, Math.sin(a) * rad);
        worldGroup.add(cliff);
      }
      // Cave arch silhouette at north ridge
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(6.5, 2.2, 8, 16, Math.PI),
        rockMat
      );
      arch.position.set(0, 0, -40);
      worldGroup.add(arch);
    } else if (zId === 'kebun') {
      // Stone well + camel + market crates
      const wellBase = new THREE.Mesh(
        new THREE.CylinderGeometry(2.2, 2.5, 1.4, 14),
        new THREE.MeshLambertMaterial({ color: '#9ca3af' })
      );
      wellBase.position.set(12, 0.7, -26);
      const wellWater = new THREE.Mesh(
        new THREE.CircleGeometry(1.75, 14),
        new THREE.MeshBasicMaterial({ color: '#38bdf8' })
      );
      wellWater.rotation.x = -Math.PI / 2;
      wellWater.position.set(12, 1.42, -26);
      worldGroup.add(wellBase, wellWater);
      colliders.push({ minX: 9.5, maxX: 14.5, minZ: -28.5, maxZ: -23.5 });
    }
  }

  return {
    update: (dt: number, elapsed: number) => {
      kelps.forEach((kp) => {
        kp.mesh.rotation.z = Math.sin(elapsed * 1.8 + kp.phase) * 0.14;
      });
      fishes.forEach((f) => {
        f.phase += dt * f.speed;
        const nx = f.cx + Math.cos(f.phase) * f.r;
        const nz = f.cz + Math.sin(f.phase) * f.r;
        f.mesh.position.set(nx, f.y + Math.sin(elapsed * 2.2 + f.phase) * 0.35, nz);
        f.mesh.rotation.y = -f.phase;
        const tail = f.mesh.getObjectByName('fish_tail');
        if (tail) {
          tail.rotation.y = Math.sin(elapsed * 9.5 + f.phase) * 0.45;
        }
      });
      turtles.forEach((tu) => {
        tu.phase += dt * tu.speed;
        const nx = tu.cx + Math.cos(tu.phase) * tu.r;
        const nz = tu.cz + Math.sin(tu.phase) * tu.r;
        tu.mesh.position.set(nx, tu.y + Math.sin(elapsed * 1.3 + tu.phase) * 0.45, nz);
        tu.mesh.rotation.y = -tu.phase;
        const fL = tu.mesh.getObjectByName('flipper_l');
        const fR = tu.mesh.getObjectByName('flipper_r');
        const stroke = Math.sin(elapsed * 4.5 + tu.phase) * 0.32;
        if (fL) fL.rotation.z = stroke;
        if (fR) fR.rotation.z = -stroke;
      });
      if (manta) {
        const ang = elapsed * 0.25;
        manta.position.set(Math.cos(ang) * 28, 12.5 + Math.sin(elapsed * 0.9) * 1.2, Math.sin(ang) * 28);
        manta.rotation.y = -ang;
        manta.rotation.z = Math.sin(elapsed * 2.6) * 0.12;
      }
      jellies.forEach((jf) => {
        jf.mesh.position.y = jf.baseY + Math.sin(elapsed * 1.7 + jf.phase) * 1.1;
        const pulse = 1 + Math.sin(elapsed * 3.0 + jf.phase) * 0.08;
        jf.mesh.scale.set(pulse, 1 / pulse, pulse);
      });
      flyers.forEach((fl) => {
        fl.phase += dt * fl.speed;
        fl.mesh.position.set(
          fl.cx + Math.cos(fl.phase) * fl.r,
          fl.y + Math.sin(elapsed * 2.0 + fl.phase) * 0.7,
          fl.cz + Math.sin(fl.phase) * fl.r
        );
        fl.mesh.rotation.y = -fl.phase;
      });
      spinners.forEach((sp) => {
        sp.mesh.rotation[sp.axis] += dt * sp.speed;
      });
      if (bubbles) {
        const attr = bubbles.geometry.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < attr.count; i++) {
          let by = attr.getY(i) + dt * 2.2;
          if (by > 24) by = 0.6;
          attr.setY(i, by);
        }
        attr.needsUpdate = true;
      }
    },
  };
}
