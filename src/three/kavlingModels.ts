import * as THREE from 'three';
import { KavlingItemId } from '../types/pai';
import { createFloatingLabelSprite, createSignTexture } from './proceduralAssets';

export const KAVLING_CENTER_X = 0;
export const KAVLING_CENTER_Y = 0.3;
export const KAVLING_CENTER_Z = 38;

export function getKavlingSlotCoords(slotIndex: number): { x: number; z: number } {
  const row = Math.floor(slotIndex / 4);
  const col = slotIndex % 4;
  const spacing = 4.2;
  const x = KAVLING_CENTER_X + (col - 1.5) * spacing;
  const z = KAVLING_CENTER_Z + (row - 1.5) * spacing;
  return { x, z };
}

export function buildKavlingFoundation(maxAniso: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(KAVLING_CENTER_X, KAVLING_CENTER_Y, KAVLING_CENTER_Z);

  // Clean bordered courtyard slab
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(19.2, 0.14, 19.2),
    new THREE.MeshStandardMaterial({ color: '#e9dfc7', roughness: 0.78 })
  );
  base.position.y = 0.07;
  base.receiveShadow = true;
  g.add(base);

  // Golden corner pillars
  const pillarGeo = new THREE.BoxGeometry(0.65, 1.5, 0.65);
  const pillarMat = new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.45, metalness: 0.25 });
  const capGeo = new THREE.OctahedronGeometry(0.42, 0);
  const capMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', emissive: '#92400e', roughness: 0.3 });

  [
    [-9.2, -9.2],
    [9.2, -9.2],
    [-9.2, 9.2],
    [9.2, 9.2],
  ].forEach(([px, pz]) => {
    const pil = new THREE.Mesh(pillarGeo, pillarMat);
    pil.position.set(px, 0.8, pz);
    pil.castShadow = true;
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.position.set(px, 1.75, pz);
    g.add(pil, cap);
  });

  // 4x4 grid slot pads
  const slotPadGeo = new THREE.BoxGeometry(3.6, 0.06, 3.6);
  for (let i = 0; i < 16; i++) {
    const row = Math.floor(i / 4);
    const col = i % 4;
    const sx = (col - 1.5) * 4.2;
    const sz = (row - 1.5) * 4.2;
    const pad = new THREE.Mesh(
      slotPadGeo,
      new THREE.MeshStandardMaterial({
        color: (row + col) % 2 === 0 ? '#cbd5e1' : '#dbeafe',
        roughness: 0.85,
      })
    );
    pad.position.set(sx, 0.15, sz);
    pad.receiveShadow = true;
    g.add(pad);
  }

  // Builder Kiosk Signboard on north-west edge of plot (facing plaza)
  const kiosk = new THREE.Group();
  kiosk.position.set(-10.6, 0, -6.5);
  const desk = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 1.15, 1.3),
    new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.7 })
  );
  desk.position.y = 0.58;
  desk.castShadow = true;
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(3.0, 0.28, 1.8),
    new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.55 })
  );
  roof.position.y = 2.65;
  const postL = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 1.5, 0.18),
    new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.4 })
  );
  postL.position.set(-1.1, 1.85, 0);
  const postR = postL.clone();
  postR.position.set(1.1, 1.85, 0);
  const signTex = createSignTexture('🏗️ KAVLING KARYA', 'Bangun Masjid & Taman!', '#15803d', maxAniso);
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 0.9),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  sign.position.set(0, 3.2, 0);
  sign.rotation.y = Math.PI;
  const signBack = sign.clone();
  signBack.rotation.y = 0;
  kiosk.add(desk, roof, postL, postR, sign, signBack);

  const floatBadge = createFloatingLabelSprite(
    '🏗️ KAVLING MASJID (4×4)',
    'Dekati [E] atau Ketuk 🔨',
    '#22c55e',
    6.4,
    1.85
  );
  floatBadge.position.set(0, 5.4, 0);
  kiosk.add(floatBadge);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.4, 1.85, 24),
    new THREE.MeshBasicMaterial({
      color: '#22c55e',
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, 0.08, 0);
  kiosk.add(ring);

  g.add(kiosk);

  return g;
}

