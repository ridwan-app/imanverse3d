import * as THREE from 'three';
import { AvatarConfig, PaiSubjectBuilding, WorldId } from '../types/pai';
import { WARDROBE_ITEMS, WORLDS } from '../data/wardrobeAndWorldData';

export interface AnimatedAvatarRefs {
  group: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  head: THREE.Group;
  cape?: THREE.Mesh;
}

export function disposeObject3D(root: THREE.Object3D) {
  root.traverse((child) => {
    if ((child as THREE.Mesh).isMesh || (child as THREE.Sprite).isSprite) {
      const obj = child as THREE.Mesh;
      if (obj.geometry) obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if (!m) return;
        const std = m as THREE.MeshStandardMaterial;
        if (std.map) std.map.dispose();
        if (std.emissiveMap) std.emissiveMap.dispose();
        m.dispose();
      });
    }
  });
}

export function createGroundTexture(
  baseHex: string,
  specks: string[],
  repeat: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);

  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = specks[i % specks.length];
    const x = (Math.sin(i * 12.9898) * 0.5 + 0.5) * 128;
    const y = (Math.cos(i * 78.233) * 0.5 + 0.5) * 128;
    ctx.fillRect(x, y, 2, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = Math.min(8, maxAnisotropy || 1);
  return tex;
}

export function createRoadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#44474f';
  ctx.fillRect(0, 0, 64, 128);

  for (let i = 0; i < 200; i++) {
    ctx.fillStyle = `rgba(255,255,255,${(i % 5) * 0.015})`;
    const x = (Math.sin(i * 41.3) * 0.5 + 0.5) * 64;
    const y = (Math.cos(i * 19.7) * 0.5 + 0.5) * 128;
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.fillStyle = '#efefef';
  ctx.fillRect(3, 0, 2, 128);
  ctx.fillRect(59, 0, 2, 128);

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(30, 8, 4, 44);
  ctx.fillRect(30, 72, 4, 44);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, maxAnisotropy || 1);
  return tex;
}

export function createPlazaTileTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f6eedb';
  ctx.fillRect(0, 0, 64, 64);

  ctx.strokeStyle = 'rgba(180, 155, 110, 0.36)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 64; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 64);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(64, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  tex.anisotropy = Math.min(8, maxAnisotropy || 1);
  return tex;
}

export function createSignTexture(
  title: string,
  subtitle: string,
  bgColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 140;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(4, 4, 504, 132, 22);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const cleanTitle = title.length > 26 ? title.slice(0, 25) + '…' : title;
  ctx.font = 'bold 34px "Fredoka", "Plus Jakarta Sans", sans-serif';
  ctx.fillText(cleanTitle, 256, 54);

  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(subtitle, 256, 100);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy || 1);
  return tex;
}

export function createFloatingLabelSprite(
  title: string,
  subtitle: string,
  borderColor: string,
  scaleW = 9.0,
  scaleH = 2.9
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 170;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = 'rgba(20, 24, 58, 0.88)';
  ctx.beginPath();
  ctx.roundRect(6, 6, 500, 158, 30);
  ctx.fill();

  ctx.lineWidth = 8;
  ctx.strokeStyle = borderColor;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  let fontSize = 44;
  ctx.font = `bold ${fontSize}px "Fredoka", "Plus Jakarta Sans", sans-serif`;
  while (ctx.measureText(title).width > 450 && fontSize > 24) {
    fontSize -= 2;
    ctx.font = `bold ${fontSize}px "Fredoka", "Plus Jakarta Sans", sans-serif`;
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillText(title, 256, 62);

  ctx.font = 'bold 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#fbbf24';
  ctx.fillText(subtitle, 256, 122);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })
  );
  sprite.scale.set(scaleW, scaleH, 1);
  return sprite;
}

export function createPlayerNametagSprite(name: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 84;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = 'rgba(20, 24, 58, 0.85)';
  ctx.beginPath();
  ctx.roundRect(12, 12, 296, 60, 28);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px "Fredoka", "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name.slice(0, 14), 160, 42);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })
  );
  sp.scale.set(2.3, 0.62, 1);
  return sp;
}

export function createLabelBadgeTexture(
  text: string,
  bgHex: string,
  textHex = '#ffffff'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 96);

  ctx.fillStyle = bgHex;
  ctx.beginPath();
  ctx.roundRect(10, 10, 236, 76, 20);
  ctx.fill();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = textHex;
  ctx.font = 'bold 28px "Fredoka", "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 48);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildAvatarGroup(config: AvatarConfig, withNametag = false): AnimatedAvatarRefs {
  const group = new THREE.Group();

  const outfitMeta =
    WARDROBE_ITEMS.find((i) => i.id === config.outfit) || WARDROBE_ITEMS[0];
  const headMeta =
    WARDROBE_ITEMS.find((i) => i.id === config.headwear) || WARDROBE_ITEMS[6];

  const skinMat = new THREE.MeshLambertMaterial({ color: config.skin || '#e5b283' });
  const topMat = new THREE.MeshLambertMaterial({ color: outfitMeta.primaryColor });
  const bottomMat = new THREE.MeshLambertMaterial({ color: outfitMeta.secondaryColor });
  const shoeMat = new THREE.MeshLambertMaterial({ color: '#1e293b' });
  const hairMat = new THREE.MeshLambertMaterial({ color: config.hairColor || '#1f2937' });

  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.55, 24),
    new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
    })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.02;
  group.add(shadowDisc);

  const makeLeg = (xOffset: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOffset, 0.65, 0);

    const legMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.52, 0.26),
      config.outfit === 'gamis_sd' || config.outfit === 'jubah_cendekia'
        ? topMat
        : bottomMat
    );
    legMesh.position.y = -0.26;
    legMesh.castShadow = true;
    legPivot.add(legMesh);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.34), shoeMat);
    shoe.position.set(0, -0.58, 0.04);
    shoe.castShadow = true;
    legPivot.add(shoe);

    return legPivot;
  };

  const leftLeg = makeLeg(-0.16);
  const rightLeg = makeLeg(0.16);
  group.add(leftLeg, rightLeg);

  const torsoHeight =
    config.outfit === 'gamis_sd' || config.outfit === 'jubah_cendekia' ? 0.88 : 0.72;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, torsoHeight, 0.36), topMat);
  torso.position.y = config.outfit === 'gamis_sd' ? 0.92 : 1.01;
  torso.castShadow = true;
  group.add(torso);

  const sash = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.12, 0.38), bottomMat);
  sash.position.y = 0.72;
  group.add(sash);

  const makeArm = (xOffset: number) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(xOffset, 1.3, 0);

    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.44, 0.22), topMat);
    sleeve.position.y = -0.22;
    sleeve.castShadow = true;
    armPivot.add(sleeve);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), skinMat);
    hand.position.y = -0.48;
    armPivot.add(hand);

    return armPivot;
  };

  const leftArm = makeArm(-0.44);
  const rightArm = makeArm(0.44);
  group.add(leftArm, rightArm);

  const head = new THREE.Group();
  head.position.set(0, 1.42, 0);

  const cranium = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.54), skinMat);
  cranium.position.y = 0.28;
  cranium.castShadow = true;
  head.add(cranium);

  const eyeMat = new THREE.MeshLambertMaterial({ color: '#0f172a' });
  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), eyeMat);
  leftEye.position.set(-0.12, 0.32, 0.265);
  const rightEye = leftEye.clone();
  rightEye.position.x = 0.12;
  head.add(leftEye, rightEye);

  const smile = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.035, 0.03),
    new THREE.MeshLambertMaterial({ color: '#991b1b' })
  );
  smile.position.set(0, 0.17, 0.27);
  head.add(smile);

  if (config.headwear === 'hijab_putih' || config.headwear === 'hijab_emerald') {
    const hijabMat = new THREE.MeshLambertMaterial({ color: headMeta.primaryColor });
    const hijabHood = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.62, 0.58), hijabMat);
    hijabHood.position.set(0, 0.3, -0.05);
    hijabHood.castShadow = true;
    head.add(hijabHood);

    const hijabDrape = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.42, 0.38, 12),
      hijabMat
    );
    hijabDrape.position.set(0, -0.02, -0.03);
    head.add(hijabDrape);
  } else {
    const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.59, 0.18, 0.57), hairMat);
    hairTop.position.set(0, 0.52, -0.02);
    head.add(hairTop);

    const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.34, 0.16), hairMat);
    hairBack.position.set(0, 0.34, -0.24);
    head.add(hairBack);

    if (
      config.headwear === 'peci_hitam' ||
      config.headwear === 'peci_putih' ||
      config.headwear === 'sorban_kecil'
    ) {
      const peciMat = new THREE.MeshLambertMaterial({ color: headMeta.primaryColor });
      const peci = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.32, 0.24, 16), peciMat);
      peci.position.set(0, 0.64, -0.01);
      peci.castShadow = true;
      head.add(peci);

      if (config.headwear === 'sorban_kecil') {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.33, 0.06, 8, 18),
          new THREE.MeshLambertMaterial({ color: headMeta.secondaryColor })
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.set(0, 0.58, -0.01);
        head.add(ring);
      }
    }
  }

  if (config.accessory === 'kacamata_pintar') {
    const frameMat = new THREE.MeshLambertMaterial({ color: '#1e293b' });
    const lensL = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.018, 6, 14), frameMat);
    lensL.position.set(-0.12, 0.32, 0.285);
    const lensR = lensL.clone();
    lensR.position.x = 0.12;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.02), frameMat);
    bridge.position.set(0, 0.32, 0.285);
    head.add(lensL, lensR, bridge);
  }

  group.add(head);

  if (config.accessory === 'tas_ilmu') {
    const bag = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.54, 0.22),
      new THREE.MeshLambertMaterial({ color: '#2563eb' })
    );
    bag.position.set(0, 1.02, -0.29);
    bag.castShadow = true;
    const pocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.24, 0.08),
      new THREE.MeshLambertMaterial({ color: '#fbbf24' })
    );
    pocket.position.set(0, 0.92, -0.41);
    group.add(bag, pocket);
  }

  let cape: THREE.Mesh | undefined;
  if (config.accessory === 'jubah_bintang') {
    cape = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, 0.85, 0.05),
      new THREE.MeshLambertMaterial({ color: '#059669' })
    );
    cape.position.set(0, 0.92, -0.23);
    cape.rotation.x = 0.12;
    cape.castShadow = true;
    group.add(cape);
  }

  if (withNametag) {
    const tag = createPlayerNametagSprite(config.name || 'Ahmad');
    tag.position.set(0, 2.55, 0);
    group.add(tag);
  }

  return { group, leftLeg, rightLeg, leftArm, rightArm, head, cape };
}

