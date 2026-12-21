import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ArenaLiveHud,
  ArenaModeId,
  AvatarConfig,
  InteractableHint,
  KavlingPlacedItem,
  MoodPresetId,
  NpcDefinition,
  PaiPackage,
  PaiQuestion,
  PaiSubjectBuilding,
  PeerPlayerState,
  PetId,
  WorldId,
  ZoneId,
} from '../types/pai';
import {
  KITAB_LOCATIONS,
  NPCS,
  WORLDS,
  ZONES,
} from '../data/wardrobeAndWorldData';
import { MOOD_PRESETS } from '../data/enrichmentData';
import {
  buildRichZoneScenery,
  DISPERSED_OTHER_SLOTS,
  RichZoneSceneryHandle,
} from '../three/worldSubScenes';
import {
  buildKavlingFoundation,
  buildKavlingStructure,
  getKavlingSlotCoords,
  KAVLING_CENTER_Y,
} from '../three/kavlingModels';
import {
  AnimatedPetRefs,
  animatePetCompanion,
  buildPetCompanion,
  buildTreasureChestKitab,
  ParticleBurstManager,
  TreasureChestRefs,
} from '../three/companionAndEffects';
import {
  AnimatedAvatarRefs,
  buildAvatarGroup,
  buildBench,
  buildCloud,
  buildFlagPole,
  buildFootballField,
  buildFountain,
  buildGapura,
  buildKiosWardrobe,
  buildLanternPost,
  buildMapelBuilding,
  buildMissionBoard,
  buildMosqueLandmark,
  buildNeighborhoodHouse,
  buildNusantaraTree,
  buildOasisLandmark,
  buildPalmTree,
  buildPinisiLandmark,
  buildPortalGate,
  buildSnowMountain,
  buildTownShop,
  buildToyCar,
  createEmoteBubbleSprite,
  createFloatingLabelSprite,
  createGroundTexture,
  createLabelBadgeTexture,
  createPlazaTileTexture,
  createRoadTexture,
  disposeObject3D,
} from '../three/proceduralAssets';
import { audioEngine } from '../utils/audioEngine';

export interface WorldCanvasHandle {
  setVirtualJoystick: (nx: number, ny: number) => void;
  triggerJump: () => void;
  adjustZoom: (delta: number) => void;
  setArenaLane: (lane: number) => void;
  stepArenaLane: (delta: number) => void;
  moveToArenaPad: (padIndex: number) => void;
}

interface DetektifClueBeaconInput {
  id: string;
  lokasi: string;
  x: number;
  z: number;
}

interface WorldCanvas3DProps {
  worldId: WorldId;
  zoneId?: ZoneId;
  activePackage: PaiPackage;
  avatarConfig: AvatarConfig;
  activePet: PetId;
  kavlingPlot: KavlingPlacedItem[];
  moodPreset: MoodPresetId;
  remotePeers: PeerPlayerState[];
  localEmote?: { text: string; expiresAt: number } | null;
  burstTrigger?: { kind: 'level' | 'build' | 'chest'; seq: number } | null;
  completedBuildings: Record<string, number>;
  collectedBooks: string[];
  helpedNpcs: string[];
  isLanding: boolean;
  isPlaying: boolean;
  arenaMode: ArenaModeId | null;
  arenaStep: number;
  arenaQuestions?: PaiQuestion[];
  detektifClues?: DetektifClueBeaconInput[];
  detektifFoundIds?: string[];
  arenaTriggerAnim: { ok: boolean; seq: number } | null;
  minimapRef: React.RefObject<HTMLCanvasElement | null>;
  onInteractHintChange: (hint: InteractableHint | null) => void;
  onTriggerInteract: (hint: InteractableHint) => void;
  onCollectBook: (bookId: string) => void;
  onPlayerPoseUpdate?: (pose: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    moving: boolean;
    swimming: boolean;
  }) => void;
  onArenaPadSelect?: (padIndex: number) => void;
  onArenaCollectStar?: () => void;
  onArenaHudUpdate?: (hud: ArenaLiveHud) => void;
  onArenaComplete?: (mode: ArenaModeId, score: number, coins: number, xp: number) => void;
  engineRef?: React.MutableRefObject<WorldCanvasHandle | null>;
}

interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

interface InteractTarget {
  kind: InteractableHint['kind'];
  id: string;
  label: string;
  sublabel?: string;
  x: number;
  z: number;
  radius: number;
  targetWorld?: WorldId;
}

const _vec3 = new THREE.Vector3();
const _camTarget = new THREE.Vector3();

