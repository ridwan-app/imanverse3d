import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookMarked,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Flag,
  Gamepad2,
  Hammer,
  LogOut,
  Map as MapIcon,
  Menu,
  Pause,
  Settings,
  Users,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  ArenaLiveHud,
  ArenaModeId,
  AvatarConfig,
  ClassroomSession,
  EmoteId,
  GradePhaseId,
  InteractableHint,
  KavlingItemId,
  MoodPresetId,
  NpcDefinition,
  PaiPackage,
  PaiQuestion,
  PeerPlayerState,
  PetId,
  PlayerProgress,
  QuizAttemptRecord,
  WorldId,
  ZoneId,
} from './types/pai';
import { PAI_PACKAGES } from './data/paiCurriculum';
import {
  DETEKTIF_CASES,
  KITAB_LOCATIONS,
  MISSIONS,
  NPCS,
  WORLD_ZONES,
  WORLDS,
  ZONES,
} from './data/wardrobeAndWorldData';
import {
  EMOTES_LIST,
  getLocationGuide,
  MOOD_PRESETS,
  STORY_CHAPTERS,
} from './data/enrichmentData';
import {
  addXpAndCoins,
  decodePackageFromHash,
  DEFAULT_PROGRESS,
  loadCustomPackage,
  loadProgress,
  loadSavedFase,
  saveActiveFase,
  saveCustomPackage,
  saveProgress,
} from './utils/storageAndShare';
import {
  AdminAuthResponse,
  AdminSessionInfo,
  fetchCloudProgressApi,
  fetchCurrentSessionApi,
  joinClassroomApi,
  logoutSessionApi,
  multiplayerClient,
  saveCloudProgressApi,
  StudentSessionInfo,
  syncClassroomProgressApi,
  TeacherSessionInfo,
  UnifiedLoginResponse,
} from './utils/multiplayerClient';
import {
  auth,
  getStudentSessionToken,
  logOut,
  onAuthStateChanged,
  setAuthSessionToken,
  type User,
} from './lib/firebase';
import { audioEngine } from './utils/audioEngine';
import { WorldCanvas3D, WorldCanvasHandle } from './components/WorldCanvas3D';
import { LandingView } from './components/LandingView';
import { WardrobeModal } from './components/WardrobeModal';
import { QuizAndMateriModal } from './components/QuizAndMateriModal';
import { ArenaMiniGameOverlay } from './components/ArenaMiniGameOverlay';
import { TeacherStudioModal } from './components/TeacherStudioModal';
import { KavlingBuilderModal } from './components/KavlingBuilderModal';
import { HikmahAlbumModal } from './components/HikmahAlbumModal';
import { ClassroomModal } from './components/ClassroomModal';
import { AuthRoleModal } from './components/AuthRoleModal';
import { AdminPanelModal } from './components/AdminPanelModal';
import { AvatarPortraitIcon } from './components/AvatarPortraitIcon';
import {
  ArenaSelectorModal,
  MissionsModal,
  NpcDialogModal,
  SettingsModal,
  WorldMapModal,
  ZoneSelectorModal,
} from './components/MissionsAndNpcModals';

type ActiveModal =
  | null
  | 'auth'
  | 'admin'
  | 'wardrobe'
  | 'missions'
  | 'worldmap'
  | 'zoneSelect'
  | 'arenaSelect'
  | 'kavling'
  | 'hikmah'
  | 'classroom'
  | 'teacher'
  | 'settings'
  | 'pause'
  | { type: 'building'; subjectId: string }
  | { type: 'npc'; npcId: string };

const EMPTY_DETEKTIF_CLUES: typeof DETEKTIF_CASES[number]['clues'] = [];
const EMPTY_STRING_ARRAY: string[] = [];