export function buildFountain(): { group: THREE.Group; drops: { mesh: THREE.Mesh; angle: number; t: number }[] } {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshLambertMaterial({ color: '#c4bdb0' });
  const waterMat = new THREE.MeshLambertMaterial({
    color: '#4fc3f7',
    transparent: true,
    opacity: 0.88,
  });

  const basin = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.5, 0.9, 28), stoneMat);
  basin.position.y = 0.45;
  basin.castShadow = true;
  basin.receiveShadow = true;

  const water = new THREE.Mesh(new THREE.CylinderGeometry(2.95, 2.95, 0.12, 28), waterMat);
  water.position.y = 0.86;

  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.62, 2.4, 12), stoneMat);
  pillar.position.y = 1.6;
  pillar.castShadow = true;

  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 0.8, 0.35, 18), stoneMat);
  bowl.position.y = 2.85;
  bowl.castShadow = true;

  g.add(basin, water, pillar, bowl);

  const dropMat = new THREE.MeshBasicMaterial({ color: '#bae6fd' });
  const dropGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
  const drops: { mesh: THREE.Mesh; angle: number; t: number }[] = [];
  for (let i = 0; i < 10; i++) {
    const m = new THREE.Mesh(dropGeo, dropMat);
    g.add(m);
    drops.push({ mesh: m, angle: (i / 10) * Math.PI * 2, t: (i % 5) * 0.2 });
  }

  return { group: g, drops };
}

export function buildBench(): THREE.Group {
  const g = new THREE.Group();
  const wood = new THREE.MeshLambertMaterial({ color: '#9c6334' });
  const iron = new THREE.MeshLambertMaterial({ color: '#37474f' });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 0.7), wood);
  seat.position.y = 0.75;
  seat.castShadow = true;
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.6, 0.12), wood);
  back.position.set(0, 1.15, 0.32);
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.7, 0.6), iron);
  legL.position.set(-1.0, 0.38, 0);
  const legR = legL.clone();
  legR.position.x = 1.0;
  g.add(seat, back, legL, legR);
  return g;
}

export function buildSnowMountain(width: number, height: number, colorHex: string): THREE.Group {
  const g = new THREE.Group();
  const bodyGeo = new THREE.ConeGeometry(width, height, 7);
  const body = new THREE.Mesh(
    bodyGeo,
    new THREE.MeshLambertMaterial({ color: colorHex })
  );
  body.position.y = height / 2;

  const capGeo = new THREE.ConeGeometry(width * 0.26, height * 0.24, 7);
  const cap = new THREE.Mesh(
    capGeo,
    new THREE.MeshLambertMaterial({ color: '#f8fafc' })
  );
  cap.position.y = height - height * 0.12;

  g.add(body, cap);
  return g;
}

export function buildNeighborhoodHouse(seedIdx: number): THREE.Group {
  const g = new THREE.Group();
  const walls = ['#ffe0b2', '#c8e6c9', '#bbdefb', '#f8bbd0', '#fff9c4', '#e1bee7'];
  const roofs = ['#c62828', '#2e7d32', '#1d4ed8', '#ef6c00', '#ad1457'];
  const wallColor = walls[seedIdx % walls.length];
  const roofColor = roofs[seedIdx % roofs.length];
  const twoFloor = seedIdx % 2 === 0;
  const W = 8.4;
  const D = 7.4;
  const H = twoFloor ? 6.2 : 4.2;

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(W, H, D),
    new THREE.MeshLambertMaterial({ color: wallColor })
  );
  body.position.y = H / 2;
  body.castShadow = true;
  body.receiveShadow = true;

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(W + 0.3, 0.35, D + 0.3),
    new THREE.MeshLambertMaterial({ color: '#a1887f' })
  );
  base.position.y = 0.17;

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(Math.max(W, D) * 0.78, 3.0, 4),
    new THREE.MeshLambertMaterial({ color: roofColor })
  );
  roof.rotation.y = Math.PI / 4;
  roof.position.y = H + 1.5;
  roof.castShadow = true;

  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 2.5, 0.16),
    new THREE.MeshLambertMaterial({ color: '#6d4c41' })
  );
  door.position.set(0, 1.25, D / 2 + 0.05);

  const winMat = new THREE.MeshLambertMaterial({ color: '#9fd3f2' });
  [-2.6, 2.6].forEach((wx) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.2, 0.14), winMat);
    win.position.set(wx, 2.1, D / 2 + 0.05);
    g.add(win);
  });

  g.add(base, body, roof, door);
  return g;
}