function isSoftwareRendererGl(gl: WebGLRenderingContext | WebGL2RenderingContext | null): boolean {
  if (!gl) return false;
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export const WorldCanvas3D: React.FC<WorldCanvas3DProps> = ({
  worldId,
  zoneId,
  activePackage,
  avatarConfig,
  activePet,
  kavlingPlot,
  moodPreset,
  remotePeers,
  localEmote,
  burstTrigger,
  completedBuildings,
  collectedBooks,
  helpedNpcs,
  isLanding,
  isPlaying,
  arenaMode,
  arenaStep,
  arenaQuestions = [],
  detektifClues = [],
  detektifFoundIds = [],
  arenaTriggerAnim,
  minimapRef,
  onInteractHintChange,
  onTriggerInteract,
  onCollectBook,
  onPlayerPoseUpdate,
  onArenaPadSelect,
  onArenaCollectStar,
  onArenaHudUpdate,
  onArenaComplete,
  engineRef,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const propsRef = useRef({
    worldId,
    zoneId,
    activePackage,
    avatarConfig,
    activePet,
    kavlingPlot,
    moodPreset,
    remotePeers,
    localEmote,
    completedBuildings,
    collectedBooks,
    helpedNpcs,
    isLanding,
    isPlaying,
    arenaMode,
    arenaStep,
    arenaQuestions,
    detektifClues,
    detektifFoundIds,
    onInteractHintChange,
    onTriggerInteract,
    onCollectBook,
    onPlayerPoseUpdate,
    onArenaPadSelect,
    onArenaCollectStar,
    onArenaHudUpdate,
    onArenaComplete,
  });
  propsRef.current = {
    worldId,
    zoneId,
    activePackage,
    avatarConfig,
    activePet,
    kavlingPlot,
    moodPreset,
    remotePeers,
    localEmote,
    completedBuildings,
    collectedBooks,
    helpedNpcs,
    isLanding,
    isPlaying,
    arenaMode,
    arenaStep,
    arenaQuestions,
    detektifClues,
    detektifFoundIds,
    onInteractHintChange,
    onTriggerInteract,
    onCollectBook,
    onPlayerPoseUpdate,
    onArenaPadSelect,
    onArenaCollectStar,
    onArenaHudUpdate,
    onArenaComplete,
  };

  const sceneStateRef = useRef<{
    rebuildWorld: () => void;
    syncProgressVisuals: () => void;
    rebuildAvatar: () => void;
    rebuildPet: () => void;
    rebuildKavling: () => void;
    applyMoodLighting: () => void;
    triggerBurst: (kind: 'level' | 'build' | 'chest') => void;
    rebuildArena: () => void;
    triggerArenaAnim: (ok: boolean) => void;
    setArenaLane: (lane: number) => void;
    stepArenaLane: (delta: number) => void;
    moveToArenaPad: (padIndex: number) => void;
  } | null>(null);

  const detektifCluesKey =
    arenaMode === 'detektif' ? detektifClues.map((c) => c.id).join(',') : '';
  const detektifFoundKey =
    arenaMode === 'detektif' ? detektifFoundIds.join(',') : '';
  const didMountWorldEffectRef = useRef(false);

  useEffect(() => {
    if (!didMountWorldEffectRef.current) {
      didMountWorldEffectRef.current = true;
      return;
    }
    if (!arenaMode || arenaMode === 'pasar' || arenaMode === 'detektif') {
      sceneStateRef.current?.rebuildWorld();
    }
  }, [worldId, zoneId, activePackage, arenaMode, detektifCluesKey]);

  useEffect(() => {
    sceneStateRef.current?.syncProgressVisuals();
  }, [completedBuildings, collectedBooks, helpedNpcs, detektifFoundKey]);

  useEffect(() => {
    sceneStateRef.current?.rebuildAvatar();
  }, [avatarConfig]);

  useEffect(() => {
    sceneStateRef.current?.rebuildPet();
  }, [activePet]);

  useEffect(() => {
    sceneStateRef.current?.rebuildKavling();
  }, [kavlingPlot, moodPreset]);

  useEffect(() => {
    sceneStateRef.current?.applyMoodLighting();
  }, [moodPreset]);

  useEffect(() => {
    if (burstTrigger) {
      sceneStateRef.current?.triggerBurst(burstTrigger.kind);
    }
  }, [burstTrigger]);

  useEffect(() => {
    if (arenaMode === 'jembatan' || arenaMode === 'menara' || arenaMode === 'lari') {
      sceneStateRef.current?.rebuildArena();
    }
  }, [arenaMode]);

  useEffect(() => {
    if (arenaTriggerAnim) {
      sceneStateRef.current?.triggerArenaAnim(arenaTriggerAnim.ok);
    }
  }, [arenaTriggerAnim]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    const rawGl = renderer.getContext();
    const isSoftwareGl = isSoftwareRendererGl(rawGl);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';

    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.45;
    roomEnv.dispose();
    pmrem.dispose();
    const camera = new THREE.PerspectiveCamera(
      60,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      900
    );

    // Bright Daylight SkyDome Shader + Sun Disc
    const skyUniforms = {
      top: { value: new THREE.Color(0x3d8fe0) },
      bot: { value: new THREE.Color(0xcfeaff) },
    };
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(700, 32, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: skyUniforms,
        vertexShader:
          'varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.0);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
        fragmentShader:
          'uniform vec3 top;uniform vec3 bot;varying vec3 vP;void main(){float h=normalize(vP-cameraPosition).y;gl_FragColor=vec4(mix(bot,top,clamp(h*1.8+0.05,0.0,1.0)),1.0);}',
      })
    );
    scene.add(skyDome);

    const sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(22, 24),
      new THREE.MeshBasicMaterial({ color: 0xfff6c8, fog: false })
    );
    scene.add(sunDisc);

    // Clean bright daylight lighting
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x7a9a6a, 0.92);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.0);
    keyLight.position.set(40, 70, 25);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 200;
    const d = 58;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);
    scene.add(keyLight.target);

    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    const kavlingGroup = new THREE.Group();
    const peersGroup = new THREE.Group();
    scene.add(peersGroup);

    const arenaGroup = new THREE.Group();
    scene.add(arenaGroup);

    // Night/Space Starfield Dome
    const starCount = 260;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(0.15 + Math.random() * 0.85);
      const sr = 420;
      starPositions[i * 3] = Math.sin(ph) * Math.cos(th) * sr;
      starPositions[i * 3 + 1] = Math.cos(ph) * sr;
      starPositions[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * sr;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starsPoints = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0xfef08a, size: 2.2, fog: false })
    );
    starsPoints.visible = false;
    scene.add(starsPoints);

    const particleBurst = new ParticleBurstManager(scene, 56);

    let playerRefs: AnimatedAvatarRefs | null = null;
    let petRefs: AnimatedPetRefs | null = null;
    const petPos = new THREE.Vector3(-1.5, 0, -4.5);
    let petYaw = Math.PI;
    let localEmoteSprite: THREE.Sprite | null = null;
    let lastLocalEmoteText = '';

    interface RemotePeerVisual {
      refs: AnimatedAvatarRefs;
      petRefs: AnimatedPetRefs | null;
      pos: THREE.Vector3;
      targetPos: THREE.Vector3;
      yaw: number;
      targetYaw: number;
      moving: boolean;
      swimming: boolean;
      walkPhase: number;
      emoteSprite: THREE.Sprite | null;
      lastEmoteText: string;
      petId: PetId;
      avatarKey: string;
    }
    const remotePeerMap = new Map<string, RemotePeerVisual>();

    const playerPos = new THREE.Vector3(0, 0, -6);
    let playerVelY = 0;
    let playerYaw = Math.PI;
    let onGround = true;

    let camYaw = 0;
    let camPitch = 0.36;
    let camDist = 11.5;
    const camPos = new THREE.Vector3(0, 38, 82);
    const camLook = new THREE.Vector3(0, 4, 0);

    const keys: Record<string, boolean> = {};
    let joyX = 0;
    let joyY = 0;
    let jumpQueued = false;
    let pointerDragging = false;
    let lastPointerX = 0;
    let lastPointerY = 0;

    let colliders: ColliderBox[] = [];
    let interactTargets: InteractTarget[] = [];
    let bookPickups: {
      id: string;
      chest: TreasureChestRefs;
      x: number;
      z: number;
      collected: boolean;
      opening: number;
    }[] = [];
    let npcMeshes: {
      def: NpcDefinition;
      refs: AnimatedAvatarRefs;
      badge: THREE.Sprite;
      helped: boolean;
      baseX: number;
      baseZ: number;
      baseY: number;
      patrolPhase: number;
    }[] = [];
    let subjectEntries: {
      id: string;
      group: THREE.Group;
      hasStar: boolean;
    }[] = [];
    let floatingStars: THREE.Object3D[] = [];
    let buildingAstroRings: THREE.Object3D[] = [];
    let fountainDrops: { mesh: THREE.Mesh; angle: number; t: number }[] = [];
    let movingCars: {
      mesh: THREE.Group;
      route: [number, number][];
      seg: number;
      t: number;
      speed: number;
      yaw: number;
    }[] = [];
    let swimmingFish: { mesh: THREE.Group; cx: number; cz: number; y: number; r: number; speed: number; phase: number }[] = [];
    let clouds: { mesh: THREE.Group; speed: number }[] = [];
    let currentHint: InteractableHint | null = null;
    let minimapBuildings: { x: number; z: number; color: string; label: string }[] = [];
    let madinahSidewalkCoords: [number, number][] = [];

    let clueBeacons: THREE.Mesh[] = [];
    let clueRings: THREE.Mesh[] = [];
    let clueEntries: {
      id: string;
      lokasi: string;
      idx: number;
      x: number;
      z: number;
      beam: THREE.Mesh;
      ring: THREE.Mesh;
      crystal: THREE.Mesh;
      badge: THREE.Sprite;
      found: boolean;
    }[] = [];
    let zoneSceneryHandle: RichZoneSceneryHandle | null = null;
    let poseEmitTimer = 0;
    let lastBuiltLoc = '';
    let lastBuiltWasArenaGame = false;

    // Action-First 3D Arena State
    interface ArenaTileObj {
      mesh: THREE.Mesh;
      badge: THREE.Sprite;
      x: number;
      z: number;
      w: number;
      d: number;
      slot: number;
      baseY: number;
      drop: boolean;
      curY: number;
      visibleForTwoOpt: boolean;
    }
    interface ArenaIslandObj {
      y: number;
      z: number;
      tiles: ArenaTileObj[];
      bridge: THREE.Mesh | null;
      bridgeProgress: number;
      solved: boolean;
    }
    interface ArenaTierObj {
      y: number;
      z: number;
      tiles: ArenaTileObj[];
    }
    interface ArenaFlyAnim {
      t: number;
      dur: number;
      x0: number;
      y0: number;
      z0: number;
      x1: number;
      y1: number;
      z1: number;
      up: boolean;
      nextTier: number;
    }
    interface LariGateObj {
      z: number;
      passed: boolean;
      optCount: number;
      qIndex: number;
      panels: THREE.Group;
    }
    interface LariObsObj {
      mesh: THREE.Group;
      lane: number;
      z: number;
      hit: boolean;
    }
    interface LariPowerupObj {
      mesh: THREE.Group;
      kind: 'shield' | 'magnet' | 'boost';
      lane: number;
      z: number;
      taken: boolean;
    }

    let arenaLane = 1;
    let arenaStars: { mesh: THREE.Mesh; lane: number; z: number; taken: boolean }[] = [];
    let arenaObstacles: LariObsObj[] = [];
    let arenaPowerups: LariPowerupObj[] = [];
    let arenaGates: LariGateObj[] = [];
    let arenaChaser: THREE.Group | null = null;
    let arenaIslands: ArenaIslandObj[] = [];
    let arenaTiers: ArenaTierObj[] = [];
    let arenaCrownMesh: THREE.Group | null = null;
    let arenaFly: ArenaFlyAnim | null = null;

    let arenaPhase: ArenaLiveHud['phase'] = 'countdown';
    let arenaTimer = 2.6;
    let arenaRoundIdx = 0;
    let arenaTotalRounds = 5;
    let arenaScore = 0;
    let arenaBonusStars = 0;
    let arenaTierIdx = 0;
    let arenaHoldSlot: number | null = null;
    let arenaHoldTimer = 0;
    let arenaActiveChoice: number | null = null;
    let arenaBanner: { ok: boolean | null; text: string } | null = null;
    let arenaBannerTimer = 0;
    let arenaChaserDist = 8.5;
    let arenaShieldTimer = 0;
    let arenaMagnetTimer = 0;
    let arenaBoostTimer = 0;
    let arenaStumbleTimer = 0;
    let arenaHudEmitTimer = 0;
    let arenaRevealTimer = 0;
    let arenaMenaraCorrectSlot: number | null = null;
    let arenaAnimTimer = 0;
    let arenaAnimOk = true;
    let arenaFinishTriggered = false;
    let arenaRoundQuestions: PaiQuestion[] = [];

    const getActiveEnv = () => {
      const wId = propsRef.current.worldId;
      const zId = propsRef.current.zoneId;
      if (zId && ZONES[zId] && ZONES[zId].worldId === wId) {
        return ZONES[zId];
      }
      return WORLDS[wId];
    };

    const rebuildAvatar = () => {
      if (playerRefs) {
        scene.remove(playerRefs.group);
        disposeObject3D(playerRefs.group);
      }
      localEmoteSprite = null;
      lastLocalEmoteText = '';
      playerRefs = buildAvatarGroup(propsRef.current.avatarConfig, true);
      playerRefs.group.position.copy(playerPos);
      playerRefs.group.visible = !propsRef.current.isLanding;
      scene.add(playerRefs.group);
    };

    const rebuildPet = () => {
      if (petRefs) {
        scene.remove(petRefs.group);
        disposeObject3D(petRefs.group);
        petRefs = null;
      }
      const nextPet = buildPetCompanion(propsRef.current.activePet);
      if (nextPet) {
        petRefs = nextPet;
        petPos.set(playerPos.x - 1.5, playerPos.y, playerPos.z + 1.2);
        petRefs.group.position.copy(petPos);
        petRefs.group.visible = !propsRef.current.isLanding && !propsRef.current.arenaMode;
        scene.add(petRefs.group);
      }
    };

    const rebuildKavling = () => {
      disposeObject3D(kavlingGroup);
      kavlingGroup.clear();
      if (propsRef.current.worldId !== 'madinah') return;
      const nightGlow = MOOD_PRESETS[propsRef.current.moodPreset].lampGlow;
      propsRef.current.kavlingPlot.forEach((placed) => {
        if (placed.slotIndex < 0 || placed.slotIndex >= 16) return;
        const { x, z } = getKavlingSlotCoords(placed.slotIndex);
        const struct = buildKavlingStructure(placed.itemId, nightGlow);
        struct.position.set(x, KAVLING_CENTER_Y + 0.16, z);
        struct.rotation.y = (placed.rotation * Math.PI) / 2;
        kavlingGroup.add(struct);
      });
    };

    const updateSkyAndFog = () => {
      const env = getActiveEnv();
      const mood = MOOD_PRESETS[propsRef.current.moodPreset];
      const isSpace = Boolean(env.stars);
      const isWater = Boolean(env.swim);

      const topHex = !isSpace && !isWater && mood.skyTopOverride ? mood.skyTopOverride : env.skyTop;
      const botHex = !isSpace && !isWater && mood.skyBottomOverride ? mood.skyBottomOverride : env.skyBottom;
      const fogHex = !isSpace && !isWater && mood.fogTint ? mood.fogTint : env.fogColor;

      skyUniforms.top.value.setHex(topHex);
      skyUniforms.bot.value.setHex(botHex);
      scene.background = new THREE.Color(fogHex);
      scene.fog = new THREE.Fog(fogHex, env.fogNear, env.fogFar);

      hemiLight.color.setHex(isSpace ? 0xc7d4ff : mood.hemiSky);
      hemiLight.groundColor.setHex(
        isSpace ? 0x262a44 : isWater ? 0x1b4f72 : mood.hemiGround
      );
      hemiLight.intensity = isSpace ? 0.72 : mood.hemiIntensity;
      keyLight.color.setHex(isSpace ? 0xdbeafe : mood.sunColor);
      keyLight.intensity = isSpace ? 1.0 : mood.sunIntensity * 0.72;
      sunDisc.visible = !isSpace && !isWater;
      (sunDisc.material as THREE.MeshBasicMaterial).color.setHex(
        propsRef.current.moodPreset === 'malam'
          ? 0xfef9c3
          : propsRef.current.moodPreset === 'senja'
          ? 0xfb923c
          : 0xfff6c8
      );
      starsPoints.visible = isSpace || (!isWater && mood.starsAlwaysOn);

      worldGroup.traverse((obj) => {
        if (obj.name === 'street_lamp_bulb' && (obj as THREE.Mesh).isMesh) {
          const mat = (obj as THREE.Mesh).material as THREE.MeshBasicMaterial;
          mat.color.setHex(mood.lampGlow ? 0xfef08a : 0xfff8d6);
        }
      });
    };

    const rebuildWorld = () => {
      disposeObject3D(worldGroup);
      worldGroup.clear();
      disposeObject3D(arenaGroup);
      arenaGroup.clear();
      worldGroup.visible = true;
      zoneSceneryHandle = null;

      colliders = [];
      interactTargets = [];
      bookPickups = [];
      npcMeshes = [];
      subjectEntries = [];
      floatingStars = [];
      buildingAstroRings = [];
      fountainDrops = [];
      movingCars = [];
      swimmingFish = [];
      clouds = [];
      minimapBuildings = [];
      madinahSidewalkCoords = [];
      clueBeacons = [];
      clueRings = [];
      clueEntries = [];

      const {
        worldId: wId,
        zoneId: zId,
        activePackage: pkg,
        completedBuildings: comp,
        collectedBooks: cBooks,
      } = propsRef.current;

      const env = getActiveEnv();
      const isZone = zId && ZONES[zId] && ZONES[zId].worldId === wId;
      updateSkyAndFog();

      const nextLoc = `${wId}:${zId || ''}`;
      if (
        lastBuiltLoc !== nextLoc ||
        lastBuiltWasArenaGame ||
        playerPos.length() > env.boundRadius ||
        playerPos.y < -1
      ) {
        playerPos.set(0, 0.3, -6);
        camPitch = 0.36;
        camDist = 11.5;
      }
      lastBuiltLoc = nextLoc;
      lastBuiltWasArenaGame = false;
      playerVelY = 0;
      onGround = true;

      const maxAniso = renderer.capabilities.getMaxAnisotropy();

      // Vast Horizon Ground (1400 x 1400)
      const groundSpecks =
        wId === 'hijrah'
          ? ['#c89549', '#e2b56e', '#b9823a']
          : wId === 'falak'
          ? zId === 'mars'
            ? ['#9a3412', '#fb923c', '#7c2d12']
            : zId === 'bulan'
            ? ['#6b7280', '#d1d5db', '#4b5563']
            : ['#1e2246', '#312e81', '#1a1d3d']
          : wId === 'samudra'
          ? zId === 'palung'
            ? ['#0f172a', '#1e293b', '#334155']
            : ['#b4a276', '#d8c89e', '#9e8c62']
          : ['#589e42', '#95d66f', '#6eb850'];

      const groundTex = createGroundTexture(env.groundColor, groundSpecks, 140, maxAniso);
      const groundMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(1400, 1400),
        new THREE.MeshLambertMaterial({ map: groundTex })
      );
      groundMesh.rotation.x = -Math.PI / 2;
      groundMesh.receiveShadow = true;
      worldGroup.add(groundMesh);

      // Clouds for daytime worlds spread across wider horizon
      if (!env.stars && !env.swim) {
        for (let c = 0; c < 22; c++) {
          const cloud = buildCloud();
          const ang = (c / 22) * Math.PI * 2;
          const rad = 75 + (c % 5) * 45;
          cloud.position.set(
            Math.cos(ang) * rad,
            56 + (c % 3) * 12,
            Math.sin(ang) * rad
          );
          worldGroup.add(cloud);
          clouds.push({ mesh: cloud, speed: 1.1 + (c % 3) * 0.45 });
        }
      }

      // Snow-capped Mountains Ring pushed outward for expanded worlds
      if (wId === 'madinah' || wId === 'nusantara') {
        const mtColors = ['#5f8f55', '#6b9a5c', '#557f4b'];
        for (let i = 0; i < 18; i++) {
          const a = (i / 18) * Math.PI * 2 + 0.1;
          const r = 265 + (i % 3) * 32;
          const h = 76 + (i % 4) * 20;
          const w = 70 + (i % 3) * 18;
          const mt = buildSnowMountain(w, h, mtColors[i % 3]);
          mt.position.set(Math.sin(a) * r, 0, Math.cos(a) * r);
          worldGroup.add(mt);
        }
      } else if (wId === 'hijrah') {
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * Math.PI * 2;
          const r = 245 + (i % 2) * 36;
          const h = 58 + (i % 3) * 18;
          const mt = buildSnowMountain(66, h, '#c99754');
          mt.position.set(Math.sin(a) * r, 0, Math.cos(a) * r);
          worldGroup.add(mt);
        }
      }

      // MADINAH: Expanded City Block Grid with inner neighborhoods & outer learning districts
      if (wId === 'madinah') {
        const ROADS = [-95, -57, -19, 19, 57, 95];
        const ALL_MADINAH_BLOCKS: [number, number][] = [
          [-38, -38],
          [0, -38],
          [38, -38],
          [-38, 0],
          [0, 0],
          [38, 0],
          [-38, 38],
          [0, 38],
          [38, 38],
          [-76, -76],
          [76, -76],
          [-76, 76],
          [76, 76],
          [-76, -38],
          [76, -38],
          [-76, 38],
          [76, 38],
          [76, 0],
          [-38, -76],
          [38, -76],
          [-38, 76],
          [38, 76],
          [114, 0],
        ];
        const roadBaseTex = createRoadTexture(maxAniso);

        ROADS.forEach((coord) => {
          [0, 1].forEach((horiz) => {
            const t = roadBaseTex.clone();
            t.needsUpdate = true;
            t.repeat.set(1, 20.2);
            const road = new THREE.Mesh(
              new THREE.PlaneGeometry(8, 202),
              new THREE.MeshLambertMaterial({ map: t })
            );
            road.rotation.x = -Math.PI / 2;
            if (horiz) road.rotation.z = Math.PI / 2;
            road.position.set(horiz ? 0 : coord, horiz ? 0.025 : 0.02, horiz ? coord : 0);
            road.receiveShadow = true;
            worldGroup.add(road);
          });
        });

        // Road Intersections
        const interMat = new THREE.MeshLambertMaterial({ color: '#44474f' });
        ROADS.forEach((rx) => {
          ROADS.forEach((rz) => {
            const sq = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), interMat);
            sq.rotation.x = -Math.PI / 2;
            sq.position.set(rx, 0.04, rz);
            sq.receiveShadow = true;
            worldGroup.add(sq);
          });
        });

        // Zebra Crossings
        const zebraMat = new THREE.MeshBasicMaterial({ color: '#f4f4f4' });
        const zebras: [number, number, number][] = [
          [19, 0, 0],
          [-19, 0, 0],
          [0, 19, 1],
          [0, -19, 1],
          [19, 38, 0],
          [-19, -38, 0],
          [38, 19, 1],
          [-38, -19, 1],
          [95, 0, 0],
          [57, 76, 0],
          [-57, -76, 0],
        ];
        zebras.forEach(([zx, zz, horiz]) => {
          for (let i = -3; i <= 3; i++) {
            const stripe = new THREE.Mesh(
              new THREE.BoxGeometry(horiz ? 3 : 0.6, 0.03, horiz ? 0.6 : 3),
              zebraMat
            );
            stripe.position.set(horiz ? zx : zx + i * 1.1, 0.05, horiz ? zz + i * 1.1 : zz);
            worldGroup.add(stripe);
          }
        });

        // Sidewalk Blocks + Corner Street Lamps
        const curbMat = new THREE.MeshLambertMaterial({ color: '#cdc6b6' });
        const trimMat = new THREE.MeshLambertMaterial({ color: '#9e978a' });
        const lawnMat = new THREE.MeshLambertMaterial({ color: '#80c65e' });

        ALL_MADINAH_BLOCKS.forEach(([bx, bz]) => {
          madinahSidewalkCoords.push([bx, bz]);
          const isCenter = bx === 0 && bz === 0;
          const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(30, 0.28, 30), curbMat);
          sidewalk.position.set(bx, 0.14, bz);
          sidewalk.receiveShadow = true;
          const baseRim = new THREE.Mesh(new THREE.BoxGeometry(30.3, 0.12, 30.3), trimMat);
          baseRim.position.set(bx, 0.06, bz);
          worldGroup.add(sidewalk, baseRim);

          if (!isCenter) {
            const lawn = new THREE.Mesh(new THREE.BoxGeometry(26, 0.05, 26), lawnMat);
            lawn.position.set(bx, 0.3, bz);
            lawn.receiveShadow = true;
            worldGroup.add(lawn);
          }

          [
            [-1, -1],
            [1, -1],
            [1, 1],
            [-1, 1],
          ].forEach(([lx, lz]) => {
            const lamp = buildLanternPost();
            lamp.position.set(bx + lx * 14, 0.28, bz + lz * 14);
            worldGroup.add(lamp);
          });
        });

        // Central Tiled Plaza
        const plazaTex = createPlazaTileTexture(maxAniso);
        const plazaPlane = new THREE.Mesh(
          new THREE.PlaneGeometry(26, 26),
          new THREE.MeshLambertMaterial({ map: plazaTex })
        );
        plazaPlane.rotation.x = -Math.PI / 2;
        plazaPlane.position.y = 0.31;
        plazaPlane.receiveShadow = true;
        worldGroup.add(plazaPlane);

        // Central Fountain
        const fountain = buildFountain();
        fountain.group.position.set(0, 0.3, 0);
        worldGroup.add(fountain.group);
        fountainDrops = fountain.drops;
        colliders.push({ minX: -3.5, maxX: 3.5, minZ: -3.5, maxZ: 3.5 });

        // Benches around fountain
        [
          [7, 4, Math.PI / 2],
          [-7, 4, -Math.PI / 2],
          [7, -4, Math.PI / 2],
          [-7, -4, -Math.PI / 2],
        ].forEach(([bx, bz, bry]) => {
          const bench = buildBench();
          bench.position.set(bx, 0.3, bz);
          bench.rotation.y = bry;
          worldGroup.add(bench);
        });

        // Flag pole
        const flag = buildFlagPole();
        flag.position.set(-10, 0.3, -10);
        worldGroup.add(flag);

        // Gapura at Plaza Entrance
        const gapura = buildGapura('SELAMAT DATANG · KOTA ILMU', '#b71c1c', maxAniso);
        gapura.position.set(0, 0.3, 12);
        worldGroup.add(gapura);

        // Kios Lemari Gaya
        const kios = buildKiosWardrobe();
        kios.position.set(-9, 0.3, -9);
        worldGroup.add(kios);
        colliders.push({ minX: -11.2, maxX: -6.8, minZ: -10, maxZ: -8 });
        interactTargets.push({
          kind: 'wardrobe',
          id: 'kios-lemari',
          label: '👕 Lemari Gaya',
          x: -9,
          z: -11.2,
          radius: 3.5,
        });

        // Papan Misi
        const mBoard = buildMissionBoard();
        mBoard.position.set(9, 0.3, -9);
        worldGroup.add(mBoard);
        colliders.push({ minX: 6.8, maxX: 11.2, minZ: -9.5, maxZ: -8.5 });
        interactTargets.push({
          kind: 'mission',
          id: 'papan-misi',
          label: '📜 Papan Misi',
          x: 9,
          z: -11.2,
          radius: 3.5,
        });

        // Masjid Agung on North Center Block (0, -38)
        const mosque = buildMosqueLandmark();
        mosque.position.set(0, 0.3, -38);
        worldGroup.add(mosque);
        colliders.push({ minX: -9, maxX: 9, minZ: -46, maxZ: -30 });

        // Football field at (0, 75)
        const field = buildFootballField();
        field.position.set(0, 0, 75);
        worldGroup.add(field);

        // Lake at (-75, 0)
        const shore = new THREE.Mesh(
          new THREE.CircleGeometry(10.5, 28),
          new THREE.MeshLambertMaterial({ color: '#d8c79a' })
        );
        shore.rotation.x = -Math.PI / 2;
        shore.scale.set(1, 1.4, 1);
        shore.position.set(-75, 0.04, 0);
        const pond = new THREE.Mesh(
          new THREE.CircleGeometry(9.2, 28),
          new THREE.MeshLambertMaterial({ color: '#3fa9e8', transparent: true, opacity: 0.92 })
        );
        pond.rotation.x = -Math.PI / 2;
        pond.scale.set(1, 1.4, 1);
        pond.position.set(-75, 0.06, 0);
        worldGroup.add(shore, pond);

        // Moving Cars following proper dual-lane Road Loops (Indonesian left-hand flow)
        const loop1Outer: [number, number][] = [
          [-20.8, -20.8],
          [20.8, -20.8],
          [20.8, 20.8],
          [-20.8, 20.8],
        ];
        const loop1Inner: [number, number][] = [
          [-17.2, 17.2],
          [17.2, 17.2],
          [17.2, -17.2],
          [-17.2, -17.2],
        ];
        const loop2Outer: [number, number][] = [
          [-58.8, -58.8],
          [58.8, -58.8],
          [58.8, 58.8],
          [-58.8, 58.8],
        ];
        const loop2Inner: [number, number][] = [
          [-55.2, 55.2],
          [55.2, 55.2],
          [55.2, -55.2],
          [-55.2, -55.2],
        ];
        const carDefs: { color: string; route: [number, number][]; seg: number; t: number; speed: number }[] = [
          { color: '#ef4444', route: loop1Outer, seg: 0, t: 8, speed: 9.5 },
          { color: '#fbbf24', route: loop1Outer, seg: 2, t: 18, speed: 9.5 },
          { color: '#38bdf8', route: loop1Inner, seg: 1, t: 12, speed: 8.8 },
          { color: '#2e7df6', route: loop2Outer, seg: 1, t: 22, speed: 12.8 },
          { color: '#22c55e', route: loop2Outer, seg: 3, t: 48, speed: 12.8 },
          { color: '#a855f7', route: loop2Inner, seg: 0, t: 30, speed: 11.4 },
        ];
        carDefs.forEach((cd) => {
          const car = buildToyCar(cd.color);
          const pA = cd.route[cd.seg];
          const pB = cd.route[(cd.seg + 1) % cd.route.length];
          const sLen = Math.hypot(pB[0] - pA[0], pB[1] - pA[1]) || 1;
          const f = cd.t / sLen;
          const yaw = Math.atan2(pB[0] - pA[0], pB[1] - pA[1]);
          car.position.set(pA[0] + (pB[0] - pA[0]) * f, 0.04, pA[1] + (pB[1] - pA[1]) * f);
          car.rotation.y = yaw;
          worldGroup.add(car);
          movingCars.push({
            mesh: car,
            route: cd.route,
            seg: cd.seg,
            t: cd.t,
            speed: cd.speed,
            yaw,
          });
        });
      } else {
        // Non-Madinah Central Plaza + Rich Multi-Zone 3D Scenery
        const plazaColor =
          wId === 'falak'
            ? zId === 'mars'
              ? '#9a3412'
              : zId === 'bulan'
              ? '#64748b'
              : '#312e81'
            : wId === 'samudra'
            ? zId === 'palung'
              ? '#1e293b'
              : '#0ea5e9'
            : '#f6eedb';
        const plaza = new THREE.Mesh(
          new THREE.CylinderGeometry(16, 16.5, 0.14, 32),
          new THREE.MeshLambertMaterial({ color: plazaColor })
        );
        plaza.position.y = 0.07;
        plaza.receiveShadow = true;
        worldGroup.add(plaza);

        if (wId === 'hijrah' && (!isZone || zId === 'oasis')) {
          const oasis = buildOasisLandmark();
          oasis.position.set(0, 0, -28);
          worldGroup.add(oasis);
        } else if (wId === 'nusantara' && (!isZone || zId === 'pesisir')) {
          const pinisi = buildPinisiLandmark();
          worldGroup.add(pinisi);
        }

        const zoneObj = isZone
          ? ZONES[zId]
          : ZONES[
              wId === 'samudra'
                ? 'karang'
                : wId === 'falak'
                ? 'orbit'
                : wId === 'nusantara'
                ? 'pesisir'
                : 'oasis'
            ];
        if (zoneObj) {
          zoneSceneryHandle = buildRichZoneScenery({
            worldGroup,
            zoneDef: zoneObj,
            colliders,
            interactTargets,
          });
        }
      }

      // Subject Buildings scattered far apart for exploration
      const worldSubjects: PaiSubjectBuilding[] = pkg.mapel.filter((m) => m.dunia === wId);
      const madinahSlots: [number, number, number][] = [
        [-76, -76, 0],
        [76, -76, 0],
        [-76, 76, Math.PI],
        [76, 76, Math.PI],
        [114, 0, -Math.PI / 2],
      ];
      const slots = wId === 'madinah' ? madinahSlots : DISPERSED_OTHER_SLOTS;

      worldSubjects.forEach((subj, idx) => {
        const [bx, bz, rotY] = slots[idx % slots.length];
        const baseH = wId === 'madinah' ? 0.3 : 0;
        const bGroup = buildMapelBuilding(subj, comp[subj.id], maxAniso, idx);
        bGroup.position.set(bx, baseH, bz);
        bGroup.rotation.y = rotY;
        worldGroup.add(bGroup);

        let hasStar = false;
        bGroup.traverse((c) => {
          if (c.name === 'floating_star') {
            floatingStars.push(c);
            hasStar = true;
          } else if (c.name === 'building_astro_ring') {
            buildingAstroRings.push(c);
          }
        });
        subjectEntries.push({ id: subj.id, group: bGroup, hasStar });

        colliders.push({
          minX: bx - 5.6,
          maxX: bx + 5.6,
          minZ: bz - 5.1,
          maxZ: bz + 5.1,
        });

        const doorX = bx + Math.sin(rotY) * 6.4;
        const doorZ = bz + Math.cos(rotY) * 6.4;
        interactTargets.push({
          kind: 'building',
          id: subj.id,
          label: `${subj.ikon} ${subj.nama}`,
          sublabel: `${subj.soal.length} Soal`,
          x: doorX,
          z: doorZ,
          radius: 4.5,
        });

        minimapBuildings.push({ x: bx, z: bz, color: subj.warna, label: subj.nama });
      });

      // Populate Madinah inner & mid city blocks with lived-in neighborhood homes and town shops
      if (wId === 'madinah') {
        const residentialBlocks: [number, number, number][] = [
          [-38, -38, 0],
          [38, -38, 0],
          [-38, 0, Math.PI / 2],
          [38, 0, -Math.PI / 2],
          [-38, 38, Math.PI],
          [38, 38, Math.PI],
          [-76, -38, Math.PI / 2],
          [76, -38, -Math.PI / 2],
          [-76, 38, Math.PI / 2],
          [76, 38, -Math.PI / 2],
          [76, 0, -Math.PI / 2],
          [-38, -76, 0],
          [38, -76, 0],
          [-38, 76, Math.PI],
          [38, 76, Math.PI],
        ];
        residentialBlocks.forEach(([bx, bz, bRot], bIdx) => {
          const hLeftX = bx - 6.8;
          const hRightX = bx + 6.8;
          const leftMesh =
            bIdx % 3 === 0 ? buildTownShop(bIdx) : buildNeighborhoodHouse(bIdx * 2);
          leftMesh.position.set(hLeftX, 0.3, bz);
          leftMesh.rotation.y = bRot;
          worldGroup.add(leftMesh);
          colliders.push({
            minX: hLeftX - 4.3,
            maxX: hLeftX + 4.3,
            minZ: bz - 3.9,
            maxZ: bz + 3.9,
          });

          const rightMesh =
            bIdx % 2 === 1 ? buildTownShop(bIdx + 3) : buildNeighborhoodHouse(bIdx * 2 + 1);
          rightMesh.position.set(hRightX, 0.3, bz);
          rightMesh.rotation.y = bRot;
          worldGroup.add(rightMesh);
          colliders.push({
            minX: hRightX - 4.3,
            maxX: hRightX + 4.3,
            minZ: bz - 3.9,
            maxZ: bz + 3.9,
          });

          const yardTree = buildNusantaraTree(0.78 + (bIdx % 3) * 0.1, bIdx % 2 === 0);
          yardTree.position.set(bx, 0.3, bz + (bz >= 0 ? -9.8 : 9.8));
          worldGroup.add(yardTree);
        });

        // Center-south block (0, 38): Interactive Kavling Karya Islami (4x4 buildable plot!)
        const kavlingBase = buildKavlingFoundation(maxAniso);
        worldGroup.add(kavlingBase);
        worldGroup.add(kavlingGroup);
        rebuildKavling();
        interactTargets.push({
          kind: 'kavling',
          id: 'kavling-karya',
          label: '🏗️ Bangun Kavling Karya',
          sublabel: 'Pasang Masjid & Taman 3D',
          x: -10.6,
          z: 31.5,
          radius: 4.5,
        });
      }

      // Portals to other 4 worlds
      const otherWorlds = (Object.keys(WORLDS) as WorldId[]).filter((id) => id !== wId);
      const portalSpots: [number, number, number][] =
        wId === 'madinah'
          ? [
              [-104, -38, Math.PI / 2],
              [104, -38, -Math.PI / 2],
              [-104, 38, Math.PI / 2],
              [104, 38, -Math.PI / 2],
            ]
          : [
              [-64, 0, Math.PI / 2],
              [64, 0, -Math.PI / 2],
              [0, 64, Math.PI],
              [0, -64, 0],
            ];

      otherWorlds.forEach((targetW, idx) => {
        const [px, pz, prot] = portalSpots[idx % portalSpots.length];
        const gate = buildPortalGate(targetW);
        gate.position.set(px, 0, pz);
        gate.rotation.y = prot;
        worldGroup.add(gate);
        interactTargets.push({
          kind: 'portal',
          id: `portal-${targetW}`,
          label: `${WORLDS[targetW].ikon} ${WORLDS[targetW].nama}`,
          x: px,
          z: pz,
          radius: 4.5,
          targetWorld: targetW,
        });
      });

      // Scattered Park Trees around city perimeter (making horizon feel lush and wide)
      if (wId !== 'samudra' && wId !== 'falak') {
        const treeCount = wId === 'madinah' ? 120 : 48;
        for (let i = 0; i < treeCount; i++) {
          const a = (i / treeCount) * Math.PI * 2 + (i % 5) * 0.13;
          const r = (wId === 'madinah' ? 112 : 102) + (i % 7) * 14;
          const tx = Math.sin(a) * r;
          const tz = Math.cos(a) * r;
          if (wId === 'madinah') {
            if (Math.abs(tx) < 100 && Math.abs(tz) < 100) continue;
            if (Math.hypot(tx - 114, tz) < 22) continue;
            if (Math.hypot(tx + 75, tz) < 16) continue;
          } else if (slots.some(([sx, sz]) => Math.hypot(tx - sx, tz - sz) < 14)) {
            continue;
          }

          const tree =
            wId === 'hijrah'
              ? buildPalmTree(0.95 + (i % 3) * 0.18)
              : buildNusantaraTree(0.9 + (i % 4) * 0.22, i % 2 === 0);
          tree.position.set(tx, 0, tz);
          worldGroup.add(tree);
        }
      }

      // Collectible Kitab Ilmu (Animated Treasure Chests)
      KITAB_LOCATIONS.filter((b) => b.dunia === wId).forEach((bk) => {
        const collected = cBooks.includes(bk.id);
        const chest = buildTreasureChestKitab();
        const baseY = wId === 'madinah' && Math.abs(bk.x) < 15 && Math.abs(bk.z) < 15 ? 0.3 : 0.05;
        chest.group.position.set(bk.x, baseY, bk.z);
        chest.group.visible = !collected;
        worldGroup.add(chest.group);
        bookPickups.push({
          id: bk.id,
          chest,
          x: bk.x,
          z: bk.z,
          collected,
          opening: 0,
        });
      });

      // Living NPCs with floating name + "!" badge
      NPCS.filter((n) => n.dunia === wId).forEach((npcDef, idx) => {
        const refs = buildAvatarGroup({
          name: npcDef.nama,
          skin: npcDef.skin,
          outfit: npcDef.outfit,
          headwear: npcDef.headwear,
          accessory: 'none',
          hairColor: '#1f2937',
        });
        const baseY = wId === 'madinah' && Math.abs(npcDef.x) < 14 && Math.abs(npcDef.z) < 14 ? 0.3 : 0;
        refs.group.position.set(npcDef.x, baseY, npcDef.z);
        worldGroup.add(refs.group);

        const helped = propsRef.current.helpedNpcs.includes(npcDef.id);
        const badge = createFloatingLabelSprite(
          `💬 ${npcDef.nama}`,
          helped ? '✓ Selesai' : '❗ Ada Tanya',
          helped ? '#22c55e' : '#fbbf24',
          3.2,
          1.1
        );
        badge.position.set(0, 2.75, 0);
        refs.group.add(badge);

        npcMeshes.push({
          def: npcDef,
          refs,
          badge,
          helped,
          baseX: npcDef.x,
          baseZ: npcDef.z,
          baseY,
          patrolPhase: idx * 1.4,
        });
        interactTargets.push({
          kind: 'npc',
          id: npcDef.id,
          label: `💬 ${npcDef.nama}`,
          x: npcDef.x,
          z: npcDef.z,
          radius: 3.8,
        });
      });

      // Detektif Mode 3D Mystery Clue Beacons inside Kota Madinah Ilmu
      if (propsRef.current.arenaMode === 'detektif' && propsRef.current.detektifClues?.length) {
        const foundIds = propsRef.current.detektifFoundIds || [];
        propsRef.current.detektifClues.forEach((clue, idx) => {
          const found = foundIds.includes(clue.id);
          const col = found ? '#22c55e' : '#fbbf24';

          const beam = new THREE.Mesh(
            new THREE.CylinderGeometry(0.55, 0.9, 24, 14, 1, true),
            new THREE.MeshBasicMaterial({
              color: found ? '#22c55e' : '#a855f7',
              transparent: true,
              opacity: found ? 0.16 : 0.42,
              side: THREE.DoubleSide,
              depthWrite: false,
            })
          );
          beam.position.set(clue.x, 12, clue.z);
          worldGroup.add(beam);

          const ring = new THREE.Mesh(
            new THREE.RingGeometry(1.15, 1.65, 24),
            new THREE.MeshBasicMaterial({
              color: col,
              transparent: true,
              opacity: found ? 0.45 : 0.9,
              side: THREE.DoubleSide,
            })
          );
          ring.rotation.x = -Math.PI / 2;
          ring.position.set(clue.x, 0.36, clue.z);
          worldGroup.add(ring);
          clueRings.push(ring);

          const crystal = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.85, 0),
            new THREE.MeshLambertMaterial({
              color: found ? '#22c55e' : '#fbbf24',
              emissive: found ? '#14532d' : '#92400e',
            })
          );
          crystal.position.set(clue.x, 2.0, clue.z);
          worldGroup.add(crystal);
          clueBeacons.push(crystal);

          const badge = createFloatingLabelSprite(
            `${found ? '✅' : '🔍'} Petunjuk ${idx + 1}`,
            clue.lokasi.replace(/^📍\s*/, ''),
            found ? '#22c55e' : '#a855f7',
            5.0,
            1.55
          );
          badge.position.set(clue.x, 4.0, clue.z);
          worldGroup.add(badge);

          clueEntries.push({
            id: clue.id,
            lokasi: clue.lokasi,
            idx,
            x: clue.x,
            z: clue.z,
            beam,
            ring,
            crystal,
            badge,
            found,
          });

          interactTargets.push({
            kind: 'clue',
            id: clue.id,
            label: `${found ? '✅ Lihat' : '🔍 Periksa'} ${clue.lokasi}`,
            x: clue.x,
            z: clue.z,
            radius: 4.5,
          });
        });
      }

      if (!playerRefs) rebuildAvatar();
    };

    const syncProgressVisuals = () => {
      const {
        completedBuildings: comp,
        collectedBooks: cBooks,
        helpedNpcs: hNpcs,
        detektifFoundIds: foundIds = [],
      } = propsRef.current;

      bookPickups.forEach((bk) => {
        const isCol = cBooks.includes(bk.id);
        bk.collected = isCol;
        if (bk.opening <= 0) {
          bk.chest.group.visible = !isCol;
          if (!isCol) {
            bk.chest.group.scale.setScalar(1);
            bk.chest.lidPivot.rotation.x = 0;
          }
        }
      });

      npcMeshes.forEach((npc) => {
        const isHelped = hNpcs.includes(npc.def.id);
        if (isHelped !== npc.helped) {
          npc.helped = isHelped;
          npc.refs.group.remove(npc.badge);
          npc.badge.material.map?.dispose();
          npc.badge.material.dispose();
          const nextBadge = createFloatingLabelSprite(
            `💬 ${npc.def.nama}`,
            isHelped ? '✓ Selesai' : '❗ Ada Tanya',
            isHelped ? '#22c55e' : '#fbbf24',
            3.2,
            1.1
          );
          nextBadge.position.set(0, 2.75, 0);
          npc.refs.group.add(nextBadge);
          npc.badge = nextBadge;
        }
      });

      subjectEntries.forEach((entry) => {
        const isDone = (comp[entry.id] ?? 0) >= 60;
        if (isDone && !entry.hasStar) {
          entry.hasStar = true;
          const star = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.75, 0),
            new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.25, metalness: 0.7 })
          );
          const starY = (entry.group.userData.starY as number | undefined) ?? 16.5;
          star.position.set(0, starY, 0);
          star.name = 'floating_star';
          star.userData.baseY = starY;
          entry.group.add(star);
          floatingStars.push(star);
        }
      });

      clueEntries.forEach((ce) => {
        const isFound = foundIds.includes(ce.id);
        if (isFound !== ce.found) {
          ce.found = isFound;
          const bMat = ce.beam.material as THREE.MeshBasicMaterial;
          bMat.color.set(isFound ? '#22c55e' : '#a855f7');
          bMat.opacity = isFound ? 0.16 : 0.42;

          const rMat = ce.ring.material as THREE.MeshBasicMaterial;
          rMat.color.set(isFound ? '#22c55e' : '#fbbf24');
          rMat.opacity = isFound ? 0.45 : 0.9;

          const cMat = ce.crystal.material as THREE.MeshLambertMaterial;
          cMat.color.set(isFound ? '#22c55e' : '#fbbf24');
          cMat.emissive.set(isFound ? '#14532d' : '#92400e');

          worldGroup.remove(ce.badge);
          ce.badge.material.map?.dispose();
          ce.badge.material.dispose();
          const nextBadge = createFloatingLabelSprite(
            `${isFound ? '✅' : '🔍'} Petunjuk ${ce.idx + 1}`,
            ce.lokasi.replace(/^📍\s*/, ''),
            isFound ? '#22c55e' : '#a855f7',
            5.0,
            1.55
          );
          nextBadge.position.set(ce.x, 4.0, ce.z);
          worldGroup.add(nextBadge);
          ce.badge = nextBadge;

          const tgt = interactTargets.find((t) => t.kind === 'clue' && t.id === ce.id);
          if (tgt) {
            tgt.label = `${isFound ? '✅ Lihat' : '🔍 Periksa'} ${ce.lokasi}`;
          }
        }
      });
    };

    const emitArenaHud = (force = false) => {
      if (!propsRef.current.onArenaHudUpdate) return;
      const mode = propsRef.current.arenaMode;
      if (!mode || mode === 'pasar' || mode === 'detektif') return;
      if (!force && arenaHudEmitTimer < 0.08) return;
      arenaHudEmitTimer = 0;

      const curQ = arenaRoundQuestions[Math.min(arenaRoundIdx, Math.max(0, arenaRoundQuestions.length - 1))] || null;
      const maxT = mode === 'menara' ? 10 : mode === 'jembatan' ? 12 : 0;
      const coinsEarned = arenaScore * 18 + arenaBonusStars * 3 + 20;
      const xpEarned = arenaScore * 22 + 25;

      propsRef.current.onArenaHudUpdate({
        mode,
        phase: arenaPhase,
        countdown: Math.max(0, Math.ceil(arenaTimer)),
        roundIdx: arenaRoundIdx,
        totalRounds: arenaTotalRounds,
        score: arenaScore,
        bonusStars: arenaBonusStars,
        timeLeft: Math.max(0, arenaTimer),
        maxTime: maxT,
        holdProgress: Math.min(1, arenaHoldTimer / 0.95),
        activeChoice: arenaActiveChoice,
        banner: arenaBanner,
        chaserDist: arenaChaserDist,
        powerups: {
          shield: arenaShieldTimer,
          magnet: arenaMagnetTimer,
          boost: arenaBoostTimer,
        },
        tier: arenaTierIdx,
        question: curQ,
        coinsEarned,
        xpEarned,
      });
    };

    const setArenaBannerMsg = (ok: boolean | null, text: string, dur = 1.6) => {
      arenaBanner = { ok, text };
      arenaBannerTimer = dur;
      emitArenaHud(true);
    };

    const buildTileRowOrGrid = (
      parent: THREE.Group,
      baseY: number,
      twoOption: boolean,
      isIsland: boolean
    ): ArenaTileObj[] => {
      const tiles: ArenaTileObj[] = [];
      const padColors = ['#ef4444', '#2e7df6', '#eab308', '#22c55e'];
      const padLetters = ['A', 'B', 'C', 'D'];

      if (isIsland) {
        // 4 wide bright stepping tiles across the island
        const coords4: [number, number][] = [
          [-5.4, -1.5],
          [-1.8, -1.5],
          [1.8, -1.5],
          [5.4, -1.5],
        ];
        coords4.forEach(([tx, tz], idx) => {
          const mat = new THREE.MeshLambertMaterial({ color: padColors[idx] });
          const mesh = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.5, 4.8), mat);
          mesh.position.set(tx, baseY + 0.14, tz);
          parent.add(mesh);

          const tex = createLabelBadgeTexture(padLetters[idx], padColors[idx]);
          const badge = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
          badge.position.set(tx, baseY + 1.65, tz);
          badge.scale.set(1.85, 0.78, 1);
          parent.add(badge);

          tiles.push({
            mesh,
            badge,
            x: tx,
            z: tz,
            w: 3.2,
            d: 4.8,
            slot: idx,
            baseY: baseY + 0.14,
            drop: false,
            curY: baseY + 0.14,
            visibleForTwoOpt: !twoOption || idx < 2,
          });
        });
      } else {
        // Menara giant 2x2 floor quadrants (9.8 x 9.8 each!)
        const coords4: [number, number][] = [
          [-5.2, -5.2],
          [5.2, -5.2],
          [-5.2, 5.2],
          [5.2, 5.2],
        ];
        coords4.forEach(([tx, tz], idx) => {
          const mat = new THREE.MeshLambertMaterial({ color: padColors[idx] });
          const mesh = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.9, 9.6), mat);
          mesh.position.set(tx, baseY - 0.35, tz);
          parent.add(mesh);

          const tex = createLabelBadgeTexture(padLetters[idx], padColors[idx]);
          const badge = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
          badge.position.set(tx, baseY + 1.4, tz);
          badge.scale.set(2.4, 1.0, 1);
          parent.add(badge);

          tiles.push({
            mesh,
            badge,
            x: tx,
            z: tz,
            w: 9.6,
            d: 9.6,
            slot: idx,
            baseY: baseY - 0.35,
            drop: false,
            curY: baseY - 0.35,
            visibleForTwoOpt: true,
          });
        });
      }
      return tiles;
    };

    const configureTierTilesForQuestion = (tiles: ArenaTileObj[], q: PaiQuestion | undefined) => {
      const optLen = q?.opsi?.length || 4;
      const isBS = optLen === 2;
      const bsLetters = ['BENAR', 'SALAH'];
      const bsColors = ['#22c55e', '#ef4444'];
      const stdLetters = ['A', 'B', 'C', 'D'];
      const stdColors = ['#ef4444', '#2e7df6', '#eab308', '#22c55e'];

      tiles.forEach((tl, idx) => {
        tl.drop = false;
        tl.curY = tl.baseY;
        tl.mesh.position.y = tl.baseY;
        tl.badge.position.y = tl.baseY + 1.5;

        const active = isBS ? idx < 2 : idx < optLen;
        tl.mesh.visible = active;
        tl.badge.visible = active;

        const mat = tl.mesh.material as THREE.MeshLambertMaterial;
        const col = isBS ? bsColors[idx] || '#475569' : stdColors[idx];
        mat.color.set(col);
        mat.emissive.set('#000000');

        const lbl = isBS ? bsLetters[idx] || '' : stdLetters[idx];
        const nextTex = createLabelBadgeTexture(lbl, col);
        const spMat = tl.badge.material as THREE.SpriteMaterial;
        if (spMat.map) spMat.map.dispose();
        spMat.map = nextTex;
        spMat.needsUpdate = true;
      });
    };

    const rebuildArena = () => {
      disposeObject3D(arenaGroup);
      arenaGroup.clear();
      arenaStars = [];
      arenaObstacles = [];
      arenaPowerups = [];
      arenaGates = [];
      arenaChaser = null;
      arenaIslands = [];
      arenaTiers = [];
      arenaCrownMesh = null;
      arenaFly = null;

      const mode = propsRef.current.arenaMode;
      if (!mode || mode === 'pasar' || mode === 'detektif') {
        worldGroup.visible = true;
        return;
      }

      // CRITICAL FIX: Hide city/worldGroup so Madinah fountain & buildings NEVER obstruct Menara, Jembatan, or Lari!
      worldGroup.visible = false;
      lastBuiltWasArenaGame = true;

      const qSource = [...(propsRef.current.arenaQuestions || [])];
      for (let i = qSource.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [qSource[i], qSource[j]] = [qSource[j], qSource[i]];
      }
      arenaRoundQuestions =
        qSource.length > 0
          ? qSource
          : [
              {
                id: 'fallback-1',
                type: 'pg',
                tp: 'PAI',
                q: 'Rukun Islam yang pertama adalah ...',
                opsi: ['Syahadat', 'Shalat', 'Zakat', 'Puasa'],
                jawab: 0,
                konsep: 'Syahadat adalah pintu masuk Islam.',
                bahas: 'Syahadatain merupakan rukun Islam pertama.',
              },
            ];

      arenaTotalRounds = mode === 'lari' ? Math.min(6, Math.max(4, arenaRoundQuestions.length)) : 5;
      arenaRoundIdx = 0;
      arenaScore = 0;
      arenaBonusStars = 0;
      arenaTierIdx = 0;
      arenaHoldSlot = null;
      arenaHoldTimer = 0;
      arenaActiveChoice = null;
      arenaBanner = { ok: null, text: '3' };
      arenaBannerTimer = 1.0;
      arenaChaserDist = 7.8;
      arenaShieldTimer = 0;
      arenaMagnetTimer = 0;
      arenaBoostTimer = 0;
      arenaStumbleTimer = 0;
      arenaRevealTimer = 0;
      arenaMenaraCorrectSlot = null;
      arenaFinishTriggered = false;
      arenaPhase = 'countdown';
      arenaTimer = 2.6;

      // Bright vivid sky for action arenas
      skyUniforms.top.value.setHex(0x2563eb);
      skyUniforms.bot.value.setHex(0xbae6fd);
      scene.background = new THREE.Color('#bae6fd');
      scene.fog = new THREE.Fog(0xbae6fd, 110, 340);
      sunDisc.visible = true;

      if (mode === 'jembatan') {
        // Shimmering Sky Sea below floating stepped islands
        const sea = new THREE.Mesh(
          new THREE.PlaneGeometry(520, 520),
          new THREE.MeshLambertMaterial({ color: '#0ea5e9' })
        );
        sea.rotation.x = -Math.PI / 2;
        sea.position.y = -8.5;
        arenaGroup.add(sea);

        const islandCount = arenaTotalRounds + 1;
        for (let i = 0; i < islandCount; i++) {
          const iy = i * 1.2;
          const iz = -i * 25;
          const ig = new THREE.Group();
          ig.position.set(0, iy, iz);
          arenaGroup.add(ig);

          // Floating sky island base
          const islandMesh = new THREE.Mesh(
            new THREE.BoxGeometry(16.4, 1.5, 13.4),
            new THREE.MeshLambertMaterial({ color: i === islandCount - 1 ? '#fbbf24' : '#334155' })
          );
          islandMesh.position.set(0, -0.75, 0);
          ig.add(islandMesh);

          const turf = new THREE.Mesh(
            new THREE.BoxGeometry(15.8, 0.28, 12.8),
            new THREE.MeshLambertMaterial({ color: i === islandCount - 1 ? '#fde047' : '#4ade80' })
          );
          turf.position.set(0, 0.05, 0);
          ig.add(turf);

          if (i < arenaTotalRounds) {
            const tiles = buildTileRowOrGrid(ig, 0.16, false, true);
            configureTierTilesForQuestion(tiles, arenaRoundQuestions[i % arenaRoundQuestions.length]);

            // Extendable golden-sky bridge plank anchored at island front edge (spans gap to next stepped island)
            const br = new THREE.Mesh(
              new THREE.BoxGeometry(4.0, 0.5, 12.4),
              new THREE.MeshLambertMaterial({ color: '#fbbf24', emissive: '#92400e' })
            );
            br.geometry.translate(0, 0, -6.2);
            br.position.set(0, 0.45, -6.5);
            br.rotation.x = Math.atan2(1.2, 12.4);
            br.scale.z = 0.001;
            br.visible = false;
            ig.add(br);

            const islBadge = createFloatingLabelSprite(
              `Pulau ${i + 1}`,
              '1. Injak Ubin · 2. Tahan 1d',
              '#fbbf24',
              4.6,
              1.4
            );
            islBadge.position.set(-5.8, 3.0, 4.4);
            ig.add(islBadge);

            arenaIslands.push({ y: iy, z: iz, tiles, bridge: br, bridgeProgress: 0, solved: false });
          } else {
            const finishArch = buildGapura('🏆 FINISH!', '#fbbf24', renderer.capabilities.getMaxAnisotropy());
            finishArch.position.set(0, 0, -2);
            ig.add(finishArch);
            arenaIslands.push({ y: iy, z: iz, tiles: [], bridge: null, bridgeProgress: 0, solved: true });
          }
        }

        playerPos.set(0, 0.2, 4.0);
        playerVelY = 0;
        onGround = true;
        playerYaw = Math.PI;
        camYaw = 0;
        camPitch = 0.62;
        camDist = 16.5;
      } else if (mode === 'menara') {
        // Bright 4-Tier Vertical Tower with Collapsing Tiles + Crown at Peak
        const sea = new THREE.Mesh(
          new THREE.PlaneGeometry(420, 420),
          new THREE.MeshLambertMaterial({ color: '#38bdf8' })
        );
        sea.rotation.x = -Math.PI / 2;
        sea.position.y = -12;
        arenaGroup.add(sea);

        const deckColors = ['#1e293b', '#1e3a8a', '#312e81', '#78350f'];
        for (let k = 0; k < 4; k++) {
          const ty = k * 8.0;
          const tz = -k * 5.0;
          const tg = new THREE.Group();
          tg.position.set(0, ty, tz);
          arenaGroup.add(tg);

          // Outer ring deck framing the 4 giant 9.6x9.6 tiles
          const borderColor = deckColors[k];
          [
            [0, -11.4, 24.8, 2.6],
            [0, 11.4, 24.8, 2.6],
            [-11.4, 0, 2.6, 20.2],
            [11.4, 0, 2.6, 20.2],
          ].forEach(([bx, bz, bw, bd]) => {
            const rim = new THREE.Mesh(
              new THREE.BoxGeometry(bw, 1.0, bd),
              new THREE.MeshLambertMaterial({ color: borderColor })
            );
            rim.position.set(bx, -0.35, bz);
            tg.add(rim);
          });

          // Corner gold pillars
          [
            [-12, -12],
            [12, -12],
            [-12, 12],
            [12, 12],
          ].forEach(([px, pz]) => {
            const post = new THREE.Mesh(
              new THREE.BoxGeometry(0.65, 2.4, 0.65),
              new THREE.MeshLambertMaterial({ color: k === 3 ? '#fbbf24' : '#38bdf8' })
            );
            post.position.set(px, 1.0, pz);
            tg.add(post);
          });

          const tierBadge = createFloatingLabelSprite(
            k === 3 ? '👑 PUNCAK MENARA' : `LANTAI ${k + 1}`,
            k === 3 ? 'Bertahan di Sini!' : 'Berdiri di Ubin Jawaban',
            k === 3 ? '#fbbf24' : '#38bdf8',
            5.6,
            1.65
          );
          tierBadge.position.set(-10.5, 3.6, 10.5);
          tg.add(tierBadge);

          if (k === 3) {
            const crown = new THREE.Group();
            crown.position.set(10.5, 3.2, -10.5);
            const ring = new THREE.Mesh(
              new THREE.CylinderGeometry(1.5, 1.3, 0.9, 8),
              new THREE.MeshLambertMaterial({ color: '#fbbf24', emissive: '#78350f' })
            );
            crown.add(ring);
            for (let c = 0; c < 5; c++) {
              const a = (c / 5) * Math.PI * 2;
              const gem = new THREE.Mesh(
                new THREE.OctahedronGeometry(0.38, 0),
                new THREE.MeshLambertMaterial({ color: '#fef08a' })
              );
              gem.position.set(Math.cos(a) * 1.25, 0.85, Math.sin(a) * 1.25);
              crown.add(gem);
            }
            tg.add(crown);
            arenaCrownMesh = crown;
          }

          const tiles = buildTileRowOrGrid(tg, 0, false, false);
          configureTierTilesForQuestion(tiles, arenaRoundQuestions[0]);
          arenaTiers.push({ y: ty, z: tz, tiles });
        }

        playerPos.set(0, 0.15, 11.4);
        playerVelY = 0;
        onGround = true;
        playerYaw = Math.PI;
        camYaw = 0;
        camPitch = 0.74;
        camDist = 23.5;
      } else if (mode === 'lari') {
        const laneX = [-4.5, -1.5, 1.5, 4.5];
        const segLen = 54;
        const totalLen = arenaTotalRounds * segLen + 55;

        // Track floor segments with alternating vibrant themes every 2 questions
        const themeColors = ['#334155', '#1e3a5f', '#4c1d95'];
        for (let k = 0; k < arenaTotalRounds + 1; k++) {
          const segMesh = new THREE.Mesh(
            new THREE.BoxGeometry(14.2, 0.6, segLen),
            new THREE.MeshLambertMaterial({ color: themeColors[Math.floor(k / 2) % themeColors.length] })
          );
          segMesh.position.set(0, -0.3, -(k * segLen) - segLen / 2 + 12);
          arenaGroup.add(segMesh);
        }

        // Side curbs + lane dividers
        [-7.2, 7.2].forEach((cx) => {
          const curb = new THREE.Mesh(
            new THREE.BoxGeometry(0.6, 0.7, totalLen),
            new THREE.MeshLambertMaterial({ color: '#fbbf24' })
          );
          curb.position.set(cx, 0.35, -totalLen / 2 + 14);
          arenaGroup.add(curb);
        });
        [-3, 0, 3].forEach((sx) => {
          const stripe = new THREE.Mesh(
            new THREE.BoxGeometry(0.16, 0.04, totalLen),
            new THREE.MeshBasicMaterial({ color: '#94a3b8' })
          );
          stripe.position.set(sx, 0.03, -totalLen / 2 + 14);
          arenaGroup.add(stripe);
        });

        const starGeo = new THREE.OctahedronGeometry(0.48, 0);
        const starMat = new THREE.MeshLambertMaterial({ color: '#fbbf24', emissive: '#78350f' });
        const gateColors = ['#ef4444', '#2e7df6', '#eab308', '#22c55e'];
        const gateLetters = ['A', 'B', 'C', 'D'];

        for (let qIdx = 0; qIdx < arenaTotalRounds; qIdx++) {
          const q = arenaRoundQuestions[qIdx % arenaRoundQuestions.length];
          const gateZ = -(qIdx + 1) * segLen;

          // Spawn collectable golden stars along segment
          for (let s = 0; s < 4; s++) {
            const ln = (s * 3 + qIdx) % 4;
            const sz = gateZ + 40 - s * 8.5;
            const m = new THREE.Mesh(starGeo, starMat);
            m.position.set(laneX[ln], 0.95, sz);
            arenaGroup.add(m);
            arenaStars.push({ mesh: m, lane: ln, z: sz, taken: false });
          }

          // Spawn 2 jumpable/dodgeable 3D obstacles per segment (always leave open lanes!)
          [16, 30].forEach((offsetBack, oi) => {
            const obsLane = (qIdx + oi * 2) % 4;
            const oz = gateZ + offsetBack;
            const obsG = new THREE.Group();
            const block = new THREE.Mesh(
              new THREE.BoxGeometry(2.3, 1.05, 0.9),
              new THREE.MeshLambertMaterial({ color: '#f97316' })
            );
            block.position.y = 0.52;
            obsG.add(block);
            const topBar = new THREE.Mesh(
              new THREE.BoxGeometry(2.4, 0.25, 0.95),
              new THREE.MeshLambertMaterial({ color: '#fef08a' })
            );
            topBar.position.y = 1.05;
            obsG.add(topBar);
            obsG.position.set(laneX[obsLane], 0, oz);
            arenaGroup.add(obsG);
            arenaObstacles.push({ mesh: obsG, lane: obsLane, z: oz, hit: false });
          });

          // Spawn 1 Power-up Orb per segment
          const pwKinds: ('shield' | 'magnet' | 'boost')[] = ['shield', 'magnet', 'boost'];
          const pwKind = pwKinds[qIdx % 3];
          const pwLane = (qIdx + 1) % 4;
          const pwZ = gateZ + 23;
          const pwG = new THREE.Group();
          const pwCol = pwKind === 'shield' ? '#22c55e' : pwKind === 'magnet' ? '#38bdf8' : '#fbbf24';
          const orb = new THREE.Mesh(
            new THREE.IcosahedronGeometry(0.6, 0),
            new THREE.MeshLambertMaterial({ color: pwCol, emissive: pwCol })
          );
          orb.position.y = 1.05;
          pwG.add(orb);
          const pwBadge = createFloatingLabelSprite(
            pwKind === 'shield' ? '🛡️ Perisai' : pwKind === 'magnet' ? '🧲 Magnet' : '⚡ Buraq',
            'Ambil!',
            pwCol,
            2.4,
            0.9
          );
          pwBadge.position.set(0, 2.2, 0);
          pwG.add(pwBadge);
          pwG.position.set(laneX[pwLane], 0, pwZ);
          arenaGroup.add(pwG);
          arenaPowerups.push({ mesh: pwG, kind: pwKind, lane: pwLane, z: pwZ, taken: false });

          // Physical Answer Gates + Colored Approach Lane Carpets at gateZ
          const gateGrp = new THREE.Group();
          const optLen = q.opsi?.length || 4;
          const isBS = optLen === 2;
          if (isBS) {
            [0, 1].forEach((optIdx) => {
              const gx = optIdx === 0 ? -3.0 : 3.0;
              const col = optIdx === 0 ? '#22c55e' : '#ef4444';
              const runway = new THREE.Mesh(
                new THREE.PlaneGeometry(5.5, 16),
                new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.28 })
              );
              runway.rotation.x = -Math.PI / 2;
              runway.position.set(gx, 0.05, gateZ + 8);
              gateGrp.add(runway);

              const gate = new THREE.Mesh(
                new THREE.BoxGeometry(5.6, 3.4, 0.6),
                new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.58 })
              );
              gate.position.set(gx, 1.7, gateZ);
              gateGrp.add(gate);

              const tex = createLabelBadgeTexture(optIdx === 0 ? 'BENAR' : 'SALAH', col);
              const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
              sp.position.set(gx, 2.95, gateZ + 0.45);
              sp.scale.set(2.8, 1.1, 1);
              gateGrp.add(sp);
            });
          } else {
            laneX.forEach((gx, idx) => {
              if (idx >= optLen) return;
              const runway = new THREE.Mesh(
                new THREE.PlaneGeometry(2.55, 16),
                new THREE.MeshBasicMaterial({ color: gateColors[idx], transparent: true, opacity: 0.3 })
              );
              runway.rotation.x = -Math.PI / 2;
              runway.position.set(gx, 0.05, gateZ + 8);
              gateGrp.add(runway);

              const gate = new THREE.Mesh(
                new THREE.BoxGeometry(2.6, 3.4, 0.6),
                new THREE.MeshBasicMaterial({ color: gateColors[idx], transparent: true, opacity: 0.58 })
              );
              gate.position.set(gx, 1.7, gateZ);
              gateGrp.add(gate);

              const tex = createLabelBadgeTexture(gateLetters[idx], gateColors[idx]);
              const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
              sp.position.set(gx, 2.95, gateZ + 0.45);
              sp.scale.set(2.05, 0.92, 1);
              gateGrp.add(sp);
            });
          }
          arenaGroup.add(gateGrp);
          arenaGates.push({ z: gateZ, passed: false, optCount: optLen, qIndex: qIdx, panels: gateGrp });
        }

        // Finish Line Gapura
        const finArch = buildGapura('🏆 FINISH!', '#fbbf24', renderer.capabilities.getMaxAnisotropy());
        finArch.position.set(0, 0, -(arenaTotalRounds * segLen + 14));
        arenaGroup.add(finArch);

        // 3D Chaser Entity offset behind-left of player so player is NEVER occluded!
        const chaser = new THREE.Group();
        const cBody = new THREE.Mesh(
          new THREE.BoxGeometry(1.7, 1.35, 2.2),
          new THREE.MeshLambertMaterial({ color: '#f59e0b' })
        );
        cBody.position.y = 1.05;
        chaser.add(cBody);
        const cHump = new THREE.Mesh(
          new THREE.BoxGeometry(1.1, 0.7, 1.2),
          new THREE.MeshLambertMaterial({ color: '#d97706' })
        );
        cHump.position.set(0, 1.85, 0.1);
        chaser.add(cHump);
        const cHead = new THREE.Mesh(
          new THREE.BoxGeometry(0.85, 0.85, 0.9),
          new THREE.MeshLambertMaterial({ color: '#fbbf24' })
        );
        cHead.position.set(0, 1.95, -1.25);
        chaser.add(cHead);
        const cSprite = createFloatingLabelSprite('🐪 Pengejar!', 'Jangan tersusul', '#ef4444', 2.9, 0.85);
        cSprite.position.set(0, 3.1, 0);
        chaser.add(cSprite);
        chaser.position.set(-2.4, 0, arenaChaserDist);
        arenaGroup.add(chaser);
        arenaChaser = chaser;

        arenaLane = 1;
        playerPos.set(laneX[arenaLane], 0, 0);
        playerVelY = 0;
        onGround = true;
        playerYaw = Math.PI;
        camYaw = 0;
        camPitch = 0.34;
        camDist = 11.5;
      }

      if (!playerRefs) rebuildAvatar();
      if (!petRefs && propsRef.current.activePet !== 'none') rebuildPet();
      emitArenaHud(true);
    };

    sceneStateRef.current = {
      rebuildWorld,
      syncProgressVisuals,
      rebuildAvatar,
      rebuildPet,
      rebuildKavling,
      applyMoodLighting: updateSkyAndFog,
      triggerBurst: (kind: 'level' | 'build' | 'chest') => {
        const col = kind === 'build' ? '#22c55e' : '#fbbf24';
        particleBurst.spawnBurst(playerPos.x, playerPos.y + 1.5, playerPos.z, col, 20);
      },
      rebuildArena,
      triggerArenaAnim: (ok: boolean) => {
        arenaAnimOk = ok;
        arenaAnimTimer = 0.7;
        if (ok) {
          playerVelY = 8.5;
          onGround = false;
        }
      },
      setArenaLane: (lane: number) => {
        arenaLane = Math.max(0, Math.min(3, lane));
      },
      stepArenaLane: (delta: number) => {
        arenaLane = Math.max(0, Math.min(3, arenaLane + delta));
      },
      moveToArenaPad: () => {},
    };

    if (engineRef) {
      engineRef.current = {
        setVirtualJoystick: (nx: number, ny: number) => {
          joyX = nx;
          joyY = ny;
        },
        triggerJump: () => {
          jumpQueued = true;
        },
        adjustZoom: (delta: number) => {
          camDist = THREE.MathUtils.clamp(camDist + delta, 5.5, 44);
        },
        setArenaLane: (lane: number) => {
          arenaLane = Math.max(0, Math.min(3, lane));
        },
        stepArenaLane: (delta: number) => {
          arenaLane = Math.max(0, Math.min(3, arenaLane + delta));
        },
        moveToArenaPad: () => {},
      };
    }

    const resolveCollisions = (nextX: number, nextZ: number): [number, number] => {
      let x = nextX;
      let z = nextZ;
      const r = 0.52;
      for (const box of colliders) {
        const closestX = THREE.MathUtils.clamp(x, box.minX, box.maxX);
        const closestZ = THREE.MathUtils.clamp(z, box.minZ, box.maxZ);
        const dx = x - closestX;
        const dz = z - closestZ;
        const distSq = dx * dx + dz * dz;
        if (distSq < r * r) {
          const dist = Math.sqrt(distSq) || 0.001;
          const overlap = r - dist;
          x += (dx / dist) * overlap;
          z += (dz / dist) * overlap;
        }
      }
      const env = getActiveEnv();
      const maxR = env.boundRadius - 1.5;
      const len = Math.hypot(x, z);
      if (len > maxR) {
        x = (x / len) * maxR;
        z = (z / len) * maxR;
      }
      return [x, z];
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      keys[e.code] = true;
      if (e.code === 'Space' && propsRef.current.isPlaying) {
        e.preventDefault();
        jumpQueued = true;
      }
      if (
        e.code === 'KeyE' &&
        propsRef.current.isPlaying &&
        currentHint &&
        (!propsRef.current.arenaMode || propsRef.current.arenaMode === 'detektif')
      ) {
        propsRef.current.onTriggerInteract(currentHint);
      }
      if (propsRef.current.arenaMode === 'lari' && propsRef.current.isPlaying) {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') arenaLane = Math.max(0, arenaLane - 1);
        if (e.code === 'ArrowRight' || e.code === 'KeyD') arenaLane = Math.min(3, arenaLane + 1);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };

    const dom = renderer.domElement;
    const onPointerDown = (e: PointerEvent) => {
      if (!propsRef.current.isPlaying) return;
      pointerDragging = true;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!pointerDragging) return;
      const dx = e.clientX - lastPointerX;
      const dy = e.clientY - lastPointerY;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      camYaw -= dx * 0.0065;
      camPitch = THREE.MathUtils.clamp(camPitch + dy * 0.005, 0.14, 1.15);
    };
    const onPointerUp = () => {
      pointerDragging = false;
    };
    const onWheel = (e: WheelEvent) => {
      if (!propsRef.current.isPlaying) return;
      camDist = THREE.MathUtils.clamp(camDist + e.deltaY * 0.014, 5.5, 44);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const drawMinimap = () => {
      const canvas = minimapRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      const env = getActiveEnv();
      const scale = w / (env.boundRadius * 2.1);

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#14183a';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, env.boundRadius * scale, 0, Math.PI * 2);
      ctx.stroke();

      minimapBuildings.forEach((b) => {
        const bx = w / 2 + b.x * scale;
        const bz = h / 2 + b.z * scale;
        ctx.fillStyle = b.color;
        ctx.fillRect(bx - 4.5, bz - 4.5, 9, 9);
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx - 4.5, bz - 4.5, 9, 9);
      });

      const px = w / 2 + playerPos.x * scale;
      const pz = h / 2 + playerPos.z * scale;
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(px, pz, 4.5, 0, Math.PI * 2);
      ctx.fill();
    };

    rebuildWorld();
    rebuildPet();

    const clock = new THREE.Clock();
    let walkPhase = 0;
    let prevStepHalf = 0;
    let minimapTick = 0;
    let frameId = 0;
    let disposed = false;

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      const {
        isLanding: landing,
        isPlaying: playing,
        worldId: wId,
        arenaMode: aMode,
      } = propsRef.current;
      const wDef = getActiveEnv();

      // Ambient animations
      zoneSceneryHandle?.update(dt, elapsed);

      floatingStars.forEach((st) => {
        const baseY = (st.userData.baseY as number | undefined) ?? 16.5;
        st.rotation.y += dt * 1.6;
        st.position.y = baseY + Math.sin(elapsed * 2.4) * 0.35;
      });

      buildingAstroRings.forEach((ring, ri) => {
        ring.rotation.y += dt * 0.65;
        ring.rotation.z = Math.sin(elapsed * 0.9 + ri) * 0.16;
      });

      fountainDrops.forEach((dr) => {
        dr.t = (dr.t + dt * 1.35) % 1;
        const r = dr.t * 2.3;
        const y = 3.0 + Math.sin(dr.t * Math.PI) * 1.3 - dr.t * 2.1;
        dr.mesh.position.set(Math.cos(dr.angle) * r, y, Math.sin(dr.angle) * r);
      });

      particleBurst.update(dt);

      bookPickups.forEach((bk) => {
        if (bk.opening > 0) {
          bk.opening = Math.max(0, bk.opening - dt);
          const progressOpen = 1 - bk.opening / 1.05;
          bk.chest.lidPivot.rotation.x = -Math.min(1, progressOpen * 2.2) * 1.45;
          bk.chest.bookCore.position.y = 0.95 + progressOpen * 2.2;
          bk.chest.bookCore.rotation.y += dt * 7;
          bk.chest.group.scale.setScalar(Math.max(0.01, bk.opening < 0.3 ? bk.opening / 0.3 : 1));
          if (bk.opening === 0) {
            bk.chest.group.visible = false;
          }
        } else if (!bk.collected) {
          bk.chest.bookCore.rotation.y += dt * 2.0;
          bk.chest.bookCore.position.y = 1.0 + Math.sin(elapsed * 3 + bk.x) * 0.14;
          const rScale = 1 + Math.sin(elapsed * 3.5 + bk.x) * 0.12;
          bk.chest.ring.scale.set(rScale, rScale, 1);
        }
      });

      const flagObj = worldGroup.getObjectByName('waving_flag');
      if (flagObj) flagObj.rotation.y = Math.sin(elapsed * 4) * 0.22;

      movingCars.forEach((car) => {
        const p1 = car.route[car.seg];
        const p2 = car.route[(car.seg + 1) % car.route.length];
        const segLen = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) || 1;
        car.t += car.speed * dt;
        if (car.t >= segLen) {
          car.t -= segLen;
          car.seg = (car.seg + 1) % car.route.length;
        }
        const a = car.route[car.seg];
        const b = car.route[(car.seg + 1) % car.route.length];
        const sLen = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const f = car.t / sLen;
        car.mesh.position.set(a[0] + (b[0] - a[0]) * f, 0.04, a[1] + (b[1] - a[1]) * f);
        const targetYaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
        const yawDiff = Math.atan2(Math.sin(targetYaw - car.yaw), Math.cos(targetYaw - car.yaw));
        car.yaw += yawDiff * Math.min(1, dt * 10);
        car.mesh.rotation.y = car.yaw;
        car.mesh.children.forEach((child) => {
          if (child.name === 'car_wheel') {
            child.rotation.x += car.speed * dt * 2.4;
          }
        });
      });

      swimmingFish.forEach((f) => {
        f.phase += dt * f.speed;
        const nx = f.cx + Math.cos(f.phase) * f.r;
        const nz = f.cz + Math.sin(f.phase) * f.r;
        f.mesh.position.set(nx, f.y + Math.sin(elapsed * 2 + f.phase) * 0.4, nz);
        f.mesh.rotation.y = -f.phase;
      });

      clouds.forEach((cl) => {
        cl.mesh.position.x += dt * cl.speed;
        if (cl.mesh.position.x > 240) cl.mesh.position.x = -240;
      });

      const ring1 = worldGroup.getObjectByName('astro_ring_1');
      const ring2 = worldGroup.getObjectByName('astro_ring_2');
      if (ring1) ring1.rotation.y += dt * 0.35;
      if (ring2) ring2.rotation.x += dt * 0.45;

      // Living NPCs: Gentle patrol & turn to greet nearby player
      npcMeshes.forEach((npcObj, idx) => {
        const { refs, baseX, baseZ, baseY, patrolPhase } = npcObj;
        const distPlayer = Math.hypot(playerPos.x - refs.group.position.x, playerPos.z - refs.group.position.z);
        if (distPlayer < 6.5 && !landing) {
          const faceYaw = Math.atan2(playerPos.x - refs.group.position.x, playerPos.z - refs.group.position.z);
          refs.group.rotation.y = faceYaw;
          refs.leftLeg.rotation.x = THREE.MathUtils.damp(refs.leftLeg.rotation.x, 0, 8, dt);
          refs.rightLeg.rotation.x = THREE.MathUtils.damp(refs.rightLeg.rotation.x, 0, 8, dt);
          refs.rightArm.rotation.x = -0.6 + Math.sin(elapsed * 6) * 0.25;
        } else {
          const pt = elapsed * 0.65 + patrolPhase;
          const nx = baseX + Math.cos(pt) * 1.45;
          const nz = baseZ + Math.sin(pt) * 1.45;
          const vx = -Math.sin(pt);
          const vz = Math.cos(pt);
          refs.group.position.set(nx, baseY, nz);
          refs.group.rotation.y = Math.atan2(vx, vz);
          const walkS = Math.sin(elapsed * 5 + idx) * 0.35;
          refs.leftLeg.rotation.x = walkS;
          refs.rightLeg.rotation.x = -walkS;
          refs.rightArm.rotation.x = THREE.MathUtils.damp(refs.rightArm.rotation.x, -walkS * 0.6, 8, dt);
        }
        refs.head.rotation.y = Math.sin(elapsed * 1.4 + idx) * 0.22;
      });

      clueBeacons.forEach((cb, i) => {
        cb.rotation.y += dt * 2.2;
        cb.position.y = 2.0 + Math.sin(elapsed * 3.2 + i) * 0.25;
      });
      clueRings.forEach((rg, i) => {
        const s = 1 + Math.sin(elapsed * 3.5 + i) * 0.14;
        rg.scale.set(s, s, 1);
      });

      let moveSpeed = 0;

      if (aMode === 'jembatan' || aMode === 'menara' || aMode === 'lari') {
        arenaHudEmitTimer += dt;
        if (arenaBannerTimer > 0) {
          arenaBannerTimer -= dt;
          if (arenaBannerTimer <= 0 && arenaPhase !== 'countdown') {
            arenaBanner = null;
          }
        }

        const finishArenaNow = () => {
          if (arenaFinishTriggered) return;
          arenaFinishTriggered = true;
          arenaPhase = 'finished';
          audioEngine.playVictory();
          const coins = arenaScore * 18 + arenaBonusStars * 3 + 20;
          const xp = arenaScore * 22 + 25;
          emitArenaHud(true);
          propsRef.current.onArenaComplete?.(aMode, arenaScore, coins, xp);
        };

        // Shared countdown across Lari, Menara, Jembatan
        if (arenaPhase === 'countdown') {
          arenaTimer -= dt;
          const cNum = Math.ceil(arenaTimer);
          const wantedText = cNum > 0 ? String(cNum) : aMode === 'lari' ? '🏃 LARI!' : '⚡ MULAI!';
          if (!arenaBanner || arenaBanner.text !== wantedText) {
            arenaBanner = { ok: null, text: wantedText };
            emitArenaHud(true);
          }
          if (arenaTimer <= 0) {
            arenaPhase = 'active';
            arenaTimer = aMode === 'menara' ? 10 : aMode === 'jembatan' ? 12 : 0;
            setArenaBannerMsg(true, aMode === 'lari' ? '🏃 LARI!' : '⚡ MULAI!', 0.9);
            audioEngine.playJump();
          }
        } else if (aMode === 'lari' && playing && arenaPhase !== 'finished') {
          const laneX = [-4.5, -1.5, 1.5, 4.5];
          if (arenaShieldTimer > 0) arenaShieldTimer = Math.max(0, arenaShieldTimer - dt);
          if (arenaMagnetTimer > 0) arenaMagnetTimer = Math.max(0, arenaMagnetTimer - dt);
          if (arenaBoostTimer > 0) arenaBoostTimer = Math.max(0, arenaBoostTimer - dt);
          if (arenaStumbleTimer > 0) arenaStumbleTimer = Math.max(0, arenaStumbleTimer - dt);

          const curGate = arenaGates[Math.min(arenaRoundIdx, arenaGates.length - 1)];
          arenaActiveChoice =
            curGate && curGate.optCount === 2 ? (arenaLane < 2 ? 0 : 1) : arenaLane;

          // Smooth lane slide + vertical jump physics
          playerPos.x = THREE.MathUtils.damp(playerPos.x, laneX[arenaLane], 14, dt);
          if (jumpQueued && onGround) {
            playerVelY = 11.4;
            onGround = false;
            audioEngine.playJump();
          }
          jumpQueued = false;
          playerVelY -= 30 * dt;
          playerPos.y += playerVelY * dt;
          if (playerPos.y <= 0) {
            playerPos.y = 0;
            playerVelY = 0;
            onGround = true;
          }

          // Continuous forward run
          const runSpeed =
            arenaStumbleTimer > 0 ? 5.5 : arenaBoostTimer > 0 ? 15.8 : 11.4;
          playerPos.z -= runSpeed * dt;
          moveSpeed = arenaBoostTimer > 0 ? 1.7 : 1.25;

          // Chaser entity galloping offset behind-left so player avatar stays 100% clear!
          if (arenaChaser) {
            arenaChaser.position.set(
              THREE.MathUtils.damp(arenaChaser.position.x, playerPos.x * 0.65 - 2.35, 6, dt),
              Math.abs(Math.sin(elapsed * 9)) * 0.22,
              playerPos.z + arenaChaserDist
            );
          }

          // Stars pickup (magnet widens pull radius!)
          arenaStars.forEach((st) => {
            if (st.taken) return;
            st.mesh.rotation.y += dt * 3.5;
            if (arenaMagnetTimer > 0 && Math.abs(playerPos.z - st.z) < 7.5) {
              st.mesh.position.x = THREE.MathUtils.damp(st.mesh.position.x, playerPos.x, 12, dt);
              st.mesh.position.z = THREE.MathUtils.damp(st.mesh.position.z, playerPos.z, 12, dt);
            }
            if (
              Math.hypot(playerPos.x - st.mesh.position.x, playerPos.z - st.mesh.position.z) < 1.65
            ) {
              st.taken = true;
              st.mesh.visible = false;
              arenaBonusStars += arenaBoostTimer > 0 ? 2 : 1;
              audioEngine.playCoin();
              propsRef.current.onArenaCollectStar?.();
            }
          });

          // Power-up Orbs
          arenaPowerups.forEach((pw) => {
            if (pw.taken) return;
            pw.mesh.rotation.y += dt * 2.5;
            if (Math.abs(playerPos.z - pw.z) < 1.4 && Math.abs(playerPos.x - laneX[pw.lane]) < 1.35) {
              pw.taken = true;
              pw.mesh.visible = false;
              audioEngine.playCoin();
              if (pw.kind === 'shield') {
                arenaShieldTimer = 12;
                setArenaBannerMsg(true, '🛡️ Perisai Aktif!');
              } else if (pw.kind === 'magnet') {
                arenaMagnetTimer = 9;
                setArenaBannerMsg(true, '🧲 Magnet Bintang!');
              } else {
                arenaBoostTimer = 5;
                setArenaBannerMsg(true, '⚡ Buraq Boost!');
              }
            }
          });

          // Physical 3D Obstacles (must dodge or jump over!)
          arenaObstacles.forEach((obs) => {
            if (obs.hit) return;
            if (
              Math.abs(playerPos.z - obs.z) < 0.95 &&
              Math.abs(playerPos.x - laneX[obs.lane]) < 1.2 &&
              playerPos.y < 0.95
            ) {
              obs.hit = true;
              obs.mesh.visible = false;
              if (arenaShieldTimer > 0) {
                arenaShieldTimer = 0;
                audioEngine.playJump();
                setArenaBannerMsg(true, '🛡️ Perisai Menahan Rintangan!');
              } else {
                audioEngine.playWrong();
                arenaStumbleTimer = 0.85;
                arenaChaserDist = Math.max(1.2, arenaChaserDist - 2.4);
                setArenaBannerMsg(false, '💥 Awas Batu! Pengejar Mendekat!');
              }
            }
          });

          // Physical Answer Gate check
          if (curGate && !curGate.passed && playerPos.z <= curGate.z) {
            curGate.passed = true;
            const q = arenaRoundQuestions[curGate.qIndex % arenaRoundQuestions.length];
            const pickedOpt = curGate.optCount === 2 ? (arenaLane < 2 ? 0 : 1) : arenaLane;
            const ok = pickedOpt < curGate.optCount && pickedOpt === q.jawab;

            if (ok) {
              arenaScore++;
              arenaChaserDist = Math.min(12.5, arenaChaserDist + 2.2);
              audioEngine.playCorrect();
              setArenaBannerMsg(true, '✅ Tepat! Pengejar Menjauh!', 1.5);
            } else {
              audioEngine.playWrong();
              arenaStumbleTimer = 0.85;
              arenaChaserDist = Math.max(0.8, arenaChaserDist - 3.2);
              const ansLabel =
                q.opsi && q.jawab != null
                  ? q.opsi.length === 2
                    ? q.opsi[q.jawab]
                    : String.fromCharCode(65 + q.jawab)
                  : '';
              setArenaBannerMsg(false, `❌ Jawaban Benar: ${ansLabel}`, 1.7);
            }

            arenaRoundIdx++;
            if (arenaRoundIdx >= arenaTotalRounds) {
              setArenaBannerMsg(true, '🏆 GARIS FINISH!', 2.0);
              window.setTimeout(finishArenaNow, 1100);
              arenaPhase = 'locked';
            }
          }
          emitArenaHud();
        } else if (aMode === 'menara' && playing && arenaPhase !== 'finished') {
          if (arenaCrownMesh) arenaCrownMesh.rotation.y += dt * 1.4;
          const activeTier = arenaTiers[arenaTierIdx];

          // Animate dropping wrong tiles slowly so players clearly see which floor collapsed
          arenaTiers.forEach((tierObj) => {
            tierObj.tiles.forEach((tl) => {
              const targetY = tl.drop ? tl.baseY - 22 : tl.baseY;
              if (Math.abs(tl.curY - targetY) > 0.02) {
                tl.curY += (targetY - tl.curY) * Math.min(1, dt * (tl.drop ? 2.2 : 8));
                tl.mesh.position.y = tl.curY;
                tl.badge.position.y = tl.curY + 1.5;
              }
            });
          });

          if (arenaFly) {
            arenaFly.t += dt;
            const u = Math.min(1, arenaFly.t / arenaFly.dur);
            playerPos.x = THREE.MathUtils.lerp(arenaFly.x0, arenaFly.x1, u);
            playerPos.z = THREE.MathUtils.lerp(arenaFly.z0, arenaFly.z1, u);
            playerPos.y =
              THREE.MathUtils.lerp(arenaFly.y0, arenaFly.y1, u) +
              Math.sin(u * Math.PI) * (arenaFly.up ? 7.5 : 2.5);
            if (u >= 1) {
              arenaTierIdx = arenaFly.nextTier;
              playerPos.set(0, arenaTiers[arenaTierIdx].y + 0.15, arenaTiers[arenaTierIdx].z + 11.2);
              arenaFly = null;
            }
          } else if (arenaPhase === 'active') {
            let ix =
              (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) -
              (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0) +
              joyX;
            let iz =
              (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0) -
              (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) +
              joyY;
            const len = Math.hypot(ix, iz);
            if (len > 0.05) {
              ix /= Math.max(1, len);
              iz /= Math.max(1, len);
              const dirX = ix * Math.cos(camYaw) + iz * Math.sin(camYaw);
              const dirZ = -ix * Math.sin(camYaw) + iz * Math.cos(camYaw);
              playerPos.x = THREE.MathUtils.clamp(playerPos.x + dirX * 11.5 * dt, -11.8, 11.8);
              playerPos.z = THREE.MathUtils.clamp(
                playerPos.z + dirZ * 11.5 * dt,
                activeTier.z - 11.8,
                activeTier.z + 11.8
              );
              playerYaw = Math.atan2(dirX, dirZ);
              moveSpeed = 1.05;
            }
            if (jumpQueued && onGround) {
              playerVelY = 10.5;
              onGround = false;
              audioEngine.playJump();
            }
            jumpQueued = false;
            playerVelY -= 28 * dt;
            playerPos.y += playerVelY * dt;
            if (playerPos.y <= activeTier.y + 0.1) {
              playerPos.y = activeTier.y + 0.1;
              playerVelY = 0;
              onGround = true;
            }

            // Detect tile under player
            const relX = playerPos.x;
            const relZ = playerPos.z - activeTier.z;
            let standingSlot: number | null = null;
            activeTier.tiles.forEach((tl) => {
              if (!tl.mesh.visible || tl.drop) return;
              const mat = tl.mesh.material as THREE.MeshLambertMaterial;
              const inside =
                Math.abs(relX - tl.x) <= tl.w / 2 && Math.abs(relZ - tl.z) <= tl.d / 2;
              if (inside) {
                standingSlot = tl.slot;
                mat.emissive.set('#444444');
              } else {
                mat.emissive.set('#000000');
              }
            });
            arenaActiveChoice = standingSlot;

            arenaTimer -= dt;
            if (arenaTimer <= 0) {
              // Phase 1 of Lock: Flash wrong tiles bright red & right tile emerald for 0.8s BEFORE dropping!
              arenaPhase = 'locked';
              arenaTimer = 2.6;
              arenaRevealTimer = 0.8;
              const q = arenaRoundQuestions[arenaRoundIdx % arenaRoundQuestions.length];
              arenaMenaraCorrectSlot = q.jawab ?? 0;
              const ok = standingSlot !== null && standingSlot === arenaMenaraCorrectSlot;

              activeTier.tiles.forEach((tl) => {
                if (!tl.mesh.visible) return;
                const mat = tl.mesh.material as THREE.MeshLambertMaterial;
                if (tl.slot === arenaMenaraCorrectSlot) {
                  mat.color.set('#22c55e');
                  mat.emissive.set('#15803d');
                } else {
                  mat.color.set('#991b1b');
                  mat.emissive.set('#dc2626');
                }
              });

              const rightLabel =
                q.opsi && q.jawab != null
                  ? q.opsi.length === 2
                    ? q.opsi[q.jawab]
                    : `${String.fromCharCode(65 + q.jawab)} (${q.opsi[q.jawab]})`
                  : '';

              if (ok) {
                arenaScore++;
                audioEngine.playCorrect();
                setArenaBannerMsg(
                  true,
                  `✅ Benar! ${q.bahas ? q.bahas : ''}`,
                  2.5
                );
              } else {
                audioEngine.playWrong();
                setArenaBannerMsg(
                  false,
                  `❌ Salah! Ubin Benar: ${rightLabel}`,
                  2.5
                );
              }
              emitArenaHud(true);
            }
          } else if (arenaPhase === 'locked') {
            if (arenaRevealTimer > 0) {
              arenaRevealTimer -= dt;
              if (arenaRevealTimer <= 0) {
                // Now drop wrong tiles AND fly player up/down!
                activeTier.tiles.forEach((tl) => {
                  if (tl.mesh.visible && tl.slot !== arenaMenaraCorrectSlot) {
                    tl.drop = true;
                  }
                });
                const wasRight = arenaActiveChoice !== null && arenaActiveChoice === arenaMenaraCorrectSlot;
                if (wasRight && arenaTierIdx < 3) {
                  const nextT = arenaTierIdx + 1;
                  arenaFly = {
                    t: 0,
                    dur: 1.0,
                    x0: playerPos.x,
                    y0: playerPos.y,
                    z0: playerPos.z,
                    x1: 0,
                    y1: arenaTiers[nextT].y + 0.15,
                    z1: arenaTiers[nextT].z + 11.2,
                    up: true,
                    nextTier: nextT,
                  };
                } else if (!wasRight && arenaTierIdx > 0) {
                  const prevT = arenaTierIdx - 1;
                  arenaFly = {
                    t: 0,
                    dur: 0.9,
                    x0: playerPos.x,
                    y0: playerPos.y,
                    z0: playerPos.z,
                    x1: 0,
                    y1: arenaTiers[prevT].y + 0.15,
                    z1: arenaTiers[prevT].z + 11.2,
                    up: false,
                    nextTier: prevT,
                  };
                }
              }
            }
            arenaTimer -= dt;
            if (arenaTimer <= 0 && !arenaFly) {
              arenaRoundIdx++;
              if (arenaRoundIdx >= arenaTotalRounds) {
                finishArenaNow();
              } else {
                const nextQ = arenaRoundQuestions[arenaRoundIdx % arenaRoundQuestions.length];
                arenaTiers.forEach((t) => configureTierTilesForQuestion(t.tiles, nextQ));
                arenaPhase = 'active';
                arenaTimer = 10;
                arenaActiveChoice = null;
                emitArenaHud(true);
              }
            }
          }
          emitArenaHud();
        } else if (aMode === 'jembatan' && playing && arenaPhase !== 'finished') {
          const curIsl = arenaIslands[Math.min(arenaRoundIdx, arenaIslands.length - 1)];

          // Animate falling tiles + extending bridges
          arenaIslands.forEach((isl) => {
            isl.tiles.forEach((tl) => {
              const targetY = tl.drop ? -14 : tl.baseY;
              if (Math.abs(tl.curY - targetY) > 0.02) {
                tl.curY += (targetY - tl.curY) * Math.min(1, dt * (tl.drop ? 4.5 : 8));
                tl.mesh.position.y = tl.curY;
                tl.badge.position.y = tl.curY + 1.5;
              }
            });
            if (isl.solved && isl.bridge && isl.bridgeProgress < 1) {
              isl.bridge.visible = true;
              isl.bridgeProgress = Math.min(1, isl.bridgeProgress + dt * 1.8);
              isl.bridge.scale.z = Math.max(0.01, isl.bridgeProgress);
            }
          });

          // Movement across islands & bridges
          let ix =
            (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) -
            (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0) +
            joyX;
          let iz =
            (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0) -
            (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) +
            joyY;
          const len = Math.hypot(ix, iz);
          if (len > 0.05) {
            ix /= Math.max(1, len);
            iz /= Math.max(1, len);
            const dirX = ix * Math.cos(camYaw) + iz * Math.sin(camYaw);
            const dirZ = -ix * Math.sin(camYaw) + iz * Math.cos(camYaw);
            playerPos.x += dirX * 9.5 * dt;
            playerPos.z += dirZ * 9.5 * dt;
            playerYaw = Math.atan2(dirX, dirZ);
            moveSpeed = 1.0;
          }

          if (jumpQueued && onGround) {
            playerVelY = 10.2;
            onGround = false;
            audioEngine.playJump();
          }
          jumpQueued = false;

          // Determine if player is supported by any stepped island OR active extended bridge!
          let floorHeight: number | null = null;
          for (const isl of arenaIslands) {
            if (Math.abs(playerPos.x) <= 7.8 && Math.abs(playerPos.z - isl.z) <= 6.5) {
              floorHeight = isl.y + 0.2;
            }
            if (
              isl.solved &&
              isl.bridgeProgress > 0.85 &&
              Math.abs(playerPos.x) <= 2.1 &&
              playerPos.z <= isl.z - 6.0 &&
              playerPos.z >= isl.z - 19.2
            ) {
              const frac = Math.min(1, Math.max(0, (isl.z - 6.4 - playerPos.z) / 12.4));
              floorHeight = isl.y + 0.2 + frac * 1.2;
            }
          }

          playerVelY -= 28 * dt;
          playerPos.y += playerVelY * dt;
          if (floorHeight !== null && playerPos.y <= floorHeight) {
            playerPos.y = floorHeight;
            playerVelY = 0;
            onGround = true;
          } else if (floorHeight === null) {
            onGround = false;
          }

          // Fall into sea -> Splash & safe respawn on current island
          if (playerPos.y < curIsl.y - 5.5) {
            audioEngine.playWrong();
            playerPos.set(0, curIsl.y + 0.3, curIsl.z + 4.0);
            playerVelY = 0;
            onGround = true;
            arenaHoldTimer = 0;
            arenaHoldSlot = null;
            setArenaBannerMsg(false, '💦 Byuur! Kembali ke tepi pulau!', 1.5);
          }

          if (arenaPhase === 'active' && !curIsl.solved) {
            const relZ = playerPos.z - curIsl.z;
            let onSlot: number | null = null;
            curIsl.tiles.forEach((tl) => {
              if (!tl.mesh.visible || tl.drop) return;
              const mat = tl.mesh.material as THREE.MeshLambertMaterial;
              const inside =
                Math.abs(playerPos.x - tl.x) <= tl.w / 2 && Math.abs(relZ - tl.z) <= tl.d / 2;
              if (inside) {
                onSlot = tl.slot;
                mat.emissive.set('#444444');
              } else {
                mat.emissive.set('#000000');
              }
            });
            arenaActiveChoice = onSlot;

            if (onSlot !== null) {
              if (arenaHoldSlot === onSlot) {
                arenaHoldTimer += dt;
              } else {
                arenaHoldSlot = onSlot;
                arenaHoldTimer = 0;
              }
            } else {
              arenaHoldSlot = null;
              arenaHoldTimer = 0;
            }

            arenaTimer -= dt;
            const committed = arenaHoldTimer >= 0.95;
            const timedOut = arenaTimer <= 0;

            if (committed || timedOut) {
              const q = arenaRoundQuestions[arenaRoundIdx % arenaRoundQuestions.length];
              const ok = onSlot !== null && onSlot === q.jawab;

              if (ok) {
                arenaScore++;
                curIsl.solved = true;
                arenaPhase = 'crossing';
                arenaHoldTimer = 0;
                arenaHoldSlot = null;
                audioEngine.playCorrect();
                setArenaBannerMsg(true, '🌉 Jembatan Terbuka! Seberangi ke pulau depan!', 2.2);
                emitArenaHud(true);
              } else if (committed && onSlot !== null) {
                // Wrong tile collapses!
                const wrongTile = curIsl.tiles[onSlot];
                if (wrongTile) wrongTile.drop = true;
                arenaHoldTimer = 0;
                arenaHoldSlot = null;
                audioEngine.playWrong();
                setArenaBannerMsg(false, '❌ Ubin Retak! Cari pilihan yang benar!', 1.4);
                emitArenaHud(true);
              } else if (timedOut) {
                // Timeout: highlight correct answer & open rescue bridge so player keeps moving
                curIsl.tiles.forEach((tl) => {
                  if (tl.slot !== q.jawab) tl.drop = true;
                  else (tl.mesh.material as THREE.MeshLambertMaterial).emissive.set('#166534');
                });
                curIsl.solved = true;
                arenaPhase = 'crossing';
                audioEngine.playWrong();
                setArenaBannerMsg(false, '⏰ Waktu Habis! Seberangi jembatan ke pulau depan.', 2.0);
                emitArenaHud(true);
              }
            }
          } else if (arenaPhase === 'crossing') {
            const nextIsl = arenaIslands[arenaRoundIdx + 1];
            if (nextIsl && playerPos.z <= nextIsl.z + 5.2 && playerPos.y >= nextIsl.y - 0.8) {
              arenaRoundIdx++;
              if (arenaRoundIdx >= arenaTotalRounds) {
                setArenaBannerMsg(true, '🏆 SELAMAT! SAMPAI FINISH!', 2.0);
                window.setTimeout(finishArenaNow, 1000);
                arenaPhase = 'locked';
              } else {
                arenaPhase = 'active';
                arenaTimer = 12;
                arenaHoldTimer = 0;
                arenaHoldSlot = null;
                arenaActiveChoice = null;
                emitArenaHud(true);
              }
            }
          }
          emitArenaHud();
        }
      } else if (playing && !landing) {
        let ix =
          (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) -
          (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0) +
          joyX;
        let iz =
          (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0) -
          (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) +
          joyY;

        const len = Math.hypot(ix, iz);
        const sprinting = keys['ShiftLeft'] || keys['ShiftRight'];
        const baseSpeed = sprinting ? 13.5 : 8.8;

        if (len > 0.05) {
          ix /= Math.max(1, len);
          iz /= Math.max(1, len);
          const dirX = ix * Math.cos(camYaw) + iz * Math.sin(camYaw);
          const dirZ = -ix * Math.sin(camYaw) + iz * Math.cos(camYaw);
          const [rx, rz] = resolveCollisions(
            playerPos.x + dirX * baseSpeed * dt,
            playerPos.z + dirZ * baseSpeed * dt
          );
          playerPos.x = rx;
          playerPos.z = rz;
          playerYaw = Math.atan2(dirX, dirZ);
          moveSpeed = sprinting ? 1.45 : 1.0;
        }

        if (jumpQueued) {
          if (wDef.swim) {
            playerVelY = wDef.jumpVelocity;
            onGround = false;
            audioEngine.playJump();
          } else if (onGround) {
            playerVelY = wDef.jumpVelocity;
            onGround = false;
            audioEngine.playJump();
          }
        }
        jumpQueued = false;

        playerVelY -= wDef.gravity * dt;
        playerPos.y += playerVelY * dt;
        const groundY =
          wId === 'madinah' &&
          madinahSidewalkCoords.some(
            ([sx, sz]) => Math.abs(playerPos.x - sx) < 15 && Math.abs(playerPos.z - sz) < 15
          )
            ? 0.3
            : 0;
        if (playerPos.y <= groundY) {
          playerPos.y = groundY;
          playerVelY = 0;
          onGround = true;
        }
        if (wDef.swim && playerPos.y > 14) {
          playerPos.y = 14;
          playerVelY = 0;
        }

        bookPickups.forEach((bk) => {
          if (bk.collected) return;
          const dist = Math.hypot(playerPos.x - bk.x, playerPos.z - bk.z);
          if (dist < 2.3) {
            bk.collected = true;
            bk.opening = 1.05;
            audioEngine.playChestOpen();
            particleBurst.spawnBurst(bk.x, 1.1, bk.z, '#fbbf24', 18);
            propsRef.current.onCollectBook(bk.id);
          }
        });

        let bestTarget: InteractTarget | null = null;
        let bestDist = Infinity;
        for (const t of interactTargets) {
          const dDist = Math.hypot(playerPos.x - t.x, playerPos.z - t.z);
          if (dDist < t.radius && dDist < bestDist) {
            bestDist = dDist;
            bestTarget = t;
          }
        }
        const nextHint: InteractableHint | null = bestTarget
          ? {
              kind: bestTarget.kind,
              id: bestTarget.id,
              label: bestTarget.label,
              sublabel: bestTarget.sublabel,
              targetWorld: bestTarget.targetWorld,
            }
          : null;
        if (nextHint?.id !== currentHint?.id) {
          currentHint = nextHint;
          propsRef.current.onInteractHintChange(nextHint);
        }
      }

      if (propsRef.current.onPlayerPoseUpdate && !landing && (!aMode || aMode === 'detektif')) {
        poseEmitTimer += dt;
        if (poseEmitTimer >= 0.1) {
          poseEmitTimer = 0;
          propsRef.current.onPlayerPoseUpdate({
            x: playerPos.x,
            y: playerPos.y,
            z: playerPos.z,
            yaw: aMode === 'detektif' ? camYaw : playerYaw,
            moving: moveSpeed > 0.05,
            swimming: Boolean(wDef.swim),
          });
        }
      }

      if (playerRefs) {
        playerRefs.group.visible = !landing;
        playerRefs.group.position.copy(playerPos);
        playerRefs.group.rotation.y = playerYaw;
        if (moveSpeed > 0.05 && (onGround || wDef.swim)) {
          walkPhase += dt * 10 * moveSpeed;
          const stepHalf = Math.floor(walkPhase / Math.PI);
          if (stepHalf !== prevStepHalf) {
            prevStepHalf = stepHalf;
            if (!aMode) {
              const surf = wDef.swim
                ? 'water'
                : wId === 'hijrah'
                ? 'sand'
                : wId === 'falak'
                ? 'space'
                : wId === 'madinah' && (Math.abs(playerPos.x) < 16 || Math.abs(playerPos.z) < 16)
                ? 'stone'
                : 'grass';
              audioEngine.playFootstep(surf);
            }
          }
          const swing = Math.sin(walkPhase) * 0.65;
          playerRefs.leftLeg.rotation.x = swing;
          playerRefs.rightLeg.rotation.x = -swing;
          playerRefs.leftArm.rotation.x = -swing * 0.7;
          playerRefs.rightArm.rotation.x = swing * 0.7;
        } else if (!onGround) {
          playerRefs.leftLeg.rotation.x = 0.35;
          playerRefs.rightLeg.rotation.x = -0.35;
          playerRefs.leftArm.rotation.x = -0.85;
          playerRefs.rightArm.rotation.x = -0.85;
        } else {
          playerRefs.leftLeg.rotation.x = THREE.MathUtils.damp(playerRefs.leftLeg.rotation.x, 0, 10, dt);
          playerRefs.rightLeg.rotation.x = THREE.MathUtils.damp(playerRefs.rightLeg.rotation.x, 0, 10, dt);
          playerRefs.leftArm.rotation.x = THREE.MathUtils.damp(playerRefs.leftArm.rotation.x, 0, 10, dt);
          playerRefs.rightArm.rotation.x = THREE.MathUtils.damp(playerRefs.rightArm.rotation.x, 0, 10, dt);
        }

        // Local Emote Bubble above Player Head
        const locEm = propsRef.current.localEmote;
        const activeText = locEm && locEm.expiresAt > Date.now() ? locEm.text : '';
        if (activeText !== lastLocalEmoteText) {
          if (localEmoteSprite) {
            playerRefs.group.remove(localEmoteSprite);
            localEmoteSprite.material.map?.dispose();
            localEmoteSprite.material.dispose();
            localEmoteSprite = null;
          }
          lastLocalEmoteText = activeText;
          if (activeText) {
            localEmoteSprite = createEmoteBubbleSprite(activeText);
            localEmoteSprite.position.set(0, 3.35, 0);
            playerRefs.group.add(localEmoteSprite);
          }
        }
      }

      // Active 3D Pet Companion Smooth Follow
      if (petRefs) {
        petRefs.group.visible = !landing && !aMode;
        if (petRefs.group.visible) {
          const targetPetX = playerPos.x - Math.sin(playerYaw) * 1.45 + Math.cos(playerYaw) * 1.1;
          const targetPetZ = playerPos.z - Math.cos(playerYaw) * 1.45 - Math.sin(playerYaw) * 1.1;
          const dxp = targetPetX - petPos.x;
          const dzp = targetPetZ - petPos.z;
          const petMoving = Math.hypot(dxp, dzp) > 0.25;
          petPos.x = THREE.MathUtils.damp(petPos.x, targetPetX, 5.5, dt);
          petPos.z = THREE.MathUtils.damp(petPos.z, targetPetZ, 5.5, dt);
          petPos.y = THREE.MathUtils.damp(petPos.y, playerPos.y, 6, dt);
          if (petMoving) {
            const desiredYaw = Math.atan2(dxp, dzp);
            petYaw = desiredYaw;
          } else {
            petYaw = playerYaw;
          }
          petRefs.group.position.copy(petPos);
          petRefs.group.rotation.y = petYaw;
          animatePetCompanion(petRefs, elapsed, petMoving);
        }
      }

      // Remote Multiplayer Classmates Sync & Smooth Interpolation
      const showPeers = !landing && !aMode;
      peersGroup.visible = showPeers;
      if (showPeers) {
        const curZone = propsRef.current.zoneId;
        const visiblePeers = propsRef.current.remotePeers.filter(
          (rp) => rp.worldId === wId && (!rp.zoneId || !curZone || rp.zoneId === curZone)
        );
        const activeIds = new Set(visiblePeers.map((p) => p.studentId));

        for (const [sid, vis] of remotePeerMap.entries()) {
          if (!activeIds.has(sid)) {
            peersGroup.remove(vis.refs.group);
            disposeObject3D(vis.refs.group);
            if (vis.petRefs) {
              peersGroup.remove(vis.petRefs.group);
              disposeObject3D(vis.petRefs.group);
            }
            remotePeerMap.delete(sid);
          }
        }

        visiblePeers.forEach((rp) => {
          let vis = remotePeerMap.get(rp.studentId);
          const avKey = JSON.stringify(rp.avatar);
          if (!vis || vis.avatarKey !== avKey) {
            if (vis) {
              peersGroup.remove(vis.refs.group);
              disposeObject3D(vis.refs.group);
              if (vis.petRefs) {
                peersGroup.remove(vis.petRefs.group);
                disposeObject3D(vis.petRefs.group);
              }
            }
            const refs = buildAvatarGroup(rp.avatar, true);
            const tag = createFloatingLabelSprite(
              `👥 ${rp.name}`,
              `Lv.${rp.level}`,
              '#38bdf8',
              2.9,
              0.95
            );
            tag.position.set(0, 2.75, 0);
            refs.group.add(tag);
            refs.group.position.set(rp.x, rp.y, rp.z);
            peersGroup.add(refs.group);

            const pRefs = buildPetCompanion(rp.activePet);
            if (pRefs) {
              pRefs.group.position.set(rp.x - 1.2, rp.y, rp.z + 1.1);
              peersGroup.add(pRefs.group);
            }
            vis = {
              refs,
              petRefs: pRefs,
              pos: new THREE.Vector3(rp.x, rp.y, rp.z),
              targetPos: new THREE.Vector3(rp.x, rp.y, rp.z),
              yaw: rp.yaw,
              targetYaw: rp.yaw,
              moving: rp.moving,
              swimming: rp.swimming,
              walkPhase: 0,
              emoteSprite: null,
              lastEmoteText: '',
              petId: rp.activePet,
              avatarKey: avKey,
            };
            remotePeerMap.set(rp.studentId, vis);
          } else {
            vis.targetPos.set(rp.x, rp.y, rp.z);
            vis.targetYaw = rp.yaw;
            vis.moving = rp.moving;
            vis.swimming = rp.swimming;
            if (vis.petId !== rp.activePet) {
              if (vis.petRefs) {
                peersGroup.remove(vis.petRefs.group);
                disposeObject3D(vis.petRefs.group);
              }
              vis.petId = rp.activePet;
              vis.petRefs = buildPetCompanion(rp.activePet);
              if (vis.petRefs) {
                vis.petRefs.group.position.copy(vis.pos);
                peersGroup.add(vis.petRefs.group);
              }
            }
          }

          vis.pos.x = THREE.MathUtils.damp(vis.pos.x, vis.targetPos.x, 10, dt);
          vis.pos.y = THREE.MathUtils.damp(vis.pos.y, vis.targetPos.y, 10, dt);
          vis.pos.z = THREE.MathUtils.damp(vis.pos.z, vis.targetPos.z, 10, dt);
          vis.refs.group.position.copy(vis.pos);
          vis.refs.group.rotation.y = vis.targetYaw;

          if (vis.moving) {
            vis.walkPhase += dt * 10;
            const sw = Math.sin(vis.walkPhase) * 0.65;
            vis.refs.leftLeg.rotation.x = sw;
            vis.refs.rightLeg.rotation.x = -sw;
            vis.refs.leftArm.rotation.x = -sw * 0.7;
            vis.refs.rightArm.rotation.x = sw * 0.7;
          } else {
            vis.refs.leftLeg.rotation.x = THREE.MathUtils.damp(vis.refs.leftLeg.rotation.x, 0, 10, dt);
            vis.refs.rightLeg.rotation.x = THREE.MathUtils.damp(vis.refs.rightLeg.rotation.x, 0, 10, dt);
            vis.refs.leftArm.rotation.x = THREE.MathUtils.damp(vis.refs.leftArm.rotation.x, 0, 10, dt);
            vis.refs.rightArm.rotation.x = THREE.MathUtils.damp(vis.refs.rightArm.rotation.x, 0, 10, dt);
          }

          if (vis.petRefs) {
            const ptx = vis.pos.x - Math.sin(vis.targetYaw) * 1.4 + Math.cos(vis.targetYaw) * 1.0;
            const ptz = vis.pos.z - Math.cos(vis.targetYaw) * 1.4 - Math.sin(vis.targetYaw) * 1.0;
            vis.petRefs.group.position.set(
              THREE.MathUtils.damp(vis.petRefs.group.position.x, ptx, 6, dt),
              THREE.MathUtils.damp(vis.petRefs.group.position.y, vis.pos.y, 6, dt),
              THREE.MathUtils.damp(vis.petRefs.group.position.z, ptz, 6, dt)
            );
            vis.petRefs.group.rotation.y = vis.targetYaw;
            animatePetCompanion(vis.petRefs, elapsed, vis.moving);
          }

          const emText =
            rp.emote && rp.emote.expiresAt > Date.now() ? rp.emote.text : '';
          if (emText !== vis.lastEmoteText) {
            if (vis.emoteSprite) {
              vis.refs.group.remove(vis.emoteSprite);
              vis.emoteSprite.material.map?.dispose();
              vis.emoteSprite.material.dispose();
              vis.emoteSprite = null;
            }
            vis.lastEmoteText = emText;
            if (emText) {
              vis.emoteSprite = createEmoteBubbleSprite(emText);
              vis.emoteSprite.position.set(0, 3.65, 0);
              vis.refs.group.add(vis.emoteSprite);
            }
          }
        });
      }

      // Camera Framing: Wide Aerial Orbit on Landing vs Responsive 3rd-Person on Explore
      if (landing && !aMode) {
        const orbitAng = elapsed * 0.11;
        _vec3.set(Math.sin(orbitAng) * 96, 44, Math.cos(orbitAng) * 96);
        _camTarget.set(0, 4, 0);
        const k = 1 - Math.pow(0.2, dt);
        camPos.lerp(_vec3, k);
        camLook.lerp(_camTarget, k);
        if (scene.fog instanceof THREE.Fog) {
          scene.fog.near = wDef.fogNear + 40;
          scene.fog.far = wDef.fogFar + 110;
        }
      } else if (aMode === 'lari') {
        const isPortrait = camera.aspect < 0.85;
        const targetFov = isPortrait ? 72 : 60;
        if (camera.fov !== targetFov) {
          camera.fov = targetFov;
          camera.updateProjectionMatrix();
        }
        if (isPortrait) {
          _vec3.set(playerPos.x * 0.32 + 1.6, playerPos.y + 6.5, playerPos.z + 11.4);
          _camTarget.set(playerPos.x * 0.15, playerPos.y + 1.0, playerPos.z - 16.5);
        } else {
          _vec3.set(playerPos.x * 0.45 + 3.3, playerPos.y + 5.8, playerPos.z + 9.2);
          _camTarget.set(playerPos.x * 0.2, playerPos.y + 1.4, playerPos.z - 14);
        }
        const k = 1 - Math.pow(0.0008, dt);
        camPos.lerp(_vec3, k);
        camLook.lerp(_camTarget, k);
      } else {
        const isPortraitArena =
          (aMode === 'menara' || aMode === 'jembatan') && camera.aspect < 0.85;
        const targetFov = isPortraitArena ? 70 : 60;
        if (camera.fov !== targetFov) {
          camera.fov = targetFov;
          camera.updateProjectionMatrix();
        }
        const effectiveDist = isPortraitArena ? camDist * 1.25 : camDist;
        const zs = aMode ? 0 : Math.max(0, Math.min(1, (camDist - 13) / 31));
        const smooth = zs * zs * (3 - 2 * zs);
        const pe = camPitch + (Math.max(camPitch, 1.15) - camPitch) * smooth;
        const focusY = playerPos.y + (isPortraitArena ? 1.5 : 2.0);
        const targetZ = playerPos.z - (isPortraitArena ? 1.8 : 0);

        _vec3.set(
          playerPos.x + Math.sin(camYaw) * Math.cos(pe) * effectiveDist,
          Math.max(1.2, focusY + Math.sin(pe) * effectiveDist),
          targetZ + Math.cos(camYaw) * Math.cos(pe) * effectiveDist
        );
        _camTarget.set(playerPos.x, focusY, targetZ);

        const k = 1 - Math.pow(0.0015, dt);
        camPos.lerp(_vec3, k);
        camLook.lerp(_camTarget, k);

        if ((!aMode || aMode === 'detektif' || aMode === 'pasar') && scene.fog instanceof THREE.Fog && !wDef.swim) {
          const fz = Math.max(0, camDist - 13);
          scene.fog.near = wDef.fogNear + fz * 2.6;
          scene.fog.far = wDef.fogFar + fz * 5.5;
        }
      }

      camera.position.copy(camPos);
      camera.lookAt(camLook);

      // Keep skyDome, starsPoints, sunDisc, and sun shadow box aligned
      skyDome.position.copy(camera.position);
      starsPoints.position.copy(camera.position);
      sunDisc.position.set(camera.position.x + 200, camera.position.y + 260, camera.position.z + 120);
      sunDisc.lookAt(camera.position);

      const fc = landing ? _camTarget.set(0, 0, 0) : playerPos;
      keyLight.position.set(fc.x + 40, 70, fc.z + 25);
      keyLight.target.position.set(fc.x, 0, fc.z);

      minimapTick++;
      if (minimapTick % 4 === 0) {
        drawMinimap();
      }

      renderer.render(scene, camera);

      frameId = requestAnimationFrame(tick);
    };

    camera.position.set(0, 38, 82);
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);

      disposeObject3D(worldGroup);
      disposeObject3D(kavlingGroup);
      disposeObject3D(peersGroup);
      disposeObject3D(arenaGroup);
      if (playerRefs) disposeObject3D(playerRefs.group);
      if (petRefs) disposeObject3D(petRefs.group);
      starGeo.dispose();
      (starsPoints.material as THREE.Material).dispose();
      envRT.dispose();
      scene.environment = null;
      renderer.dispose();
      if (dom.parentNode === container) {
        container.removeChild(dom);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 w-full h-full overflow-hidden bg-[#cfeaff]"
    />
  );
};