export default function App() {
  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [activeFase, setActiveFase] = useState<GradePhaseId>(() => loadSavedFase());
  const [customPkg, setCustomPkg] = useState<PaiPackage | null>(() => {
    const fromHash = decodePackageFromHash(window.location.hash);
    if (fromHash) {
      saveCustomPackage(fromHash);
      return fromHash;
    }
    return loadCustomPackage();
  });

  const activePackage = useMemo<PaiPackage>(
    () => customPkg || PAI_PACKAGES[activeFase],
    [customPkg, activeFase]
  );

  const [viewMode, setViewMode] = useState<'landing' | 'play'>('landing');
  const [worldId, setWorldId] = useState<WorldId>('madinah');
  const [zoneByWorld, setZoneByWorld] = useState<Partial<Record<WorldId, ZoneId>>>({
    samudra: 'karang',
    falak: 'orbit',
    nusantara: 'pesisir',
    hijrah: 'oasis',
  });
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [interactHint, setInteractHint] = useState<InteractableHint | null>(null);
  const [showMinimap, setShowMinimap] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 900 : true
  );
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  const [arenaMode, setArenaMode] = useState<ArenaModeId | null>(null);
  const [arenaStep, setArenaStep] = useState(0);
  const [arenaLiveHud, setArenaLiveHud] = useState<ArenaLiveHud | null>(null);
  const [arenaTestQuestions, setArenaTestQuestions] = useState<PaiQuestion[] | null>(null);
  const [detektifCaseId, setDetektifCaseId] = useState(DETEKTIF_CASES[0].id);
  const [detektifFoundIds, setDetektifFoundIds] = useState<string[]>([]);
  const [openClueId, setOpenClueId] = useState<string | null>(null);
  const playerPoseRef = useRef<{
    x: number;
    y: number;
    z: number;
    yaw: number;
    moving: boolean;
    swimming: boolean;
  }>({
    x: 0,
    y: 0.25,
    z: -6,
    yaw: 0,
    moving: false,
    swimming: false,
  });
  const [playerPose, setPlayerPose] = useState<{
    x: number;
    y: number;
    z: number;
    yaw: number;
    moving: boolean;
    swimming: boolean;
  }>(playerPoseRef.current);
  const [classroomSession, setClassroomSession] = useState<ClassroomSession | null>(null);
  const [remotePeers, setRemotePeers] = useState<PeerPlayerState[]>([]);
  const [wsConnected, setWsConnected] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [studentSession, setStudentSession] = useState<StudentSessionInfo | null>(null);
  const [teacherSession, setTeacherSession] = useState<TeacherSessionInfo | null>(null);
  const [adminSession, setAdminSession] = useState<AdminSessionInfo | null>(null);
  const [pendingClassCode, setPendingClassCode] = useState<string | undefined>(undefined);
  const [hydratedActorKey, setHydratedActorKey] = useState<string | null>(null);
  const [wardrobeFirstSetup, setWardrobeFirstSetup] = useState(false);
  const pendingClassCodeRef = useRef<string | null>(null);
  const lastSyncedCustomPkgRef = useRef<PaiPackage | null | undefined>(undefined);
  const lastSyncedSnapshotRef = useRef<string>('');
  const latestStateRef = useRef<{
    progress: PlayerProgress;
    activeFase: GradePhaseId;
    customPkg: PaiPackage | null;
  }>({ progress, activeFase, customPkg });
  latestStateRef.current = { progress, activeFase, customPkg };

  const activeActorKey = studentSession
    ? `stu:${studentSession.id}`
    : authUser
    ? `fb:${authUser.uid}`
    : null;

  const [localEmote, setLocalEmote] = useState<{ text: string; expiresAt: number } | null>(null);
  const [showEmoteDrawer, setShowEmoteDrawer] = useState(false);
  const [burstTrigger, setBurstTrigger] = useState<{
    kind: 'level' | 'build' | 'chest';
    seq: number;
  } | null>(null);
  const burstSeqRef = useRef(0);
  const emoteTimerRef = useRef<number | null>(null);

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [showLocationGuide, setShowLocationGuide] = useState(false);
  const [showHudMenu, setShowHudMenu] = useState(false);
  const guideTimerRef = useRef<number | null>(null);
  const hasShownInitialGuideRef = useRef(false);

  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<WorldCanvasHandle | null>(null);

  const joyKnobRef = useRef<HTMLDivElement | null>(null);
  const joyOriginRef = useRef<{ x: number; y: number } | null>(null);

  const triggerBurst = useCallback((kind: 'level' | 'build' | 'chest') => {
    burstSeqRef.current += 1;
    setBurstTrigger({ kind, seq: burstSeqRef.current });
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 3200);
  }, []);

  const dismissLocationGuide = useCallback(() => {
    if (guideTimerRef.current) clearTimeout(guideTimerRef.current);
    setShowLocationGuide(false);
  }, []);

  const openLocationGuide = useCallback((durationMs = 12000) => {
    if (guideTimerRef.current) clearTimeout(guideTimerRef.current);
    setShowLocationGuide(true);
    guideTimerRef.current = window.setTimeout(() => {
      setShowLocationGuide(false);
    }, durationMs);
  }, []);

  const applyClassroomSession = useCallback(
    (session: ClassroomSession) => {
      setClassroomSession(session);
      setProgress((prev) =>
        prev.classroomCode === session.code
          ? prev
          : { ...prev, classroomCode: session.code }
      );
      if (session.customPackage) {
        setCustomPkg(session.customPackage);
        saveCustomPackage(session.customPackage);
      } else {
        setCustomPkg(null);
        saveCustomPackage(null);
        setActiveFase(session.fase);
        saveActiveFase(session.fase);
      }
    },
    []
  );

  useEffect(() => {
    saveProgress(progress);
    audioEngine.setSettings(progress.musicEnabled, progress.sfxEnabled);
  }, [progress]);

  useEffect(() => {
    setIsTouchDevice(
      typeof window !== 'undefined' &&
        ('ontouchstart' in window || navigator.maxTouchPoints > 0)
    );
  }, []);

  useEffect(() => {
    if (viewMode === 'play') {
      audioEngine.startMusic(worldId);
    } else {
      audioEngine.stopMusic();
    }
  }, [viewMode, worldId]);

  // Subscribe to WebSocket multiplayer & classroom package broadcasts
  useEffect(() => {
    multiplayerClient.subscribe({
      onPeersChange: (peers) => setRemotePeers(peers),
      onClassroomUpdate: (cls) => {
        setClassroomSession(cls);
        if (cls.customPackage) {
          setCustomPkg(cls.customPackage);
          saveCustomPackage(cls.customPackage);
        } else {
          setCustomPkg(null);
          saveCustomPackage(null);
          setActiveFase(cls.fase);
          saveActiveFase(cls.fase);
        }
      },
      onConnectionChange: (ok) => setWsConnected(ok),
    });
    return () => {
      multiplayerClient.disconnect();
    };
  }, []);

  const manualAuthActionRef = useRef(false);

  const applyAuthenticatedSession = useCallback(
    async (res: UnifiedLoginResponse, options?: { fromRestore?: boolean }) => {
      if (!res.token || !res.role) return;
      const fromRestore = Boolean(options?.fromRestore);
      if (!fromRestore) {
        manualAuthActionRef.current = true;
      }
      if (auth.currentUser) {
        await logOut().catch(() => {});
      }

      if (res.role === 'admin' && res.admin) {
        setStudentSession(null);
        setTeacherSession(null);
        setClassroomSession(null);
        setHydratedActorKey(null);
        setWardrobeFirstSetup(false);
        setAuthSessionToken(res.token);
        setAdminSession(res.admin);
        setActiveModal(fromRestore ? null : 'admin');
        if (!fromRestore) {
          showToast(`Masuk sebagai ${res.admin.displayName}`);
        }
        return;
      }

      if (res.role === 'guru' && res.teacher) {
        setStudentSession(null);
        setAdminSession(null);
        setHydratedActorKey(null);
        setWardrobeFirstSetup(false);
        setAuthSessionToken(res.token);
        setTeacherSession(res.teacher);
        if (Array.isArray(res.classrooms) && res.classrooms.length > 0) {
          setClassroomSession(res.classrooms[0]);
        } else {
          setClassroomSession(null);
        }
        setActiveModal(fromRestore ? null : 'teacher');
        if (!fromRestore) {
          showToast(`Masuk sebagai ${res.teacher.displayName}`);
        }
        return;
      }

      if (res.role === 'siswa' && res.student) {
        setTeacherSession(null);
        setAdminSession(null);
        setAuthSessionToken(res.token);
        setStudentSession(res.student);
        pendingClassCodeRef.current = null;

        const studentId = `stu-acc-${res.student.id}`;
        const effectiveFase =
          res.activeFase || res.classroom?.fase || latestStateRef.current.activeFase;
        const effectiveCustomPkg =
          res.customPackage ?? res.classroom?.customPackage ?? null;

        const effectiveProgress: PlayerProgress = res.progress
          ? {
              ...DEFAULT_PROGRESS,
              ...res.progress,
              studentId,
              classroomCode: res.student.classroomCode,
              avatar: {
                ...DEFAULT_PROGRESS.avatar,
                ...(res.progress.avatar || {}),
              },
              arenaBest: {
                ...DEFAULT_PROGRESS.arenaBest,
                ...(res.progress.arenaBest || {}),
              },
            }
          : {
              ...DEFAULT_PROGRESS,
              studentId,
              classroomCode: res.student.classroomCode,
              avatar: {
                ...DEFAULT_PROGRESS.avatar,
                name: res.student.displayName.slice(0, 24) || DEFAULT_PROGRESS.avatar.name,
              },
            };

        setProgress(effectiveProgress);
        setActiveFase(effectiveFase);
        saveActiveFase(effectiveFase);
        setCustomPkg(effectiveCustomPkg);
        saveCustomPackage(effectiveCustomPkg);
        if (res.classroom) {
          setClassroomSession(res.classroom);
        }

        lastSyncedCustomPkgRef.current = effectiveCustomPkg;
        lastSyncedSnapshotRef.current = JSON.stringify({
          activeFase: effectiveFase,
          progress: effectiveProgress,
          customPackage: effectiveCustomPkg,
        });

        const needsCharacterSetup = !res.progress;
        if (needsCharacterSetup) {
          setWardrobeFirstSetup(true);
          setActiveModal('wardrobe');
          if (!fromRestore) {
            showToast(`🎓 Selamat datang ${res.student.displayName}! Pilih & atur karaktermu.`);
          }
        } else {
          setWardrobeFirstSetup(false);
          setHydratedActorKey(`stu:${res.student.id}`);
          setActiveModal(null);
          joinClassroomApi(res.student.classroomCode, effectiveProgress)
            .then((joinRes) => {
              if (joinRes.ok && joinRes.classroom) {
                applyClassroomSession(joinRes.classroom);
              }
            })
            .catch(() => {});
          if (!fromRestore) {
            showToast(
              res.classroom?.title
                ? `🎓 Masuk sebagai ${res.student.displayName} · ${res.classroom.title}!`
                : `🎓 Masuk sebagai ${res.student.displayName}!`
            );
          }
        }
      }
    },
    [applyClassroomSession, showToast]
  );

  const handleUnifiedLogin = useCallback(
    async (res: UnifiedLoginResponse) => {
      await applyAuthenticatedSession(res, { fromRestore: false });
    },
    [applyAuthenticatedSession]
  );

  // Restore last signed-in session across page reloads, and capture optional ?kelas=... param
  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams(window.location.search);
    const kelasParam = params.get('kelas')?.trim().toUpperCase();
    if (kelasParam && kelasParam !== 'UMUM') {
      pendingClassCodeRef.current = kelasParam;
      setPendingClassCode(kelasParam);
    }

    fetchCurrentSessionApi()
      .then(async (res) => {
        if (cancelled || manualAuthActionRef.current) return;
        if (res.ok && res.authenticated && res.token && res.role) {
          await applyAuthenticatedSession(res, { fromRestore: true });
        } else if (kelasParam && kelasParam !== 'UMUM' && !window.location.hash.includes('p=')) {
          setActiveModal('auth');
        }
      })
      .catch(() => {
        if (!cancelled && !manualAuthActionRef.current && kelasParam && kelasParam !== 'UMUM' && !window.location.hash.includes('p=')) {
          setActiveModal('auth');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [applyAuthenticatedSession]);

  const handleOpenLogin = useCallback(() => {
    setActiveModal('auth');
  }, []);

  const handleCompleteCharacterSetup = useCallback(() => {
    setWardrobeFirstSetup(false);
    setActiveModal(null);
    if (studentSession) {
      const { progress: curProg, activeFase: curFase, customPkg: curPkg } =
        latestStateRef.current;
      lastSyncedSnapshotRef.current = JSON.stringify({
        activeFase: curFase,
        progress: curProg,
        customPackage: curPkg,
      });
      setHydratedActorKey(`stu:${studentSession.id}`);
      void saveCloudProgressApi({
        activeFase: curFase,
        progress: curProg,
      }).catch(() => {});
      joinClassroomApi(studentSession.classroomCode, curProg)
        .then((joinRes) => {
          if (joinRes.ok && joinRes.classroom) {
            applyClassroomSession(joinRes.classroom);
          }
        })
        .catch(() => {});
      showToast(`✨ Karakter ${curProg.avatar.name} siap! Klik Main Sekarang.`);
    }
  }, [studentSession, applyClassroomSession, showToast]);

  const handleSignOutAccount = useCallback(async () => {
    try {
      manualAuthActionRef.current = true;
      multiplayerClient.disconnect();
      await logoutSessionApi().catch(() => {});
      setAuthSessionToken(null);
      setStudentSession(null);
      setTeacherSession(null);
      setAdminSession(null);
      setClassroomSession(null);
      setHydratedActorKey(null);
      setWardrobeFirstSetup(false);
      setActiveModal((prev) =>
        prev === 'admin' || prev === 'teacher' ? null : prev
      );
      setProgress((prev) => ({ ...prev, classroomCode: null }));
      if (auth.currentUser) {
        await logOut();
      }
      showToast('Keluar dari akun.');
    } catch {
      showToast('Gagal keluar akun.');
    }
  }, [showToast]);

  // Hydrate cloud progress & classroom membership when signed in with Google
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (!user) {
        if (!getStudentSessionToken()) {
          setHydratedActorKey(null);
        }
        return;
      }

      if (getStudentSessionToken()) {
        return;
      }

      const localSnapshot = latestStateRef.current;
      let effectiveProgress = localSnapshot.progress;
      let effectiveFase = localSnapshot.activeFase;
      let effectiveCustomPkg = localSnapshot.customPkg;

      const hasProgressActivity = (p: PlayerProgress) =>
        p.xp > 0 ||
        p.level > 1 ||
        p.history.length > 0 ||
        Object.keys(p.completedBuildings).length > 0 ||
        p.collectedBooks.length > 0;

      try {
        const res = await fetchCloudProgressApi();
        if (res.ok) {
          if (res.progress) {
            const mergedCloud: PlayerProgress = {
              ...DEFAULT_PROGRESS,
              ...res.progress,
              avatar: {
                ...DEFAULT_PROGRESS.avatar,
                ...(res.progress.avatar || {}),
              },
              arenaBest: {
                ...DEFAULT_PROGRESS.arenaBest,
                ...(res.progress.arenaBest || {}),
              },
            };

            if (
              !hasProgressActivity(mergedCloud) &&
              hasProgressActivity(localSnapshot.progress)
            ) {
              effectiveProgress = localSnapshot.progress;
              await saveCloudProgressApi({
                activeFase: effectiveFase,
                progress: effectiveProgress,
                customPackage: effectiveCustomPkg,
              });
            } else {
              effectiveProgress = mergedCloud;
              effectiveFase = res.activeFase || effectiveFase;
              effectiveCustomPkg = res.customPackage ?? null;
              setProgress(effectiveProgress);
              setActiveFase(effectiveFase);
              saveActiveFase(effectiveFase);
              setCustomPkg(effectiveCustomPkg);
              saveCustomPackage(effectiveCustomPkg);
            }
          } else {
            if (
              effectiveProgress.avatar.name === 'Ahmad' &&
              user.displayName
            ) {
              const firstName = user.displayName.trim().split(/\s+/)[0]?.slice(0, 20);
              if (firstName) {
                effectiveProgress = {
                  ...effectiveProgress,
                  avatar: { ...effectiveProgress.avatar, name: firstName },
                };
                setProgress(effectiveProgress);
              }
            }
            await saveCloudProgressApi({
              activeFase: effectiveFase,
              progress: effectiveProgress,
              customPackage: effectiveCustomPkg,
            });
          }
        }
      } catch {
        // Keep local progress if cloud fetch fails temporarily
      } finally {
        lastSyncedCustomPkgRef.current = effectiveCustomPkg;
        lastSyncedSnapshotRef.current = JSON.stringify({
          activeFase: effectiveFase,
          progress: effectiveProgress,
          customPackage: effectiveCustomPkg,
        });
        setHydratedActorKey(`fb:${user.uid}`);
      }

      const targetCode =
        pendingClassCodeRef.current ||
        (effectiveProgress.classroomCode &&
        effectiveProgress.classroomCode !== 'UMUM'
          ? effectiveProgress.classroomCode
          : '');
      if (targetCode) {
        joinClassroomApi(targetCode, effectiveProgress)
          .then((res) => {
            if (res.ok && res.classroom) {
              applyClassroomSession(res.classroom);
              if (pendingClassCodeRef.current) {
                showToast(`🏫 Terhubung ke Kelas ${res.classroom.code}!`);
                pendingClassCodeRef.current = null;
              }
            }
          })
          .catch(() => {});
      }
    });

    return () => unsubscribe();
  }, [applyClassroomSession, showToast]);

  // Debounced sync of progress & activeFase to Cloud SQL (works for both Student accounts and Guru Google accounts)
  useEffect(() => {
    if (!activeActorKey || hydratedActorKey !== activeActorKey) return;

    const snapshot = JSON.stringify({
      activeFase,
      progress,
      customPackage: customPkg,
    });
    if (snapshot === lastSyncedSnapshotRef.current) return;

    const flushSync = () => {
      const customChanged = !studentSession && customPkg !== lastSyncedCustomPkgRef.current;
      lastSyncedSnapshotRef.current = snapshot;
      lastSyncedCustomPkgRef.current = customPkg;
      void saveCloudProgressApi({
        activeFase,
        progress,
        ...(customChanged ? { customPackage: customPkg } : {}),
      }).catch(() => {});
    };

    const timer = window.setTimeout(flushSync, 2000);
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        clearTimeout(timer);
        flushSync();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [progress, activeFase, customPkg, activeActorKey, hydratedActorKey, studentSession]);

  // Connect WebSocket room when exploring a world and a room (classroomCode or UMUM) is selected
  const activeRoomCode = progress.classroomCode;
  const activeZoneIdForEffect = zoneByWorld[worldId];

  useEffect(() => {
    if (viewMode === 'play' && activeRoomCode) {
      multiplayerClient.connect({
        room: activeRoomCode,
        studentId: progress.studentId,
        name: progress.avatar.name,
        avatar: progress.avatar,
        activePet: progress.activePet,
        level: progress.level,
        worldId,
        zoneId: activeZoneIdForEffect,
        x: playerPoseRef.current.x,
        y: playerPoseRef.current.y,
        z: playerPoseRef.current.z,
        yaw: playerPoseRef.current.yaw,
      });
    } else {
      multiplayerClient.disconnect();
    }
    // Re-sync room registration when room, mode, world, or zone changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewMode, activeRoomCode, worldId, activeZoneIdForEffect]);

  const syncClassServer = useCallback((nextProg: PlayerProgress) => {
    if (nextProg.classroomCode && nextProg.classroomCode !== 'UMUM') {
      syncClassroomProgressApi(nextProg.classroomCode, nextProg)
        .then((res) => {
          if (res.ok && res.classroom) {
            setClassroomSession(res.classroom);
          }
        })
        .catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (viewMode !== 'play' || arenaMode) return;
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.code === 'Escape') {
        setActiveModal((prev) => (prev ? null : 'pause'));
      } else if (e.code === 'KeyM') {
        setActiveModal((prev) => (prev === 'missions' ? null : 'missions'));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [viewMode, arenaMode]);

  const handleTriggerInteract = useCallback(
    (hint: InteractableHint) => {
      if (hint.kind === 'building') {
        setActiveModal({ type: 'building', subjectId: hint.id });
      } else if (hint.kind === 'npc') {
        setActiveModal({ type: 'npc', npcId: hint.id });
      } else if (hint.kind === 'wardrobe') {
        setActiveModal('wardrobe');
      } else if (hint.kind === 'mission') {
        setActiveModal('missions');
      } else if (hint.kind === 'zone_dock') {
        setActiveModal('zoneSelect');
      } else if (hint.kind === 'kavling') {
        setActiveModal('kavling');
      } else if (hint.kind === 'clue') {
        setOpenClueId(hint.id);
      } else if (hint.kind === 'portal' && hint.targetWorld) {
        audioEngine.playPortal();
        setWorldId(hint.targetWorld);
        showToast(`${WORLDS[hint.targetWorld].ikon} ${WORLDS[hint.targetWorld].nama}`);
      }
    },
    [showToast]
  );

  const handleCollectBook = useCallback(
    (bookId: string) => {
      const book = KITAB_LOCATIONS.find((b) => b.id === bookId);
      triggerBurst('chest');
      setProgress((prev) => {
        if (prev.collectedBooks.includes(bookId)) return prev;
        const { next, leveledUp } = addXpAndCoins(prev, 25, 20);
        if (leveledUp) {
          audioEngine.playLevelUp();
          triggerBurst('level');
        }
        showToast(
          leveledUp
            ? `⭐ Naik Level ${next.level}! +20 🪙`
            : `📖 ${book?.judul || 'Kitab'} · +20 🪙`
        );
        const updated = {
          ...next,
          collectedBooks: [...next.collectedBooks, bookId],
        };
        syncClassServer(updated);
        return updated;
      });
    },
    [showToast, triggerBurst, syncClassServer]
  );

  const handleUpdateAvatar = (avatar: AvatarConfig) => {
    setProgress((prev) => {
      const updated = { ...prev, avatar };
      syncClassServer(updated);
      return updated;
    });
  };

  const handleBuyAndEquip = (
    itemId: string,
    price: number,
    category: 'outfit' | 'headwear' | 'accessory'
  ) => {
    setProgress((prev) => {
      if (prev.coins < price) return prev;
      return {
        ...prev,
        coins: prev.coins - price,
        ownedItems: Array.from(new Set([...prev.ownedItems, itemId])),
        avatar: { ...prev.avatar, [category]: itemId },
      };
    });
  };

  const handleBuyAndEquipPet = (petId: PetId, price: number) => {
    setProgress((prev) => {
      const alreadyOwned = prev.ownedPets.includes(petId) || price === 0;
      if (!alreadyOwned && prev.coins < price) return prev;
      return {
        ...prev,
        coins: alreadyOwned ? prev.coins : prev.coins - price,
        ownedPets: Array.from(new Set([...prev.ownedPets, petId])),
        activePet: petId,
      };
    });
    showToast(petId === 'none' ? 'Sahabat beristirahat.' : '🐾 Sahabat 3D siap menemani!');
  };

  const handleBuyKavlingItem = (itemId: KavlingItemId, price: number): boolean => {
    let success = false;
    setProgress((prev) => {
      if (prev.kavlingOwned.includes(itemId)) {
        success = true;
        return prev;
      }
      if (prev.coins < price) return prev;
      success = true;
      return {
        ...prev,
        coins: prev.coins - price,
        kavlingOwned: [...prev.kavlingOwned, itemId],
      };
    });
    return success;
  };

  const handlePlaceKavling = (slotIndex: number, itemId: KavlingItemId) => {
    triggerBurst('build');
    setProgress((prev) => {
      const filtered = prev.kavlingPlot.filter((p) => p.slotIndex !== slotIndex);
      const updated: PlayerProgress = {
        ...prev,
        kavlingPlot: [...filtered, { slotIndex, itemId, rotation: 0 }],
      };
      syncClassServer(updated);
      return updated;
    });
  };

  const handleRotateKavling = (slotIndex: number) => {
    setProgress((prev) => ({
      ...prev,
      kavlingPlot: prev.kavlingPlot.map((p) =>
        p.slotIndex === slotIndex ? { ...p, rotation: (p.rotation + 1) % 4 } : p
      ),
    }));
  };

  const handleRemoveKavling = (slotIndex: number) => {
    setProgress((prev) => {
      const updated = {
        ...prev,
        kavlingPlot: prev.kavlingPlot.filter((p) => p.slotIndex !== slotIndex),
      };
      syncClassServer(updated);
      return updated;
    });
  };

  const handleCompleteQuiz = (
    record: QuizAttemptRecord,
    coinsEarned: number,
    xpEarned: number
  ) => {
    setProgress((prev) => {
      const { next, leveledUp } = addXpAndCoins(prev, xpEarned, coinsEarned);
      const prevBest = prev.completedBuildings[record.subjectId] ?? 0;
      if (leveledUp) {
        audioEngine.playLevelUp();
        triggerBurst('level');
        showToast(`⭐ Naik Level ${next.level}!`);
      }
      const updated: PlayerProgress = {
        ...next,
        completedBuildings: {
          ...next.completedBuildings,
          [record.subjectId]: Math.max(prevBest, record.score),
        },
        history: [...next.history, record],
      };
      syncClassServer(updated);
      return updated;
    });
  };

  const handleClaimMission = (missionId: string, coins: number, xp: number) => {
    setProgress((prev) => {
      if (prev.claimedMissions.includes(missionId)) return prev;
      const { next, leveledUp } = addXpAndCoins(prev, xp, coins);
      if (leveledUp) {
        audioEngine.playLevelUp();
        triggerBurst('level');
      }
      const updated = {
        ...next,
        claimedMissions: [...next.claimedMissions, missionId],
      };
      syncClassServer(updated);
      return updated;
    });
    showToast(`🎁 +${coins} 🪙 & +${xp} XP`);
  };

  const handleClaimStory = (storyId: string, coins: number, xp: number) => {
    setProgress((prev) => {
      if (prev.claimedStoryIds.includes(storyId)) return prev;
      const { next, leveledUp } = addXpAndCoins(prev, xp, coins);
      if (leveledUp) {
        audioEngine.playLevelUp();
        triggerBurst('level');
      }
      const updated = {
        ...next,
        claimedStoryIds: [...next.claimedStoryIds, storyId],
      };
      syncClassServer(updated);
      return updated;
    });
    showToast(`📖 Kisah Tuntas! +${coins} 🪙 & +${xp} XP`);
  };

  const handleNpcSuccess = (npc: NpcDefinition) => {
    setProgress((prev) => {
      if (prev.helpedNpcs.includes(npc.id)) return prev;
      const { next, leveledUp } = addXpAndCoins(prev, npc.hadiahXp, npc.hadiahKoin);
      if (leveledUp) {
        audioEngine.playLevelUp();
        triggerBurst('level');
      }
      const updated = {
        ...next,
        helpedNpcs: [...next.helpedNpcs, npc.id],
      };
      syncClassServer(updated);
      return updated;
    });
  };

  const handleSendEmote = (emoteId: EmoteId, bubbleText: string) => {
    audioEngine.playEmote();
    setLocalEmote({ text: bubbleText, expiresAt: Date.now() + 3600 });
    if (emoteTimerRef.current) clearTimeout(emoteTimerRef.current);
    emoteTimerRef.current = window.setTimeout(() => setLocalEmote(null), 3600);
    if (progress.classroomCode) {
      multiplayerClient.sendEmote(emoteId, bubbleText);
    }
    setShowEmoteDrawer(false);
  };

  const handleCycleMood = () => {
    const order: MoodPresetId[] = ['siang', 'senja', 'malam'];
    const idx = order.indexOf(progress.moodPreset);
    const nextMood = order[(idx + 1) % order.length];
    audioEngine.playTone(580, 0.08);
    setProgress((prev) => ({ ...prev, moodPreset: nextMood }));
    showToast(`${MOOD_PRESETS[nextMood].icon} ${MOOD_PRESETS[nextMood].label}`);
  };

  const arenaQuestions = useMemo<PaiQuestion[]>(() => {
    if (arenaTestQuestions && arenaTestQuestions.length > 0) {
      return arenaTestQuestions;
    }
    const list: PaiQuestion[] = [];
    activePackage.mapel.forEach((m) => {
      m.soal.forEach((q) => {
        if ((q.type === 'pg' || q.type === 'bs') && q.opsi && q.opsi.length >= 2) {
          list.push(q);
        }
      });
    });
    return list;
  }, [activePackage, arenaTestQuestions]);

  const activeDetektifCase = useMemo(
    () => DETEKTIF_CASES.find((c) => c.id === detektifCaseId) || DETEKTIF_CASES[0],
    [detektifCaseId]
  );

  const handleStartArena = (mode: ArenaModeId, clearTestOverride = true) => {
    if (clearTestOverride) {
      setArenaTestQuestions(null);
    }
    setActiveModal(null);
    if (mode === 'detektif') {
      setWorldId('madinah');
      setDetektifFoundIds([]);
      setOpenClueId(null);
    }
    setViewMode('play');
    setArenaMode(mode);
    setArenaStep(0);
    setArenaLiveHud(null);
  };

  const handleFinishArena = useCallback(
    (mode: ArenaModeId, score: number, coins: number, xp: number) => {
      setProgress((prev) => {
        const { next, leveledUp } = addXpAndCoins(prev, xp, coins);
        if (leveledUp) {
          audioEngine.playLevelUp();
          triggerBurst('level');
        }
        const updated = {
          ...next,
          arenaBest: {
            ...next.arenaBest,
            [mode]: Math.max(next.arenaBest[mode] || 0, score),
          },
        };
        syncClassServer(updated);
        return updated;
      });
    },
    [triggerBurst, syncClassServer]
  );

  const handlePlayerPoseUpdate = useCallback(
    (pose: {
      x: number;
      y: number;
      z: number;
      yaw: number;
      moving: boolean;
      swimming: boolean;
    }) => {
      playerPoseRef.current = pose;
      if (arenaMode === 'detektif') {
        setPlayerPose(pose);
      }
      if (viewMode === 'play' && progress.classroomCode) {
        multiplayerClient.sendMove({
          worldId,
          zoneId: zoneByWorld[worldId],
          x: pose.x,
          y: pose.y,
          z: pose.z,
          yaw: pose.yaw,
          moving: pose.moving,
          swimming: pose.swimming,
          avatar: progress.avatar,
          activePet: progress.activePet,
          level: progress.level,
          name: progress.avatar.name,
        });
      }
    },
    [
      arenaMode,
      viewMode,
      progress.classroomCode,
      progress.avatar,
      progress.activePet,
      progress.level,
      worldId,
      zoneByWorld,
    ]
  );

  const missionStats = {
    buildingsDone: Object.values(progress.completedBuildings).filter((s) => s >= 60).length,
    booksCount: progress.collectedBooks.length,
    npcsCount: progress.helpedNpcs.length,
    arenaBestMax: Math.max(...Object.values(progress.arenaBest)),
    materiCount: Object.keys(progress.openedMateri).length,
  };
  const claimableDailyCount = MISSIONS.filter(
    (m) =>
      m.check(missionStats) >= m.target &&
      !progress.claimedMissions.includes(m.id)
  ).length;
  const claimableStoryCount = STORY_CHAPTERS.filter((ch, idx) => {
    const prevOk = idx === 0 || progress.claimedStoryIds.includes(STORY_CHAPTERS[idx - 1].id);
    return prevOk && !progress.claimedStoryIds.includes(ch.id) && ch.check(progress) >= ch.target;
  }).length;
  const claimableCount = claimableDailyCount + claimableStoryCount;

  const isWorldPlaying =
    viewMode === 'play' &&
    activeModal === null &&
    arenaMode !== 'pasar' &&
    !(arenaMode === 'detektif' && openClueId !== null);

  const activeBuilding =
    activeModal &&
    typeof activeModal === 'object' &&
    activeModal.type === 'building'
      ? activePackage.mapel.find((m) => m.id === activeModal.subjectId)
      : undefined;

  const activeNpc =
    activeModal &&
    typeof activeModal === 'object' &&
    activeModal.type === 'npc'
      ? NPCS.find((n) => n.id === activeModal.npcId)
      : undefined;

  const xpNeed = progress.level * 100;
  const xpPct = Math.min(100, Math.round((progress.xp / xpNeed) * 100));

  const activeZoneId = zoneByWorld[worldId];
  const activeZoneObj = activeZoneId ? ZONES[activeZoneId] : undefined;
  const activeEnvSwim = activeZoneObj ? Boolean(activeZoneObj.swim) : Boolean(WORLDS[worldId].swim);
  const showOnScreenControls = progress.virtualControlsEnabled;
  const activeLocationGuide = useMemo(
    () => getLocationGuide(worldId, activeZoneId),
    [worldId, activeZoneId]
  );

  useEffect(() => {
    setShowHudMenu(false);
    if (viewMode === 'play' && !arenaMode) {
      if (!hasShownInitialGuideRef.current) {
        hasShownInitialGuideRef.current = true;
        openLocationGuide(9000);
      } else {
        dismissLocationGuide();
      }
    } else {
      dismissLocationGuide();
    }
    return () => {
      if (guideTimerRef.current) clearTimeout(guideTimerRef.current);
    };
  }, [viewMode, arenaMode, worldId, activeZoneId, openLocationGuide, dismissLocationGuide]);

  return (
    <div className="relative w-full h-full overflow-hidden select-none">
      {/* Persistent 3D World Canvas */}
      <WorldCanvas3D
        worldId={worldId}
        zoneId={activeZoneId}
        activePackage={activePackage}
        avatarConfig={progress.avatar}
        activePet={progress.activePet}
        kavlingPlot={progress.kavlingPlot}
        moodPreset={progress.moodPreset}
        remotePeers={remotePeers}
        localEmote={localEmote}
        burstTrigger={burstTrigger}
        completedBuildings={progress.completedBuildings}
        collectedBooks={progress.collectedBooks}
        helpedNpcs={progress.helpedNpcs}
        isPlaying={isWorldPlaying}
        isLanding={viewMode === 'landing'}
        arenaMode={arenaMode}
        arenaStep={arenaStep}
        arenaQuestions={arenaQuestions}
        detektifClues={arenaMode === 'detektif' ? activeDetektifCase.clues : EMPTY_DETEKTIF_CLUES}
        detektifFoundIds={arenaMode === 'detektif' ? detektifFoundIds : EMPTY_STRING_ARRAY}
        arenaTriggerAnim={null}
        minimapRef={minimapRef}
        onInteractHintChange={setInteractHint}
        onTriggerInteract={handleTriggerInteract}
        onCollectBook={handleCollectBook}
        onPlayerPoseUpdate={handlePlayerPoseUpdate}
        onArenaHudUpdate={setArenaLiveHud}
        onArenaComplete={handleFinishArena}
        engineRef={engineRef}
      />

      {/* Landing Screen */}
      {viewMode === 'landing' && (
        <LandingView
          activePackage={activePackage}
          activeFase={activeFase}
          activeWorld={worldId}
          progress={progress}
          authUser={authUser}
          studentSession={studentSession}
          teacherSession={teacherSession}
          adminSession={adminSession}
          classroomTitle={classroomSession?.title || null}
          onOpenLogin={handleOpenLogin}
          onOpenAdminPanel={() => setActiveModal('admin')}
          onOpenTeacherStudio={() => setActiveModal('teacher')}
          onSignOutAccount={handleSignOutAccount}
          onSelectFase={(f) => {
            setCustomPkg(null);
            saveCustomPackage(null);
            setActiveFase(f);
            saveActiveFase(f);
          }}
          onSelectAndPlayWorld={(wId) => {
            setWorldId(wId);
            setViewMode('play');
          }}
          onOpenArena={() => setActiveModal('arenaSelect')}
          onOpenWardrobe={() => setActiveModal('wardrobe')}
          onOpenClassroom={() => setActiveModal('classroom')}
          onOpenAlbum={() => setActiveModal('hikmah')}
        />
      )}

      {/* Play Mode HUD (Explore) */}
      {viewMode === 'play' && !arenaMode && (
        <div className="pointer-events-none fixed inset-0 z-10">
          {/* Top HUD Bar: Non-overlapping responsive left & right columns */}
          <div className="absolute inset-x-2.5 top-2.5 sm:inset-x-3 sm:top-3 flex items-start justify-between gap-2">
            {/* Top-Left: Profile (+ Starter Kavling hint in Madinah only until first build) */}
            <div className="flex flex-col gap-1.5 sm:gap-2 w-[47%] max-w-[176px] sm:w-auto sm:max-w-[240px] min-w-0 shrink-0">
              <button
                onClick={() => setActiveModal('wardrobe')}
                className="pointer-events-auto text-left rounded-2xl border-2 border-[#3d4687] bg-[#1f2550]/95 hover:border-[#fbbf24] px-2.5 py-1.5 sm:px-3 sm:py-2 shadow-xl flex items-center gap-2 sm:gap-2.5 cursor-pointer"
              >
                <div className="shrink-0">
                  <AvatarPortraitIcon avatar={progress.avatar} size={32} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs sm:text-sm font-extrabold text-white truncate">
                    {progress.avatar.name}
                  </div>
                  <div className="text-[10px] sm:text-[11px] font-extrabold text-[#fbbf24] font-mono-num truncate">
                    Lv.{progress.level} · {progress.xp}/{xpNeed} XP
                  </div>
                  <div className="h-1 sm:h-1.5 w-full rounded-full bg-[#14183a] mt-1 overflow-hidden">
                    <div
                      className="h-full bg-[#fbbf24] transition-all"
                      style={{ width: `${xpPct}%` }}
                    />
                  </div>
                </div>
              </button>

              {worldId === 'madinah' && progress.kavlingPlot.length <= 1 && (
                <button
                  onClick={() => setActiveModal('kavling')}
                  className="pointer-events-auto text-left rounded-2xl border-2 border-[#22c55e] bg-[#14532d]/95 hover:bg-[#166534] px-2.5 py-1.5 sm:px-3.5 sm:py-2 shadow-xl transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-1.5 text-[11px] sm:text-xs font-extrabold text-emerald-100">
                    <span className="truncate min-w-0">
                      🏗️ Bangun Kavling Masjid
                    </span>
                    <span className="font-mono-num shrink-0 text-[#fbbf24]">
                      {progress.kavlingPlot.length}/16
                    </span>
                  </div>
                </button>
              )}
            </div>

            {/* Top-Right: World, Sub-Zone Switcher, Coins, Menu & Keluar */}
            <div className="flex flex-col items-end gap-1.5 sm:gap-2 min-w-0 flex-1">
              <div className="pointer-events-auto flex flex-col items-end sm:flex-row sm:flex-wrap sm:items-center sm:justify-end gap-1 sm:gap-2 max-w-full">
                <div className="flex flex-wrap items-center justify-end gap-1 sm:gap-1.5 max-w-full sm:contents">
                  <button
                    onClick={() => setActiveModal('worldmap')}
                    className="min-w-0 max-w-[92px] sm:max-w-none truncate rounded-xl border-2 border-[#3d4687] bg-[#1f2550]/95 px-2 py-1 sm:px-3 sm:py-1.5 text-[11px] sm:text-xs font-extrabold text-white hover:border-[#fbbf24] whitespace-nowrap cursor-pointer"
                  >
                    {WORLDS[worldId].ikon} {WORLDS[worldId].nama}
                  </button>
                  <div className="shrink-0 rounded-xl border-2 border-[#fbbf24] bg-[#1f2550]/95 px-2 py-1 sm:px-3 sm:py-1.5 text-[11px] sm:text-xs font-extrabold text-[#fbbf24] font-mono-num flex items-center gap-1 whitespace-nowrap">
                    <span>🪙</span>
                    <span>{progress.coins}</span>
                  </div>
                  <button
                    onClick={() => setShowHudMenu((v) => !v)}
                    aria-expanded={showHudMenu}
                    aria-label="Menu Dunia & Pengaturan"
                    className={`relative shrink-0 inline-flex items-center gap-1 rounded-xl border-2 px-2 py-1 sm:px-3 sm:py-1.5 text-[11px] sm:text-xs font-extrabold shadow-lg transition-colors whitespace-nowrap cursor-pointer ${
                      showHudMenu
                        ? 'border-[#fbbf24] bg-[#2a3166] text-[#fbbf24]'
                        : 'border-[#3d4687] bg-[#1f2550]/95 hover:border-[#fbbf24] text-white'
                    }`}
                  >
                    <Menu className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Menu</span>
                    {showHudMenu ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                    {!showHudMenu && claimableCount > 0 && (
                      <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#ef4444] text-[10px] font-extrabold text-white flex items-center justify-center font-mono-num">
                        {claimableCount}
                      </span>
                    )}
                  </button>
                </div>
                {WORLD_ZONES[worldId] && activeZoneObj && (
                  <button
                    onClick={() => setActiveModal('zoneSelect')}
                    className="sm:order-first max-w-[168px] sm:max-w-none truncate rounded-xl border-2 border-[#22d3ee] bg-[#14183a]/95 px-2 py-1 sm:px-3 sm:py-1.5 text-[11px] sm:text-xs font-extrabold text-[#22d3ee] hover:border-[#fbbf24] whitespace-nowrap cursor-pointer"
                  >
                    {activeZoneObj.ikon} {activeZoneObj.nama} ▾
                  </button>
                )}
              </div>

              {showHudMenu && (
                <div className="pointer-events-auto w-[248px] sm:w-[276px] rounded-2xl border-2 border-[#3d4687] bg-[#14183a]/95 p-2.5 shadow-2xl grid grid-cols-3 gap-1.5">
                  <button
                    onClick={() => {
                      setShowHudMenu(false);
                      setActiveModal('pause');
                    }}
                    className="min-h-[48px] rounded-xl bg-[#2a3166] hover:bg-[#3d4687] text-white p-1.5 flex flex-col items-center justify-center gap-1 text-[10px] font-extrabold cursor-pointer"
                  >
                    <Pause className="w-4 h-4" />
                    <span>Jeda</span>
                  </button>
                  <button
                    onClick={() => {
                      setShowHudMenu(false);
                      setActiveModal('arenaSelect');
                    }}
                    className="min-h-[48px] rounded-xl bg-[#2a3166] hover:bg-[#3d4687] text-[#22c55e] p-1.5 flex flex-col items-center justify-center gap-1 text-[10px] font-extrabold cursor-pointer"
                  >
                    <Gamepad2 className="w-4 h-4" />
                    <span>5 Arena</span>
                  </button>
                  <button
                    onClick={() => {
                      setShowHudMenu(false);
                      setActiveModal('missions');
                    }}
                    className="relative min-h-[48px] rounded-xl bg-[#2a3166] hover:bg-[#3d4687] text-[#fbbf24] p-1.5 flex flex-col items-center justify-center gap-1 text-[10px] font-extrabold cursor-pointer"
                  >
                    <Flag className="w-4 h-4" />
                    <span>Misi</span>
                    {claimableCount > 0 && (
                      <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#ef4444] text-[10px] font-extrabold text-white flex items-center justify-center font-mono-num">
                        {claimableCount}
                      </span>
                    )}
                  </button>
                  <button
                    onClick={() => {
                      setShowHudMenu(false);
                      setActiveModal('kavling');
                    }}
                    className={`min-h-[48px] rounded-xl p-1.5 flex flex-col items-center justify-center gap-1 text-[10px] font-extrabold cursor-pointer ${
                      worldId === 'madinah'
                        ? 'bg-[#14532d] text-[#22c55e] border border-[#22c55e]/60'
                        : 'bg-[#2a3166] hover:bg-[#3d4687] text-emerald-300'
                    }`}
                  >
                    <Hammer className="w-4 h-4" />
                    <span>Kavling</span>
                  </button>
                  <button
                    onClick={() => {
                      setShowHudMenu(false);
                      setActiveModal('hikmah');
                    }}
                    className="min-h-[48px] rounded-xl bg-[#2a3166] hover:bg-[#3d4687] text-[#fbbf24] p-1.5 flex flex-col items-center justify-center gap-1 text-[10px] font-extrabold cursor-pointer"
                  >
                    <BookMarked className="w-4 h-4" />
                    <span>Album</span>
                  </button>
                  <button
                    onClick={() => {
                      setShowHudMenu(false);
                      setActiveModal('classroom');
                    }}
                    className="relative min-h-[48px] rounded-xl bg-[#2a3166] hover:bg-[#3d4687] text-[#38bdf8] p-1.5 flex flex-col items-center justify-center gap-1 text-[10px] font-extrabold cursor-pointer"
                  >
                    <Users className="w-4 h-4" />
                    <span>Kelas</span>
                    {remotePeers.length > 0 && (
                      <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#22c55e] text-[10px] font-extrabold text-[#14183a] flex items-center justify-center font-mono-num">
                        {remotePeers.length}
                      </span>
                    )}
                  </button>
                  <button
                    onClick={handleCycleMood}
                    className="min-h-[48px] rounded-xl bg-[#2a3166] hover:bg-[#3d4687] text-white p-1.5 flex flex-col items-center justify-center gap-1 text-[10px] font-extrabold cursor-pointer"
                  >
                    <span className="text-sm leading-none">
                      {MOOD_PRESETS[progress.moodPreset].icon}
                    </span>
                    <span className="truncate max-w-full">
                      {MOOD_PRESETS[progress.moodPreset].label.split(' ')[0]}
                    </span>
                  </button>
                  <button
                    onClick={() => {
                      setShowMinimap((v) => !v);
                      setShowHudMenu(false);
                    }}
                    className="hidden md:flex min-h-[48px] rounded-xl bg-[#2a3166] hover:bg-[#3d4687] text-white p-1.5 flex-col items-center justify-center gap-1 text-[10px] font-extrabold cursor-pointer"
                  >
                    <MapIcon className="w-4 h-4" />
                    <span>{showMinimap ? 'Tutup Peta' : 'Peta Mini'}</span>
                  </button>
                  <button
                    onClick={() => {
                      setShowHudMenu(false);
                      setActiveModal('settings');
                    }}
                    className="min-h-[48px] rounded-xl bg-[#2a3166] hover:bg-[#3d4687] text-white p-1.5 flex flex-col items-center justify-center gap-1 text-[10px] font-extrabold cursor-pointer"
                  >
                    <Settings className="w-4 h-4" />
                    <span>Pengaturan</span>
                  </button>
                  <button
                    onClick={() => {
                      setShowHudMenu(false);
                      setActiveModal(null);
                      setViewMode('landing');
                    }}
                    aria-label="Keluar ke Beranda"
                    className="min-h-[48px] rounded-xl bg-[#7f1d1d]/85 hover:bg-[#ef4444] border border-[#ef4444]/60 text-white p-1.5 flex flex-col items-center justify-center gap-1 text-[10px] font-extrabold cursor-pointer transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Keluar</span>
                  </button>
                </div>
              )}

              {showMinimap && !showHudMenu && (
                <canvas
                  ref={minimapRef}
                  width={136}
                  height={136}
                  className="pointer-events-auto rounded-2xl border-2 border-[#3d4687] bg-[#14183a] shadow-xl hidden md:block"
                />
              )}
            </div>
          </div>

          {/* Initial Quick Guidance Card */}
          {showLocationGuide && !interactHint && !activeModal && (
            <div className="pointer-events-auto absolute bottom-36 sm:bottom-24 left-1/2 -translate-x-1/2 w-[92%] max-w-md z-20 rounded-2xl border-2 border-[#38bdf8] bg-[#14183a]/95 p-3.5 shadow-2xl text-white">
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xl shrink-0 leading-none">
                    {activeLocationGuide.ikon}
                  </span>
                  <div className="text-xs sm:text-sm font-extrabold font-display text-[#fbbf24] truncate">
                    {activeLocationGuide.judul}
                  </div>
                </div>
                <button
                  onClick={dismissLocationGuide}
                  aria-label="Tutup panduan"
                  className="w-7 h-7 rounded-lg bg-[#2a3166] hover:bg-[#3d4687] text-slate-200 flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <ul className="mt-2 space-y-1 text-[11px] font-semibold text-slate-200">
                {activeLocationGuide.tips.map((tip, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <span className="text-[#fbbf24] shrink-0">•</span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-2.5 flex items-center justify-end gap-2">
                {activeLocationGuide.ctaKind && activeLocationGuide.ctaLabel && (
                  <button
                    onClick={() => {
                      const targetModal = activeLocationGuide.ctaKind!;
                      dismissLocationGuide();
                      setActiveModal(targetModal);
                    }}
                    className="rounded-xl bg-[#22c55e] border-b-2 border-[#15803d] px-3 py-1.5 text-[11px] font-extrabold text-[#14183a] hover:brightness-105 cursor-pointer"
                  >
                    {activeLocationGuide.ctaLabel}
                  </button>
                )}
                <button
                  onClick={dismissLocationGuide}
                  className="rounded-xl bg-[#2a3166] hover:bg-[#3d4687] px-3 py-1.5 text-[11px] font-extrabold text-white cursor-pointer"
                >
                  Mengerti
                </button>
              </div>
            </div>
          )}

          {/* Context Action Prompt */}
          {interactHint && (
            <div className="pointer-events-auto absolute bottom-24 sm:bottom-24 left-1/2 -translate-x-1/2">
              <button
                onClick={() => handleTriggerInteract(interactHint)}
                className="rounded-2xl bg-[#fbbf24] border-b-4 border-[#d97706] px-5 py-3 text-sm font-extrabold text-[#14183a] shadow-2xl hover:brightness-105 active:translate-y-[2px] flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span>{interactHint.label}</span>
                <kbd className="ml-1 rounded bg-[#14183a]/15 px-1.5 py-0.5 text-xs">
                  E
                </kbd>
              </button>
            </div>
          )}

          {/* Polite Islamic Emote Bar (Desktop row / Mobile clean toggleable) */}
          <div className="pointer-events-auto absolute bottom-4 left-1/2 -translate-x-1/2 hidden sm:flex items-center gap-1.5 rounded-2xl border-2 border-[#3d4687] bg-[#14183a]/90 px-2.5 py-1.5 shadow-xl">
            {EMOTES_LIST.map((em) => (
              <button
                key={em.id}
                onClick={() => handleSendEmote(em.id, em.bubble)}
                title={em.bubble}
                className="inline-flex items-center gap-1 rounded-xl bg-[#2a3166] hover:bg-[#3d4687] px-2.5 py-1 text-xs font-extrabold text-white cursor-pointer"
              >
                <span>{em.emoji}</span>
                <span className="text-[11px]">{em.label}</span>
              </button>
            ))}
          </div>

          <div className="pointer-events-auto absolute bottom-7 left-1/2 -translate-x-1/2 flex sm:hidden flex-col items-center gap-2">
            {showEmoteDrawer && (
              <div className="flex items-center gap-1.5 rounded-2xl border-2 border-[#3d4687] bg-[#14183a]/95 p-1.5 shadow-2xl">
                {EMOTES_LIST.map((em) => (
                  <button
                    key={em.id}
                    onClick={() => handleSendEmote(em.id, em.bubble)}
                    className="w-9 h-9 rounded-xl bg-[#2a3166] text-lg flex items-center justify-center active:scale-95"
                    title={em.label}
                  >
                    {em.emoji}
                  </button>
                ))}
              </div>
            )}
            <button
              onClick={() => setShowEmoteDrawer((v) => !v)}
              className="rounded-xl border-2 border-[#3d4687] bg-[#1f2550]/95 px-3 py-1.5 text-xs font-extrabold text-[#fbbf24] shadow-lg"
            >
              👋 Sapa
            </button>
          </div>

          {/* On-Screen Joystick, Zoom & Jump Controls (Touch + Laptop Toggleable in Settings) */}
          {showOnScreenControls && (
            <>
              <div
                onPointerDown={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  joyOriginRef.current = {
                    x: rect.left + rect.width / 2,
                    y: rect.top + rect.height / 2,
                  };
                  e.currentTarget.setPointerCapture(e.pointerId);
                }}
                onPointerMove={(e) => {
                  if (!joyOriginRef.current) return;
                  const dx = e.clientX - joyOriginRef.current.x;
                  const dy = e.clientY - joyOriginRef.current.y;
                  const maxR = 42;
                  const dist = Math.hypot(dx, dy);
                  const clamped = Math.min(dist, maxR);
                  const ang = Math.atan2(dy, dx);
                  const nx = (Math.cos(ang) * clamped) / maxR;
                  const ny = (Math.sin(ang) * clamped) / maxR;
                  if (joyKnobRef.current) {
                    joyKnobRef.current.style.transform = `translate(${nx * 36}px, ${ny * 36}px)`;
                  }
                  engineRef.current?.setVirtualJoystick(nx, ny);
                }}
                onPointerUp={() => {
                  joyOriginRef.current = null;
                  if (joyKnobRef.current) {
                    joyKnobRef.current.style.transform = 'translate(0px, 0px)';
                  }
                  engineRef.current?.setVirtualJoystick(0, 0);
                }}
                onPointerCancel={() => {
                  joyOriginRef.current = null;
                  if (joyKnobRef.current) {
                    joyKnobRef.current.style.transform = 'translate(0px, 0px)';
                  }
                  engineRef.current?.setVirtualJoystick(0, 0);
                }}
                className="pointer-events-auto absolute left-5 bottom-6 w-28 h-28 rounded-full border-2 border-white/60 bg-[#14183a]/70 flex items-center justify-center touch-none cursor-grab active:cursor-grabbing"
              >
                <div
                  ref={joyKnobRef}
                  className="w-12 h-12 rounded-full bg-white border-2 border-[#fbbf24] shadow-md"
                />
              </div>

              <div className="pointer-events-auto absolute right-5 bottom-6 flex items-end gap-3">
                <div className="flex flex-col gap-2">
                  <button
                    onClick={() => engineRef.current?.adjustZoom(-2.5)}
                    className="w-10 h-10 rounded-full border-2 border-[#3d4687] bg-[#1f2550] hover:border-[#fbbf24] text-white flex items-center justify-center cursor-pointer"
                    aria-label="Dekatkan kamera"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => engineRef.current?.adjustZoom(2.5)}
                    className="w-10 h-10 rounded-full border-2 border-[#3d4687] bg-[#1f2550] hover:border-[#fbbf24] text-white flex items-center justify-center cursor-pointer"
                    aria-label="Jauhkan kamera"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>
                </div>
                <button
                  onClick={() => engineRef.current?.triggerJump()}
                  className="w-20 h-20 rounded-full border-2 border-white bg-[#22c55e] border-b-4 border-[#15803d] text-xs font-extrabold text-[#14183a] shadow-lg active:scale-95 hover:brightness-105 cursor-pointer"
                >
                  {activeEnvSwim ? 'RENANG' : 'LOMPAT'}
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* Arena Mini-Game Overlay */}
      {arenaMode && (
        <ArenaMiniGameOverlay
          mode={arenaMode}
          activePackage={activePackage}
          liveHud={arenaLiveHud}
          isTouchDevice={showOnScreenControls}
          interactHint={interactHint}
          activeDetektifCase={activeDetektifCase}
          detektifFoundIds={detektifFoundIds}
          openClueId={openClueId}
          playerPose={playerPose}
          onSelectDetektifCase={(caseId) => {
            setDetektifCaseId(caseId);
            setDetektifFoundIds([]);
            setOpenClueId(null);
          }}
          onSolveClue={(clueId) =>
            setDetektifFoundIds((prev) =>
              prev.includes(clueId) ? prev : [...prev, clueId]
            )
          }
          onCloseClue={() => setOpenClueId(null)}
          onOpenClueById={(clueId) => setOpenClueId(clueId)}
          onStepLane={(delta) => engineRef.current?.stepArenaLane(delta)}
          onSelectLane={(lane) => engineRef.current?.setArenaLane(lane)}
          onJump={() => engineRef.current?.triggerJump()}
          onVirtualJoystick={(nx, ny) =>
            engineRef.current?.setVirtualJoystick(nx, ny)
          }
          onFinishArena={handleFinishArena}
          onExit={() => {
            setArenaMode(null);
            setArenaStep(0);
            setArenaLiveHud(null);
            setOpenClueId(null);
            setArenaTestQuestions(null);
          }}
        />
      )}

      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 rounded-2xl border-2 border-[#fbbf24] bg-[#1f2550] px-4 py-2.5 text-xs font-extrabold text-[#fbbf24] shadow-2xl">
          {toastMsg}
        </div>
      )}

      {/* Modals */}
      {activeModal === 'wardrobe' && (
        <WardrobeModal
          progress={progress}
          isFirstSetup={wardrobeFirstSetup}
          onUpdateAvatar={handleUpdateAvatar}
          onBuyAndEquip={handleBuyAndEquip}
          onBuyAndEquipPet={handleBuyAndEquipPet}
          onCompleteSetup={handleCompleteCharacterSetup}
          onClose={() => {
            if (wardrobeFirstSetup) {
              handleCompleteCharacterSetup();
            } else {
              setActiveModal(null);
            }
          }}
        />
      )}

      {activeModal === 'kavling' && (
        <KavlingBuilderModal
          progress={progress}
          onBuyItem={handleBuyKavlingItem}
          onPlaceOrRotate={handlePlaceKavling}
          onRotateSlot={handleRotateKavling}
          onRemoveSlot={handleRemoveKavling}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'hikmah' && (
        <HikmahAlbumModal
          progress={progress}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'auth' && (
        <AuthRoleModal
          defaultClassCode={pendingClassCode}
          onLoginSuccess={handleUnifiedLogin}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'admin' && adminSession && (
        <AdminPanelModal
          adminSession={adminSession}
          onAdminUpdated={(res: AdminAuthResponse) => {
            if (res.token) setAuthSessionToken(res.token);
            if (res.admin) setAdminSession(res.admin);
          }}
          onSignOut={handleSignOutAccount}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'classroom' && (
        <ClassroomModal
          progress={progress}
          classroom={classroomSession}
          remotePeers={remotePeers}
          wsConnected={wsConnected}
          authUser={authUser}
          studentSession={studentSession}
          onOpenLogin={handleOpenLogin}
          onSignOut={handleSignOutAccount}
          onJoinedClassroom={(session) => {
            applyClassroomSession(session);
            showToast(`🏫 Terhubung ke ${session.title}!`);
          }}
          onJoinPublicRoom={() => {
            setClassroomSession(null);
            setProgress((prev) => ({ ...prev, classroomCode: 'UMUM' }));
            showToast('🌐 Terhubung ke Ruang Bersama Umum');
          }}
          onLeaveRoom={() => {
            multiplayerClient.disconnect();
            setClassroomSession(null);
            setProgress((prev) => ({ ...prev, classroomCode: null }));
            showToast('Keluar dari ruang kelas.');
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeBuilding && (
        <QuizAndMateriModal
          subject={activeBuilding}
          activePackage={activePackage}
          progress={progress}
          onMarkMateriOpened={(id) =>
            setProgress((prev) => ({
              ...prev,
              openedMateri: { ...prev.openedMateri, [id]: true },
            }))
          }
          onRecordTopicError={(tp) =>
            setProgress((prev) => ({
              ...prev,
              topicErrors: {
                ...prev.topicErrors,
                [tp]: (prev.topicErrors[tp] || 0) + 1,
              },
            }))
          }
          onSpendHintCoin={(cost) => {
            if (progress.coins < cost) return false;
            setProgress((prev) => ({ ...prev, coins: prev.coins - cost }));
            return true;
          }}
          onCompleteQuiz={handleCompleteQuiz}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeNpc && (
        <NpcDialogModal
          npc={activeNpc}
          alreadyHelped={progress.helpedNpcs.includes(activeNpc.id)}
          onSuccess={handleNpcSuccess}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'missions' && (
        <MissionsModal
          progress={progress}
          onClaim={handleClaimMission}
          onClaimStory={handleClaimStory}
          onGoToWorld={(wId) => {
            setWorldId(wId);
            setViewMode('play');
            showToast(`${WORLDS[wId].ikon} ${WORLDS[wId].nama}`);
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'worldmap' && (
        <WorldMapModal
          currentWorld={worldId}
          activeZoneByWorld={zoneByWorld}
          onSelectWorld={(w, zId) => {
            setWorldId(w);
            if (zId) {
              setZoneByWorld((prev) => ({ ...prev, [w]: zId }));
              showToast(`${ZONES[zId].ikon} ${ZONES[zId].nama}`);
            } else {
              showToast(`${WORLDS[w].ikon} ${WORLDS[w].nama}`);
            }
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'zoneSelect' && WORLD_ZONES[worldId] && activeZoneId && (
        <ZoneSelectorModal
          worldId={worldId}
          activeZoneId={activeZoneId}
          onSelectZone={(zId) => {
            setZoneByWorld((prev) => ({ ...prev, [worldId]: zId }));
            showToast(`${ZONES[zId].ikon} ${ZONES[zId].nama}`);
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'arenaSelect' && (
        <ArenaSelectorModal
          arenaBest={progress.arenaBest}
          onStartArena={handleStartArena}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'teacher' && (
        <TeacherStudioModal
          activePackage={activePackage}
          activeFase={activeFase}
          hasCustomPackage={customPkg !== null}
          progress={progress}
          activeClassroom={classroomSession}
          authUser={authUser}
          teacherSession={teacherSession}
          onOpenTeacherLogin={handleOpenLogin}
          onClassroomSynced={(session) => applyClassroomSession(session)}
          onClassroomDeleted={(code) => {
            setClassroomSession((cur) => (cur?.code === code ? null : cur));
            setProgress((prev) =>
              prev.classroomCode === code ? { ...prev, classroomCode: null } : prev
            );
          }}
          onSelectBuiltinFase={(f) => {
            setCustomPkg(null);
            saveCustomPackage(null);
            setActiveFase(f);
            saveActiveFase(f);
          }}
          onSaveCustomPackage={(pkg) => {
            setCustomPkg(pkg);
            saveCustomPackage(pkg);
          }}
          onResetCustomPackage={() => {
            setCustomPkg(null);
            saveCustomPackage(null);
          }}
          onTestInArena={(pkg, mode, focusQuestions) => {
            setCustomPkg(pkg);
            saveCustomPackage(pkg);
            setArenaTestQuestions(
              focusQuestions && focusQuestions.length > 0 ? focusQuestions : null
            );
            setActiveModal(null);
            setArenaMode(null);
            window.setTimeout(() => handleStartArena(mode, false), 20);
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'settings' && (
        <SettingsModal
          progress={progress}
          onToggleSetting={(key) =>
            setProgress((prev) => ({ ...prev, [key]: !prev[key] }))
          }
          onChangeMood={(mood) =>
            setProgress((prev) => ({ ...prev, moodPreset: mood }))
          }
          onResetProgress={() => {
            setProgress(DEFAULT_PROGRESS);
            saveProgress(DEFAULT_PROGRESS);
            showToast('Progres direset.');
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'pause' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b0e24]/85 p-4">
          <div className="w-full max-w-sm rounded-3xl border-2 border-[#3d4687] bg-[#1f2550] p-6 space-y-3 text-center shadow-2xl">
            <h2 className="text-xl font-extrabold text-white font-display">⏸️ Dijeda</h2>
            <p className="text-xs font-bold text-[#fbbf24]">
              {progress.avatar.name} · {activePackage.jenjang} · {WORLDS[worldId].ikon}{' '}
              {WORLDS[worldId].nama}
            </p>
            <div className="space-y-2.5 pt-2">
              <button
                onClick={() => setActiveModal(null)}
                className="w-full rounded-2xl bg-[#fbbf24] border-b-4 border-[#d97706] py-2.5 text-xs font-extrabold text-[#14183a] active:translate-y-[2px] cursor-pointer"
              >
                ▶️ Lanjutkan
              </button>
              <button
                onClick={() => setActiveModal('worldmap')}
                className="w-full rounded-2xl bg-[#2a3166] border-2 border-[#3d4687] border-b-4 py-2.5 text-xs font-extrabold text-white active:translate-y-[2px] cursor-pointer"
              >
                🌍 Pindah Dunia
              </button>
              <button
                onClick={() => {
                  if (teacherSession || authUser) {
                    setActiveModal('teacher');
                  } else {
                    handleOpenLogin();
                  }
                }}
                className="w-full rounded-2xl bg-[#2a3166] border border-[#3d4687] py-2 text-xs font-bold text-slate-300 hover:text-[#fbbf24] cursor-pointer"
              >
                🔐 Studio Guru
              </button>
              <button
                onClick={() => {
                  setActiveModal(null);
                  setViewMode('landing');
                }}
                className="w-full rounded-2xl bg-[#ef4444] border-b-4 border-[#b91c1c] py-2.5 text-xs font-extrabold text-white active:translate-y-[2px] cursor-pointer"
              >
                🏠 Beranda
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