export function buildMosqueLandmark(): THREE.Group {
  const g = new THREE.Group();
  const marbleMat = new THREE.MeshLambertMaterial({ color: '#f8fafc' });
  const trimMat = new THREE.MeshLambertMaterial({ color: '#10b981' });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.25, metalness: 0.7 });

  const base1 = new THREE.Mesh(new THREE.BoxGeometry(18, 0.5, 16), marbleMat);
  base1.position.y = 0.25;
  base1.receiveShadow = true;
  const hall = new THREE.Mesh(new THREE.BoxGeometry(12, 5.8, 10), marbleMat);
  hall.position.y = 3.4;
  hall.castShadow = true;
  hall.receiveShadow = true;
  const frieze = new THREE.Mesh(new THREE.BoxGeometry(12.3, 0.7, 10.3), trimMat);
  frieze.position.y = 6.2;
  const domeDrum = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.8, 1.3, 24), marbleMat);
  domeDrum.position.y = 7.1;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(3.6, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
    goldMat
  );
  dome.position.y = 7.7;
  dome.castShadow = true;
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.2, 1.6, 10), goldMat);
  spire.position.y = 11.7;
  g.add(base1, hall, frieze, domeDrum, dome, spire);

  [-7.2, 7.2].forEach((mx) => {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.0, 11.5, 14), marbleMat);
    tower.position.set(mx, 6.0, -4.0);
    tower.castShadow = true;
    const balcony = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.95, 0.5, 14), trimMat);
    balcony.position.set(mx, 9.7, -4.0);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.2, 14), goldMat);
    cap.position.set(mx, 12.8, -4.0);
    g.add(tower, balcony, cap);
  });

  const door = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 3.6, 0.4),
    new THREE.MeshLambertMaterial({ color: '#065f46' })
  );
  door.position.set(0, 2.3, 4.95);
  g.add(door);

  return g;
}

export function buildFlagPole(): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.6, 1.4),
    new THREE.MeshLambertMaterial({ color: '#9e9e9e' })
  );
  base.position.y = 0.3;
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.12, 10, 8),
    new THREE.MeshLambertMaterial({ color: '#f1f5f9' })
  );
  pole.position.y = 5.0;
  pole.castShadow = true;

  const flagGroup = new THREE.Group();
  flagGroup.position.set(0, 9.0, 0);
  flagGroup.name = 'waving_flag';
  const red = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.75, 0.06),
    new THREE.MeshLambertMaterial({ color: '#ef4444' })
  );
  red.position.set(1.3, 0.37, 0);
  const white = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.75, 0.06),
    new THREE.MeshLambertMaterial({ color: '#ffffff' })
  );
  white.position.set(1.3, -0.38, 0);
  flagGroup.add(red, white);

  g.add(base, pole, flagGroup);
  return g;
}

export function buildGapura(title: string, colorHex: string, maxAniso: number): THREE.Group {
  const g = new THREE.Group();
  const pillarMat = new THREE.MeshLambertMaterial({ color: '#c62828' });
  const beamMat = new THREE.MeshLambertMaterial({ color: colorHex });
  const capMat = new THREE.MeshLambertMaterial({ color: '#7f1d1d' });

  const pL = new THREE.Mesh(new THREE.BoxGeometry(1.3, 6.2, 1.3), pillarMat);
  pL.position.set(-5.0, 3.1, 0);
  pL.castShadow = true;
  const pR = pL.clone();
  pR.position.x = 5.0;
  const beam = new THREE.Mesh(new THREE.BoxGeometry(12, 1.5, 1.5), beamMat);
  beam.position.set(0, 6.7, 0);
  beam.castShadow = true;
  const cap = new THREE.Mesh(new THREE.BoxGeometry(13, 0.4, 2.0), capMat);
  cap.position.set(0, 7.6, 0);

  const signTex = createLabelBadgeTexture(title, '#14183a', '#fff8e1');
  const signF = new THREE.Mesh(
    new THREE.PlaneGeometry(9.6, 1.35),
    new THREE.MeshBasicMaterial({ map: signTex, transparent: true })
  );
  signF.position.set(0, 6.7, 0.78);
  const signB = signF.clone();
  signB.rotation.y = Math.PI;
  signB.position.z = -0.78;
  g.add(pL, pR, beam, cap, signF, signB);
  void maxAniso;
  return g;
}

export function buildFootballField(): THREE.Group {
  const g = new THREE.Group();
  const turf = new THREE.Mesh(
    new THREE.BoxGeometry(34, 0.08, 22),
    new THREE.MeshLambertMaterial({ color: '#56b046' })
  );
  turf.position.y = 0.04;
  turf.receiveShadow = true;
  g.add(turf);

  for (let st = 0; st < 8; st++) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(34 / 8, 0.09, 22),
      new THREE.MeshLambertMaterial({ color: st % 2 ? '#5fbb4f' : '#56b046' })
    );
    stripe.position.set(-17 + 34 / 16 + st * (34 / 8), 0.045, 0);
    stripe.receiveShadow = true;
    g.add(stripe);
  }

  const lineMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const midLine = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 19), lineMat);
  midLine.rotation.x = -Math.PI / 2;
  midLine.position.y = 0.1;
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.6, 2.9, 28), lineMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.1;
  g.add(midLine, ring);

  const postMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  [-15, 15].forEach((gx) => {
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.4, 0.18), postMat);
    p1.position.set(gx, 1.2, -3);
    const p2 = p1.clone();
    p2.position.z = 3;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 6.2), postMat);
    bar.position.set(gx, 2.4, 0);
    g.add(p1, p2, bar);
  });

  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.48, 12, 10),
    new THREE.MeshLambertMaterial({ color: '#ffffff' })
  );
  ball.position.set(2, 0.5, 1);
  ball.castShadow = true;
  g.add(ball);
  return g;
}

export function buildToyCar(colorHex: string): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshLambertMaterial({ color: colorHex });
  const cabinMat = new THREE.MeshLambertMaterial({ color: '#bae6fd' });
  const wheelMat = new THREE.MeshLambertMaterial({ color: '#1e293b' });
  const headLightMat = new THREE.MeshBasicMaterial({ color: '#fef08a' });
  const tailLightMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.65, 3.6), bodyMat);
  chassis.position.y = 0.55;
  chassis.castShadow = true;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.55, 1.8), cabinMat);
  cabin.position.set(0, 1.12, -0.15);
  g.add(chassis, cabin);

  [-0.58, 0.58].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.08), headLightMat);
    hl.position.set(lx, 0.56, 1.81);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.08), tailLightMat);
    tl.position.set(lx, 0.56, -1.81);
    g.add(hl, tl);
  });

  [
    [-0.95, 1.05],
    [0.95, 1.05],
    [-0.95, -1.05],
    [0.95, -1.05],
  ].forEach(([wx, wz]) => {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 12), wheelMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(wx, 0.38, wz);
    wheel.name = 'car_wheel';
    g.add(wheel);
  });

  return g;
}

export function buildCloud(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  const puffGeo = new THREE.IcosahedronGeometry(1, 0);
  const p1 = new THREE.Mesh(puffGeo, mat);
  p1.scale.set(3.6, 2.1, 2.8);
  const p2 = new THREE.Mesh(puffGeo, mat);
  p2.scale.set(2.8, 1.8, 2.4);
  p2.position.set(2.8, -0.3, 0.2);
  const p3 = new THREE.Mesh(puffGeo, mat);
  p3.scale.set(2.6, 1.7, 2.2);
  p3.position.set(-2.6, -0.4, -0.2);
  g.add(p1, p2, p3);
  return g;
}