export function buildKavlingStructure(
  itemId: KavlingItemId,
  nightGlow = false
): THREE.Group {
  const g = new THREE.Group();
  const glowIntensity = nightGlow ? 0.85 : 0.15;

  switch (itemId) {
    case 'lantai_marmer': {
      const tile = new THREE.Mesh(
        new THREE.BoxGeometry(3.75, 0.14, 3.75),
        new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.35 })
      );
      tile.position.y = 0.07;
      const inlay = new THREE.Mesh(
        new THREE.BoxGeometry(2.4, 0.16, 2.4),
        new THREE.MeshStandardMaterial({ color: '#fef08a', roughness: 0.25, metalness: 0.2 })
      );
      inlay.position.y = 0.08;
      inlay.rotation.y = Math.PI / 4;
      const center = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.55, 0.18, 8),
        new THREE.MeshStandardMaterial({ color: '#047857', roughness: 0.3 })
      );
      center.position.y = 0.09;
      g.add(tile, inlay, center);
      break;
    }

    case 'pohon_kurma': {
      const pot = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 0.35, 1.4),
        new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.75 })
      );
      pot.position.y = 0.175;
      const trunkMat = new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.85 });
      for (let i = 0; i < 4; i++) {
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.24 - i * 0.02, 0.28 - i * 0.02, 0.8, 7), trunkMat);
        seg.position.set(i * 0.08, 0.7 + i * 0.72, 0);
        seg.castShadow = true;
        g.add(seg);
      }
      const leafMat = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.65 });
      for (let a = 0; a < 6; a++) {
        const ang = (a / 6) * Math.PI * 2;
        const frond = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 1.85), leafMat);
        frond.position.set(0.24 + Math.sin(ang) * 0.85, 3.35, Math.cos(ang) * 0.85);
        frond.rotation.y = ang;
        frond.rotation.x = 0.22;
        frond.castShadow = true;
        g.add(frond);
      }
      const dates = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 8, 8),
        new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.5 })
      );
      dates.position.set(0.25, 3.0, 0);
      g.add(pot, dates);
      break;
    }

    case 'lampion_ramadhan': {
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.52, 0.3, 8),
        new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.5, roughness: 0.4 })
      );
      base.position.y = 0.15;
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.14, 3.1, 8),
        new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.6, roughness: 0.35 })
      );
      pole.position.y = 1.7;
      pole.castShadow = true;
      const arm = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.12, 0.12),
        new THREE.MeshStandardMaterial({ color: '#fbbf24', metalness: 0.55, roughness: 0.3 })
      );
      arm.position.set(0.4, 3.15, 0);
      const lantern = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.42, 0),
        new THREE.MeshStandardMaterial({
          color: '#fef08a',
          emissive: '#f59e0b',
          emissiveIntensity: nightGlow ? 1.5 : 0.45,
          roughness: 0.2,
        })
      );
      lantern.position.set(0.85, 2.7, 0);
      lantern.name = 'kavling_glow';
      g.add(base, pole, arm, lantern);
      break;
    }

    case 'taman_bunga': {
      const bed = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 0.24, 3.2),
        new THREE.MeshStandardMaterial({ color: '#65a30d', roughness: 0.85 })
      );
      bed.position.y = 0.12;
      g.add(bed);
      const cols = ['#ec4899', '#fbbf24', '#38bdf8', '#f97316'];
      [
        [-0.95, -0.95],
        [0.95, -0.95],
        [-0.95, 0.95],
        [0.95, 0.95],
      ].forEach(([fx, fz], idx) => {
        const stem = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.06, 0.45, 6),
          new THREE.MeshStandardMaterial({ color: '#15803d' })
        );
        stem.position.set(fx, 0.45, fz);
        const bloom = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.24, 0),
          new THREE.MeshStandardMaterial({ color: cols[idx], roughness: 0.5 })
        );
        bloom.position.set(fx, 0.72, fz);
        g.add(stem, bloom);
      });
      const bench = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 0.35, 0.6),
        new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.7 })
      );
      bench.position.set(0, 0.4, 0);
      g.add(bench);
      break;
    }

    case 'air_mancur_mini': {
      const rim = new THREE.Mesh(
        new THREE.CylinderGeometry(1.45, 1.55, 0.45, 12),
        new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.6 })
      );
      rim.position.y = 0.22;
      const water = new THREE.Mesh(
        new THREE.CylinderGeometry(1.22, 1.22, 0.48, 12),
        new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.15, metalness: 0.1 })
      );
      water.position.y = 0.24;
      const spire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.36, 1.3, 8),
        new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.5 })
      );
      spire.position.y = 0.85;
      const bowl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 0.3, 0.28, 10),
        new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.5 })
      );
      bowl.position.y = 1.45;
      const topJet = new THREE.Mesh(
        new THREE.SphereGeometry(0.25, 8, 8),
        new THREE.MeshStandardMaterial({ color: '#7dd3fc', emissive: '#0284c7', emissiveIntensity: 0.4 })
      );
      topJet.position.y = 1.85;
      g.add(rim, water, spire, bowl, topJet);
      break;
    }

    case 'gapura_islami': {
      const colMat = new THREE.MeshStandardMaterial({ color: '#0d9488', roughness: 0.5 });
      const goldMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', metalness: 0.45, roughness: 0.3 });
      const pL = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.8, 0.6), colMat);
      pL.position.set(-1.3, 1.4, 0);
      pL.castShadow = true;
      const pR = pL.clone();
      pR.position.set(1.3, 1.4, 0);
      const beam = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.55, 0.72), colMat);
      beam.position.set(0, 2.9, 0);
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.62, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2),
        goldMat
      );
      dome.position.set(0, 3.18, 0);
      g.add(pL, pR, beam, dome);
      break;
    }

    case 'bedug_nusantara': {
      const floor = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 0.25, 3.2),
        new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.8 })
      );
      floor.position.y = 0.12;
      const postMat = new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.75 });
      [
        [-1.2, -1.2],
        [1.2, -1.2],
        [-1.2, 1.2],
        [1.2, 1.2],
      ].forEach(([px, pz]) => {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.2, 0.22), postMat);
        p.position.set(px, 1.2, pz);
        p.castShadow = true;
        g.add(p);
      });
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(2.45, 1.35, 4),
        new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.7 })
      );
      roof.position.y = 2.95;
      roof.rotation.y = Math.PI / 4;
      const drum = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.55, 1.45, 12),
        new THREE.MeshStandardMaterial({ color: '#7c2d12', roughness: 0.65 })
      );
      drum.rotation.z = Math.PI / 2;
      drum.position.y = 1.05;
      const skin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.5, 0.5, 1.5, 12),
        new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.5 })
      );
      skin.rotation.z = Math.PI / 2;
      skin.position.y = 1.05;
      g.add(floor, roof, drum, skin);
      break;
    }

    case 'gazebo_ngaji': {
      const deck = new THREE.Mesh(
        new THREE.CylinderGeometry(1.75, 1.85, 0.3, 6),
        new THREE.MeshStandardMaterial({ color: '#d6d3d1', roughness: 0.7 })
      );
      deck.position.y = 0.15;
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(2.2, 1.25, 6),
        new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.55 })
      );
      roof.position.y = 2.85;
      roof.castShadow = true;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const p = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.11, 2.1, 6),
          new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.75 })
        );
        p.position.set(Math.sin(a) * 1.4, 1.3, Math.cos(a) * 1.4);
        g.add(p);
      }
      const table = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.38, 1.1),
        new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.6 })
      );
      table.position.y = 0.45;
      g.add(deck, roof, table);
      break;
    }

    case 'perpustakaan_mini': {
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(2.9, 2.2, 2.7),
        new THREE.MeshStandardMaterial({ color: '#eff6ff', roughness: 0.65 })
      );
      wall.position.y = 1.1;
      wall.castShadow = true;
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(2.35, 1.15, 4),
        new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.45 })
      );
      roof.position.y = 2.75;
      roof.rotation.y = Math.PI / 4;
      const door = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 1.35, 0.12),
        new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.7 })
      );
      door.position.set(0, 0.7, 1.36);
      const bookSign = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 0.45, 0.14),
        new THREE.MeshStandardMaterial({
          color: '#fbbf24',
          emissive: '#b45309',
          emissiveIntensity: glowIntensity,
        })
      );
      bookSign.position.set(0, 1.85, 1.37);
      g.add(wall, roof, door, bookSign);
      break;
    }

    case 'menara_masjid': {
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 1.4, 1.9),
        new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.55 })
      );
      base.position.y = 0.7;
      base.castShadow = true;
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.68, 0.82, 3.6, 8),
        new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.5 })
      );
      shaft.position.y = 3.1;
      shaft.castShadow = true;
      const balcony = new THREE.Mesh(
        new THREE.CylinderGeometry(1.05, 0.9, 0.32, 8),
        new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: 0.45 })
      );
      balcony.position.y = 4.65;
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.7, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65),
        new THREE.MeshStandardMaterial({ color: '#fbbf24', metalness: 0.65, roughness: 0.25 })
      );
      dome.position.y = 5.1;
      const spire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.09, 0.95, 6),
        new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#f59e0b', emissiveIntensity: glowIntensity })
      );
      spire.position.y = 6.0;
      g.add(base, shaft, balcony, dome, spire);
      break;
    }

    case 'monumen_bintang': {
      const ped = new THREE.Mesh(
        new THREE.CylinderGeometry(1.1, 1.35, 1.1, 8),
        new THREE.MeshStandardMaterial({ color: '#312e81', roughness: 0.45 })
      );
      ped.position.y = 0.55;
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.58, 1.6, 8),
        new THREE.MeshStandardMaterial({ color: '#6366f1', roughness: 0.35 })
      );
      col.position.y = 1.8;
      const star = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.72, 0),
        new THREE.MeshStandardMaterial({
          color: '#fbbf24',
          emissive: '#d97706',
          emissiveIntensity: 0.65,
          metalness: 0.5,
          roughness: 0.2,
        })
      );
      star.position.y = 3.25;
      star.name = 'floating_star';
      g.add(ped, col, star);
      break;
    }

    case 'kubah_emas': {
      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 0.35, 3.4),
        new THREE.MeshStandardMaterial({ color: '#e7e5e4', roughness: 0.6 })
      );
      plinth.position.y = 0.17;
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(2.9, 2.2, 2.9),
        new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 })
      );
      body.position.y = 1.4;
      body.castShadow = true;
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(3.05, 0.28, 3.05),
        new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.4 })
      );
      trim.position.y = 2.55;
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(1.22, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
        new THREE.MeshStandardMaterial({
          color: '#fbbf24',
          metalness: 0.72,
          roughness: 0.22,
          emissive: '#92400e',
          emissiveIntensity: glowIntensity * 0.6,
        })
      );
      dome.position.y = 2.65;
      const finial = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.08, 0.85, 6),
        new THREE.MeshStandardMaterial({ color: '#fef08a', metalness: 0.8, roughness: 0.2 })
      );
      finial.position.y = 4.15;
      const archDoor = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 1.35, 0.12),
        new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: 0.4 })
      );
      archDoor.position.set(0, 1.0, 1.46);
      g.add(plinth, body, trim, dome, finial, archDoor);
      break;
    }
  }

  return g;
}