export function buildCoralReef(colorHex: string): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: colorHex });
  for (let i = 0; i < 4; i++) {
    const branch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.42, 1.8 + (i % 2) * 0.8, 7),
      mat
    );
    branch.position.set((i - 1.5) * 0.48, 0.9, (i % 2) * 0.35);
    branch.rotation.z = (i - 1.5) * 0.18;
    g.add(branch);
  }
  return g;
}

export function buildFish(colorHex: string): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: colorHex });
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#0f172a' });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), mat);
  body.scale.set(0.7, 0.8, 1.4);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, -0.5);
  tailPivot.name = 'fish_tail';
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.52, 4), mat);
  tail.rotation.x = Math.PI / 2;
  tail.position.z = -0.22;
  tailPivot.add(tail);

  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), eyeMat);
  eyeL.position.set(-0.22, 0.1, 0.38);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.22;

  g.add(body, tailPivot, eyeL, eyeR);
  return g;
}

export function buildMapelBuilding(
  subject: PaiSubjectBuilding,
  bestScore: number | undefined,
  maxAnisotropy: number,
  variantIndex = 0
): THREE.Group {
  const g = new THREE.Group();
  const col = subject.warna || '#22c55e';

  const worldStyleMap: Record<WorldId, { offset: number; wall: string; stone: string; roof: string; trim: string }> = {
    madinah: { offset: 0, wall: '#f6efe0', stone: '#c8bc9e', roof: '#1e7e5c', trim: '#e2d4b7' },
    hijrah: { offset: 1, wall: '#f4e4c9', stone: '#b88b5a', roof: '#b45309', trim: '#d6a874' },
    nusantara: { offset: 2, wall: '#f3ebd9', stone: '#8c6244', roof: '#7c2d12', trim: '#15803d' },
    samudra: { offset: 3, wall: '#e8f7fb', stone: '#76b5c5', roof: '#0e7490', trim: '#38bdf8' },
    falak: { offset: 4, wall: '#e6e8f6', stone: '#6366f1', roof: '#312e81', trim: '#818cf8' },
  };
  const wp = worldStyleMap[subject.dunia] || worldStyleMap.madinah;
  const style = (wp.offset + variantIndex) % 5;

  const wallMat = new THREE.MeshStandardMaterial({ color: wp.wall, roughness: 0.82, metalness: 0.04 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: wp.stone, roughness: 0.86, metalness: 0.06 });
  const accentMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.56, metalness: 0.12 });
  const roofMat = new THREE.MeshStandardMaterial({ color: wp.roof, roughness: 0.68, metalness: 0.14 });
  const trimMat = new THREE.MeshStandardMaterial({ color: wp.trim, roughness: 0.62, metalness: 0.1 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#6b3f24', roughness: 0.78, metalness: 0.05 });
  const winMat = new THREE.MeshStandardMaterial({
    color: '#bae6fd',
    emissive: new THREE.Color(col).lerp(new THREE.Color('#38bdf8'), 0.6),
    emissiveIntensity: 0.25,
    roughness: 0.2,
    metalness: 0.18,
  });
  const frameMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5, metalness: 0.08 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.22, metalness: 0.82 });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(col).lerp(new THREE.Color('#e0f2fe'), 0.55),
    emissive: new THREE.Color(col),
    emissiveIntensity: 0.22,
    roughness: 0.16,
    metalness: 0.15,
    transparent: true,
    opacity: 0.88,
  });

  const W = 10.6;
  const D = 9.6;
  let wallH = 8.0;
  let floatY = 15.0;
  let starY = 17.4;

  // Shared Stepped Base Plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(W + 0.5, 0.42, D + 0.5), stoneMat);
  plinth.position.y = 0.21;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  g.add(plinth);

  if (style === 0) {
    // STYLE 0: KUBAH KLASIK (Stepped Drum + Ribbed Dome + Arched Side Bays)
    wallH = 7.8;
    const body = new THREE.Mesh(new THREE.BoxGeometry(W - 0.8, wallH, D - 0.4), wallMat);
    body.position.y = wallH / 2 + 0.35;
    body.castShadow = true;
    body.receiveShadow = true;

    const bayL = new THREE.Mesh(new THREE.BoxGeometry(1.4, wallH - 0.6, D - 1.4), trimMat);
    bayL.position.set(-W / 2 + 0.35, (wallH - 0.6) / 2 + 0.35, 0);
    bayL.castShadow = true;
    const bayR = bayL.clone();
    bayR.position.x = W / 2 - 0.35;

    const cornice = new THREE.Mesh(new THREE.BoxGeometry(W + 0.35, 0.65, D + 0.25), accentMat);
    cornice.position.y = wallH + 0.5;
    cornice.castShadow = true;

    const drum = new THREE.Mesh(new THREE.CylinderGeometry(3.45, 3.65, 1.3, 8), trimMat);
    drum.position.y = wallH + 1.35;
    drum.rotation.y = Math.PI / 8;
    drum.castShadow = true;

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(3.2, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
      accentMat
    );
    dome.position.y = wallH + 1.95;
    dome.castShadow = true;

    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.3, 8), goldMat);
    spire.position.y = wallH + 5.3;
    const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.07, 8, 18, Math.PI * 1.4), goldMat);
    crescent.position.y = wallH + 6.05;
    crescent.rotation.z = Math.PI * 0.3;

    g.add(body, bayL, bayR, cornice, drum, dome, spire, crescent);

    // Side & Front Arched Windows
    [-D / 2 + 0.12, D / 2 - 0.12].forEach((fz, fi) => {
      [-3.2, 3.2].forEach((wx) => {
        [2.3, 5.1].forEach((wy) => {
          const wPane = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.35, 0.14), winMat);
          wPane.position.set(wx, wy, fz + (fi === 1 ? 0.08 : -0.08));
          const wArch = new THREE.Mesh(
            new THREE.CylinderGeometry(0.575, 0.575, 0.14, 12, 1, false, 0, Math.PI),
            winMat
          );
          wArch.rotation.z = Math.PI / 2;
          wArch.rotation.y = Math.PI / 2;
          wArch.position.set(wx, wy + 0.68, fz + (fi === 1 ? 0.08 : -0.08));
          g.add(wPane, wArch);
        });
      });
    });
    [-W / 2 - 0.25, W / 2 + 0.25].forEach((fx) => {
      [-2.2, 0, 2.2].forEach((wz) => {
        const sw = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.4, 1.1), winMat);
        sw.position.set(fx, 4.4, wz);
        g.add(sw);
      });
    });

    floatY = 15.2;
    starY = 17.6;
  } else if (style === 1) {
    // STYLE 1: PENDOPO JOGLO NUSANTARA (Wooden Pillars + Tiered Pyramidal Roof + Mustaka)
    wallH = 7.4;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(W + 0.1, 0.35, D + 0.1), woodMat);
    deck.position.y = 0.55;
    deck.receiveShadow = true;

    const body = new THREE.Mesh(new THREE.BoxGeometry(W - 1.5, wallH - 0.5, D - 1.5), wallMat);
    body.position.y = (wallH - 0.5) / 2 + 0.65;
    body.castShadow = true;
    body.receiveShadow = true;

    const woodTrim = new THREE.Mesh(new THREE.BoxGeometry(W - 1.35, 0.45, D - 1.35), woodMat);
    woodTrim.position.y = wallH * 0.55;

    g.add(deck, body, woodTrim);

    // 4 Corner Teak Pillars around veranda
    [-W / 2 + 0.35, W / 2 - 0.35].forEach((px) => {
      [-D / 2 + 0.35, D / 2 - 0.35].forEach((pz) => {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, wallH - 0.2, 8), woodMat);
        pillar.position.set(px, wallH / 2 + 0.45, pz);
        pillar.castShadow = true;
        const pBase = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.45, 0.75), stoneMat);
        pBase.position.set(px, 0.85, pz);
        g.add(pillar, pBase);
      });
    });

    // Tier 1 Flared Joglo Eaves (4-sided frustum rotated 45deg)
    const lowerRoof = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 7.6, 2.0, 4), roofMat);
    lowerRoof.rotation.y = Math.PI / 4;
    lowerRoof.position.y = wallH + 1.05;
    lowerRoof.castShadow = true;

    const neckBand = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.65, 5.1), accentMat);
    neckBand.position.y = wallH + 2.2;

    // Tier 2 Steep Joglo Pyramid + Golden Mustaka
    const upperRoof = new THREE.Mesh(new THREE.ConeGeometry(3.75, 3.2, 4), accentMat);
    upperRoof.rotation.y = Math.PI / 4;
    upperRoof.position.y = wallH + 4.05;
    upperRoof.castShadow = true;

    const mustaka = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), goldMat);
    mustaka.position.y = wallH + 5.95;

    g.add(lowerRoof, neckBand, upperRoof, mustaka);

    // Traditional Lattice Windows
    [-D / 2 + 0.74, D / 2 - 0.74].forEach((fz) => {
      [-2.8, 2.8].forEach((wx) => {
        const win = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.5, 0.14), winMat);
        win.position.set(wx, 3.5, fz);
        const frame = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.7, 0.08), woodMat);
        frame.position.set(wx, 3.5, fz + (fz > 0 ? -0.02 : 0.02));
        g.add(frame, win);
      });
    });
    [-W / 2 + 0.72, W / 2 - 0.72].forEach((fx) => {
      [-1.8, 1.8].forEach((wz) => {
        const sw = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.5, 1.15), winMat);
        sw.position.set(fx, 3.5, wz);
        g.add(sw);
      });
    });

    floatY = 15.4;
    starY = 17.8;
  } else if (style === 2) {
    // STYLE 2: OBSERVATORIUM FALAK (Octagonal Tower + Crystal Dome + Telescope + Orbiting Meridian Ring)
    wallH = 8.4;
    const octagonBody = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.7, wallH, 8), wallMat);
    octagonBody.rotation.y = Math.PI / 8;
    octagonBody.position.y = wallH / 2 + 0.35;
    octagonBody.castShadow = true;
    octagonBody.receiveShadow = true;

    const sideWings = new THREE.Mesh(new THREE.BoxGeometry(W - 0.2, 5.4, 4.8), trimMat);
    sideWings.position.y = 3.05;
    sideWings.castShadow = true;
    sideWings.receiveShadow = true;

    const midRing = new THREE.Mesh(new THREE.CylinderGeometry(4.65, 4.65, 0.55, 8), accentMat);
    midRing.rotation.y = Math.PI / 8;
    midRing.position.y = 5.4;

    const upperGallery = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 4.5, 0.7, 16), roofMat);
    upperGallery.position.y = wallH + 0.65;
    upperGallery.castShadow = true;

    const crystalDome = new THREE.Mesh(
      new THREE.SphereGeometry(3.4, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
      crystalMat
    );
    crystalDome.position.y = wallH + 0.95;
    crystalDome.castShadow = true;

    // Brass Telescope extending upward from observatory dome
    const scopeGroup = new THREE.Group();
    scopeGroup.position.set(1.3, wallH + 2.8, 1.0);
    scopeGroup.rotation.set(-0.45, 0.55, -0.5);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.36, 2.8, 12), goldMat);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.25, 12), winMat);
    lens.position.y = 1.45;
    scopeGroup.add(tube, lens);

    // Animated Golden Meridian Ring
    const astroRing = new THREE.Mesh(new THREE.TorusGeometry(4.05, 0.13, 10, 42), goldMat);
    astroRing.position.y = wallH + 2.3;
    astroRing.rotation.x = Math.PI * 0.36;
    astroRing.name = 'building_astro_ring';

    const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), goldMat);
    finial.position.y = wallH + 4.75;

    g.add(octagonBody, sideWings, midRing, upperGallery, crystalDome, scopeGroup, astroRing, finial);

    // Glowing Circular Windows on Wings
    [-W / 2 + 0.06, W / 2 - 0.06].forEach((fx) => {
      const porthole = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.2, 16), winMat);
      porthole.rotation.z = Math.PI / 2;
      porthole.position.set(fx, 3.6, 0);
      g.add(porthole);
    });
    [-3.1, 3.1].forEach((wx) => {
      const fWin = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.45, 0.16), winMat);
      fWin.position.set(wx, 6.6, D / 2 - 0.65);
      g.add(fWin);
    });

    floatY = 15.8;
    starY = 18.2;
  } else if (style === 3) {
    // STYLE 3: PAVILIUN SAMUDRA KRISTAL (Curved Barrel Vault Skylight + Flared Buttresses + Brass Portholes)
    wallH = 7.0;
    const body = new THREE.Mesh(new THREE.BoxGeometry(W - 1.0, wallH, D - 0.6), wallMat);
    body.position.y = wallH / 2 + 0.35;
    body.castShadow = true;
    body.receiveShadow = true;

    const eaveBand = new THREE.Mesh(new THREE.BoxGeometry(W + 0.3, 0.55, D + 0.2), accentMat);
    eaveBand.position.y = wallH + 0.45;
    eaveBand.castShadow = true;

    // Curved Barrel Vault Skylight Roof spanning X width
    const vault = new THREE.Mesh(
      new THREE.CylinderGeometry(3.85, 3.85, W - 0.8, 20, 1, false, 0, Math.PI),
      crystalMat
    );
    vault.rotation.z = Math.PI / 2;
    vault.position.y = wallH + 0.65;
    vault.castShadow = true;

    // Rib arches over the barrel vault
    [-3.8, 0, 3.8].forEach((rx) => {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(3.92, 0.16, 8, 20, Math.PI), roofMat);
      rib.rotation.y = Math.PI / 2;
      rib.position.set(rx, wallH + 0.65, 0);
      g.add(rib);
    });

    // Side Sloped Marine Buttress Fins
    [-W / 2 + 0.15, W / 2 - 0.15].forEach((fx) => {
      [-2.4, 2.4].forEach((fz) => {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.65, wallH + 0.2, 0.9), trimMat);
        fin.position.set(fx, wallH / 2 + 0.35, fz);
        fin.castShadow = true;
        g.add(fin);
      });
    });

    // Brass-rimmed Marine Porthole Windows on front & back
    [-D / 2 + 0.24, D / 2 - 0.24].forEach((fz, fi) => {
      const signZ = fi === 1 ? 1 : -1;
      [-3.3, 3.3].forEach((wx) => {
        [2.6, 5.2].forEach((wy) => {
          const glass = new THREE.Mesh(new THREE.CircleGeometry(0.62, 18), winMat);
          glass.position.set(wx, wy, fz + signZ * 0.08);
          if (fi === 0) glass.rotation.y = Math.PI;
          const rim = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.1, 8, 20), goldMat);
          rim.position.set(wx, wy, fz + signZ * 0.11);
          g.add(glass, rim);
        });
      });
    });

    g.add(body, eaveBand, vault);
    floatY = 14.4;
    starY = 16.8;
  } else {
    // STYLE 4: GERBANG KEMBAR ISTANA (Twin Corner Minaret Turrets + Battlements + Grand Striped Facade)
    wallH = 7.9;
    const body = new THREE.Mesh(new THREE.BoxGeometry(W - 0.6, wallH, D - 0.5), wallMat);
    body.position.y = wallH / 2 + 0.35;
    body.castShadow = true;
    body.receiveShadow = true;

    const stripeMid = new THREE.Mesh(new THREE.BoxGeometry(W - 0.44, 0.5, D - 0.34), trimMat);
    stripeMid.position.y = 4.55;

    const parapetBase = new THREE.Mesh(new THREE.BoxGeometry(W - 0.2, 0.55, D - 0.1), accentMat);
    parapetBase.position.y = wallH + 0.48;
    parapetBase.castShadow = true;

    g.add(body, stripeMid, parapetBase);

    // Roofline Merlon Battlements
    [-2.4, -0.8, 0.8, 2.4].forEach((mx) => {
      [-D / 2 + 0.15, D / 2 - 0.15].forEach((mz) => {
        const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.72, 0.42), roofMat);
        merlon.position.set(mx, wallH + 1.05, mz);
        g.add(merlon);
      });
    });

    // Twin Front Corner Turrets / Minarets
    [-W / 2 + 0.8, W / 2 - 0.8].forEach((tx) => {
      const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.94, wallH + 2.8, 8), trimMat);
      turret.position.set(tx, (wallH + 2.8) / 2 + 0.35, D / 2 - 0.65);
      turret.castShadow = true;

      const turretCollar = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 0.92, 0.45, 8), accentMat);
      turretCollar.position.set(tx, wallH + 2.95, D / 2 - 0.65);

      const turretDome = new THREE.Mesh(new THREE.SphereGeometry(0.82, 14, 10), goldMat);
      turretDome.position.set(tx, wallH + 3.45, D / 2 - 0.65);

      const turretSpire = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.9, 6), goldMat);
      turretSpire.position.set(tx, wallH + 4.45, D / 2 - 0.65);

      g.add(turret, turretCollar, turretDome, turretSpire);
    });

    // Side & Back Windows
    [-W / 2 + 0.24, W / 2 - 0.24].forEach((fx) => {
      [-2.2, 0, 2.2].forEach((wz) => {
        const sw = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.5, 1.15), winMat);
        sw.position.set(fx, 3.3, wz);
        g.add(sw);
      });
    });
    [-2.5, 2.5].forEach((wx) => {
      const bw = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.6, 0.14), winMat);
      bw.position.set(wx, 5.4, -D / 2 + 0.2);
      g.add(bw);
    });

    floatY = 15.8;
    starY = 18.2;
  }

  // Shared Welcoming Portal Doorway & Canopy on +Z Front Face
  const doorZ = style === 1 ? D / 2 - 0.68 : D / 2 - 0.12;
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(3.6, 4.4, 0.42), accentMat);
  doorFrame.position.set(0, 2.3, doorZ);

  const doorGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 3.7),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(col).lerp(new THREE.Color('#ffffff'), 0.35),
      transparent: true,
      opacity: 0.88,
    })
  );
  doorGlow.position.set(0, 2.05, doorZ + 0.24);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.32, 1.9), accentMat);
  canopy.position.set(0, 4.65, doorZ + 0.85);
  canopy.castShadow = true;

  const colL = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 4.2, 8), frameMat);
  colL.position.set(-2.1, 2.35, doorZ + 1.6);
  const colR = colL.clone();
  colR.position.x = 2.1;

  const step = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.28, 1.35), stoneMat);
  step.position.set(0, 0.16, doorZ + 0.72);
  step.receiveShadow = true;
  g.add(doorFrame, doorGlow, canopy, colL, colR, step);

  // Wall Sign Banner positioned clearly above canopy & between turrets
  const isDone = (bestScore ?? 0) >= 60;
  const subLabel = isDone
    ? `⭐ Tuntas (${bestScore})`
    : `${subject.soal.length} Soal · ${subject.materi.length} Materi`;
  const wallTex = createSignTexture(
    `GEDUNG ${subject.nama.toUpperCase()}`,
    subLabel,
    col,
    maxAnisotropy
  );
  const wallSign = new THREE.Mesh(
    new THREE.PlaneGeometry(6.4, 1.25),
    new THREE.MeshBasicMaterial({ map: wallTex })
  );
  wallSign.position.set(0, 6.25, doorZ + 0.18);
  g.add(wallSign);

  // High Floating Label Sprite clearing roof spires
  const floatSprite = createFloatingLabelSprite(
    `${subject.ikon} ${subject.nama}`,
    subLabel,
    col,
    9.2,
    2.9
  );
  floatSprite.position.set(0, floatY, 0);
  g.add(floatSprite);

  g.userData.starY = starY;

  if (isDone) {
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), goldMat);
    star.position.set(0, starY, 0);
    star.name = 'floating_star';
    star.userData.baseY = starY;
    g.add(star);
  }

  return g;
}

export function buildPalmTree(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshLambertMaterial({ color: '#8d6e4a' });
  const leafMat = new THREE.MeshLambertMaterial({ color: '#3f9b3a' });

  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24 - i * 0.02, 0.3 - i * 0.02, 1.25, 6),
      trunkMat
    );
    seg.position.set(i * 0.12, 0.6 + i * 1.15, 0);
    seg.rotation.z = -0.06;
    seg.castShadow = true;
    g.add(seg);
  }

  const crown = new THREE.Group();
  crown.position.set(0.4, 4.8, 0);
  for (let a = 0; a < 6; a++) {
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.3, 5), leafMat);
    const angle = (a / 6) * Math.PI * 2;
    frond.position.set(Math.cos(angle) * 0.9, -0.1, Math.sin(angle) * 0.9);
    frond.rotation.z = -Math.PI / 2.6;
    frond.rotation.y = -angle;
    frond.castShadow = true;
    crown.add(frond);
  }
  g.add(crown);
  g.scale.setScalar(scale);
  return g;
}

export function buildNusantaraTree(scale = 1, pine = false): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.36, 2.0, 6),
    new THREE.MeshLambertMaterial({ color: '#7b4f2c' })
  );
  trunk.position.y = 1.0;
  trunk.castShadow = true;
  g.add(trunk);

  if (pine) {
    const pineMat = new THREE.MeshLambertMaterial({ color: '#2f7d43' });
    [
      [1.8, 2.1, 1.8],
      [1.4, 1.9, 3.0],
      [1.0, 1.6, 4.0],
    ].forEach(([r, h, y]) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), pineMat);
      cone.position.y = y;
      cone.castShadow = true;
      g.add(cone);
    });
  } else {
    const leafMat = new THREE.MeshLambertMaterial({ color: '#4caf50' });
    const c1 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5, 0), leafMat);
    c1.position.y = 3.0;
    c1.castShadow = true;
    const c2 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0, 0), leafMat);
    c2.position.set(0.65, 3.6, 0.25);
    g.add(c1, c2);
  }
  g.scale.setScalar(scale);
  return g;
}

export function buildLanternPost(): THREE.Group {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshLambertMaterial({ color: '#37474f' });
  const glowMat = new THREE.MeshBasicMaterial({ color: '#fff3b0' });

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 4.8, 6), poleMat);
  pole.position.y = 2.4;
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.55), poleMat);
  cap.position.y = 4.95;
  const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.42), glowMat);
  bulb.position.y = 4.72;
  bulb.name = 'street_lamp_bulb';
  g.add(pole, cap, bulb);
  return g;
}

export function buildBookPickup(): THREE.Group {
  const g = new THREE.Group();
  const coverMat = new THREE.MeshLambertMaterial({ color: '#10b981' });
  const goldMat = new THREE.MeshLambertMaterial({ color: '#fbbf24' });

  const cover = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.0, 0.24), coverMat);
  cover.castShadow = true;
  const pages = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.92, 0.18),
    new THREE.MeshLambertMaterial({ color: '#fef9c3' })
  );
  pages.position.x = 0.03;
  const ornament = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), goldMat);
  ornament.position.set(0, 0, 0.15);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.05, 8, 24), goldMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.7;
  g.add(cover, pages, ornament, ring);
  return g;
}

export function buildPortalGate(targetWorld: WorldId): THREE.Group {
  const g = new THREE.Group();
  const w = WORLDS[targetWorld];
  const color = new THREE.Color(w.accentColor);

  const stoneMat = new THREE.MeshLambertMaterial({ color: '#334155' });
  const glowMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.45, 2.2), stoneMat);
  base.position.y = 0.22;
  const pilL = new THREE.Mesh(new THREE.BoxGeometry(0.75, 4.4, 0.9), stoneMat);
  pilL.position.set(-2.0, 2.4, 0);
  pilL.castShadow = true;
  const pilR = pilL.clone();
  pilR.position.x = 2.0;
  const arch = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.85, 1.0), stoneMat);
  arch.position.y = 4.8;
  arch.castShadow = true;

  const portalPlane = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 4.0), glowMat);
  portalPlane.position.set(0, 2.45, 0);

  const sign = createFloatingLabelSprite(`${w.ikon} ${w.nama}`, 'Portal Dunia [E]', w.accentColor, 5.4, 1.8);
  sign.position.set(0, 6.2, 0);

  g.add(base, pilL, pilR, arch, portalPlane, sign);
  return g;
}

export function buildKiosWardrobe(): THREE.Group {
  const g = new THREE.Group();
  const whiteMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  const woodMat = new THREE.MeshLambertMaterial({ color: '#8d6e63' });
  const poleMat = new THREE.MeshLambertMaterial({ color: '#90a4ae' });

  const counter = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.2, 1.6), whiteMat);
  counter.position.y = 0.6;
  counter.castShadow = true;
  const top = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.15, 1.8), woodMat);
  top.position.y = 1.25;

  [
    [-2, -0.7],
    [2, -0.7],
    [-2, 0.7],
    [2, 0.7],
  ].forEach(([px, pz]) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.4, 0.18), poleMat);
    p.position.set(px, 1.7, pz);
    g.add(p);
  });

  for (let s = 0; s < 6; s++) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.74, 0.14, 2.2),
      new THREE.MeshLambertMaterial({ color: s % 2 ? '#ffffff' : '#e53935' })
    );
    stripe.position.set(-1.85 + s * 0.74, 3.45, 0);
    g.add(stripe);
  }

  const label = createFloatingLabelSprite('👕 Lemari Gaya', 'Busana & Koin [E]', '#2e7df6', 4.4, 1.4);
  label.position.set(0, 4.4, 0);
  g.add(counter, top, label);
  return g;
}

export function buildMissionBoard(): THREE.Group {
  const g = new THREE.Group();
  const postMat = new THREE.MeshLambertMaterial({ color: '#6d4c41' });
  const boardMat = new THREE.MeshLambertMaterial({ color: '#ffe9b0' });

  const postL = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.2, 0.25), postMat);
  postL.position.set(-1.9, 1.6, 0);
  const postR = postL.clone();
  postR.position.x = 1.9;
  const board = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.5, 0.25), boardMat);
  board.position.set(0, 2.4, 0);
  board.castShadow = true;

  const label = createFloatingLabelSprite('📜 Papan Misi', 'Klaim Hadiah [E]', '#f59e0b', 4.4, 1.4);
  label.position.set(0, 4.2, 0);
  g.add(postL, postR, board, label);
  return g;
}

export function buildOasisLandmark(): THREE.Group {
  const g = new THREE.Group();
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(7.5, 28),
    new THREE.MeshLambertMaterial({ color: '#3fa9e8', transparent: true, opacity: 0.9 })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.04;
  const tent = new THREE.Mesh(
    new THREE.ConeGeometry(3.8, 3.2, 4),
    new THREE.MeshLambertMaterial({ color: '#b91c1c' })
  );
  tent.position.set(10, 1.6, -4);
  tent.rotation.y = Math.PI / 4;
  tent.castShadow = true;
  g.add(water, tent);
  return g;
}

export function buildPinisiLandmark(): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshLambertMaterial({ color: '#78350f' });
  const sailMat = new THREE.MeshLambertMaterial({ color: '#fefce8', side: THREE.DoubleSide });

  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 46),
    new THREE.MeshLambertMaterial({ color: '#2f8fc0' })
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(0, 0.03, -52);
  const pier = new THREE.Mesh(new THREE.BoxGeometry(5, 0.45, 18), woodMat);
  pier.position.set(0, 0.35, -36);

  const ship = new THREE.Group();
  ship.position.set(10, 0.5, -48);
  const hull = new THREE.Mesh(new THREE.BoxGeometry(10, 1.8, 3.6), woodMat);
  hull.castShadow = true;
  const mast1 = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 8.5, 8), woodMat);
  mast1.position.set(-1.5, 4.5, 0);
  const mast2 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 7.2, 8), woodMat);
  mast2.position.set(2.2, 4.0, 0);
  const sail1 = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 5.2), sailMat);
  sail1.position.set(-1.5, 5.0, 0.25);
  const sail2 = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 4.4), sailMat);
  sail2.position.set(2.2, 4.4, 0.25);
  ship.add(hull, mast1, mast2, sail1, sail2);
  g.add(sea, pier, ship);
  return g;
}

export function buildAstrolabeLandmark(): THREE.Group {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', metalness: 0.75, roughness: 0.22 });
  const crystalMat = new THREE.MeshLambertMaterial({ color: '#a78bfa' });

  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(4.2, 5.0, 0.8, 16),
    new THREE.MeshLambertMaterial({ color: '#1e1b4b' })
  );
  pedestal.position.y = 0.4;
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(4.5, 0.18, 10, 42), goldMat);
  ring1.position.y = 6.2;
  ring1.name = 'astro_ring_1';
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.14, 10, 36), goldMat);
  ring2.position.y = 6.2;
  ring2.rotation.y = Math.PI / 3;
  ring2.name = 'astro_ring_2';
  const crescent = new THREE.Mesh(
    new THREE.TorusGeometry(1.4, 0.22, 8, 24, Math.PI * 1.35),
    crystalMat
  );
  crescent.position.y = 6.2;
  crescent.rotation.z = 0.6;
  g.add(pedestal, ring1, ring2, crescent);
  return g;
}

export function createEmoteBubbleSprite(text: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 440;
  canvas.height = 120;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(10, 10, 420, 82, 26);
  ctx.fill();

  ctx.lineWidth = 6;
  ctx.strokeStyle = '#fbbf24';
  ctx.stroke();

  // Speech pointer triangle
  ctx.beginPath();
  ctx.moveTo(202, 90);
  ctx.lineTo(220, 114);
  ctx.lineTo(238, 90);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#14183a';
  ctx.font = 'bold 34px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text.slice(0, 26), 220, 52);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(3.6, 1.0, 1);
  return sprite;
}

export function buildTownShop(seedIdx: number): THREE.Group {
  const g = new THREE.Group();
  const walls = ['#fef3c7', '#e0f2fe', '#fce7f3', '#dcfce7', '#ffedd5'];
  const awnings = ['#dc2626', '#0284c7', '#059669', '#d97706', '#7c3aed'];
  const wallCol = walls[seedIdx % walls.length];
  const awnCol = awnings[seedIdx % awnings.length];

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(7.8, 0.3, 6.8),
    new THREE.MeshLambertMaterial({ color: '#94a3b8' })
  );
  base.position.y = 0.15;

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 4.4, 6.2),
    new THREE.MeshLambertMaterial({ color: wallCol })
  );
  body.position.y = 2.35;
  body.castShadow = true;
  body.receiveShadow = true;

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(7.7, 0.55, 6.7),
    new THREE.MeshLambertMaterial({ color: '#475569' })
  );
  roof.position.y = 4.75;
  roof.castShadow = true;

  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 0.25, 1.6),
    new THREE.MeshLambertMaterial({ color: awnCol })
  );
  awning.position.set(0, 2.75, 3.65);
  awning.rotation.x = 0.32;
  awning.castShadow = true;

  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 1.6, 0.14),
    new THREE.MeshLambertMaterial({ color: '#7dd3fc' })
  );
  glass.position.set(-1.3, 1.55, 3.12);

  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 2.35, 0.16),
    new THREE.MeshLambertMaterial({ color: '#78350f' })
  );
  door.position.set(1.5, 1.25, 3.12);

  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(4.0, 0.72, 0.22),
    new THREE.MeshLambertMaterial({ color: awnCol })
  );
  sign.position.set(0, 3.85, 3.15);

  g.add(base, body, roof, awning, glass, door, sign);
  return g;
}

export function buildDesertDwelling(seedIdx: number): THREE.Group {
  const g = new THREE.Group();
  const sands = ['#e7c48d', '#d9ad6d', '#e5ba73', '#cfa062'];
  const trims = ['#9a3412', '#b45309', '#0f766e', '#7c2d12'];
  const sandMat = new THREE.MeshLambertMaterial({ color: sands[seedIdx % sands.length] });
  const trimMat = new THREE.MeshLambertMaterial({ color: trims[seedIdx % trims.length] });
  const woodMat = new THREE.MeshLambertMaterial({ color: '#78350f' });

  const W = 7.4;
  const D = 6.6;
  const H = seedIdx % 2 === 0 ? 4.4 : 3.6;

  const body = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), sandMat);
  body.position.y = H / 2;
  body.castShadow = true;
  body.receiveShadow = true;

  const parapet = new THREE.Mesh(new THREE.BoxGeometry(W + 0.35, 0.45, D + 0.35), trimMat);
  parapet.position.y = H + 0.22;

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.4, 0.2), woodMat);
  door.position.set(0, 1.2, D / 2 + 0.06);

  const canopy = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.14, 1.8),
    new THREE.MeshLambertMaterial({ color: trims[(seedIdx + 1) % trims.length] })
  );
  canopy.position.set(0, 2.7, D / 2 + 0.85);
  canopy.rotation.x = 0.2;

  [-2.2, 2.2].forEach((wx) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.1, 0.16), woodMat);
    win.position.set(wx, H * 0.58, D / 2 + 0.05);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, D + 0.9, 6), woodMat);
    beam.rotation.x = Math.PI / 2;
    beam.position.set(wx, H - 0.35, 0);
    g.add(win, beam);
  });

  if (seedIdx % 3 === 0) {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(1.8, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      sandMat
    );
    dome.position.set(0, H + 0.3, 0);
    dome.castShadow = true;
    g.add(dome);
  }

  g.add(body, parapet, door, canopy);
  return g;
}

export function buildKampungStiltHouse(seedIdx: number): THREE.Group {
  const g = new THREE.Group();
  const walls = ['#fef3c7', '#d97706', '#fde68a', '#dcfce7'];
  const roofs = ['#991b1b', '#065f46', '#1e3a8a', '#7c2d12'];
  const woodMat = new THREE.MeshLambertMaterial({ color: '#78350f' });
  const wallMat = new THREE.MeshLambertMaterial({ color: walls[seedIdx % walls.length] });
  const roofMat = new THREE.MeshLambertMaterial({ color: roofs[seedIdx % roofs.length] });

  for (const sx of [-2.4, 2.4]) {
    for (const sz of [-2.2, 2.2]) {
      const stilt = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.6, 0.32), woodMat);
      stilt.position.set(sx, 0.8, sz);
      g.add(stilt);
    }
  }

  const deck = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.25, 6.2), woodMat);
  deck.position.set(0, 1.65, 0.35);
  deck.receiveShadow = true;

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.8, 4.8), wallMat);
  cabin.position.set(0, 3.15, -0.2);
  cabin.castShadow = true;
  cabin.receiveShadow = true;

  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.6, 2.4, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.set(0, 5.75, -0.1);
  roof.castShadow = true;

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.0, 0.14), woodMat);
  door.position.set(0, 2.75, 2.22);

  const stairs = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 1.9), woodMat);
  stairs.position.set(0, 0.85, 3.6);
  stairs.rotation.x = 0.65;

  g.add(deck, cabin, roof, door, stairs);
  return g;
}

export function buildSeaHabitatDome(seedIdx: number): THREE.Group {
  const g = new THREE.Group();
  const trims = ['#0284c7', '#10b981', '#a855f7', '#06b6d4'];
  const trimCol = trims[seedIdx % trims.length];

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(4.2, 4.8, 0.9, 12),
    new THREE.MeshLambertMaterial({ color: '#334155' })
  );
  base.position.y = 0.45;
  base.receiveShadow = true;

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(4.0, 0.22, 8, 20),
    new THREE.MeshBasicMaterial({ color: trimCol })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.95;

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(3.75, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
    new THREE.MeshBasicMaterial({ color: '#bae6fd', transparent: true, opacity: 0.42 })
  );
  dome.position.y = 0.85;

  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(1.3, 1.6, 2.2, 10),
    new THREE.MeshLambertMaterial({ color: '#e2e8f0' })
  );
  core.position.y = 1.9;

  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 10, 8),
    new THREE.MeshBasicMaterial({ color: trimCol })
  );
  beacon.position.y = 4.7;

  g.add(base, ring, dome, core, beacon);
  return g;
}

export function buildSpaceHabitatModule(seedIdx: number): THREE.Group {
  const g = new THREE.Group();
  const accents = ['#22d3ee', '#fbbf24', '#a855f7', '#38bdf8'];
  const accent = accents[seedIdx % accents.length];

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(4.0, 4.5, 0.7, 8),
    new THREE.MeshLambertMaterial({ color: '#334155' })
  );
  base.position.y = 0.35;

  const hull = new THREE.Mesh(
    new THREE.CylinderGeometry(3.3, 3.6, 3.4, 8),
    new THREE.MeshLambertMaterial({ color: '#e2e8f0' })
  );
  hull.position.y = 2.4;
  hull.castShadow = true;

  const glowBand = new THREE.Mesh(
    new THREE.CylinderGeometry(3.42, 3.42, 0.45, 8),
    new THREE.MeshBasicMaterial({ color: accent })
  );
  glowBand.position.y = 2.7;

  const cap = new THREE.Mesh(
    new THREE.ConeGeometry(3.35, 1.5, 8),
    new THREE.MeshLambertMaterial({ color: '#64748b' })
  );
  cap.position.y = 4.85;

  const panel = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 0.14, 1.8),
    new THREE.MeshLambertMaterial({ color: '#1d4ed8' })
  );
  panel.position.set(0, 4.1, -3.5);
  panel.rotation.x = 0.35;

  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 2.2, 0.25),
    new THREE.MeshLambertMaterial({ color: '#1e293b' })
  );
  door.position.set(0, 1.4, 3.45);

  g.add(base, hull, glowBand, cap, panel, door);
  return g;
}


