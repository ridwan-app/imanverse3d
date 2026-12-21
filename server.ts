import 'dotenv/config';
import path from 'path';
import http from 'http';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import type {
  ArenaModeId,
  AvatarConfig,
  ClassroomSession,
  ClassroomStudentRecord,
  EmoteId,
  GradePhaseId,
  KavlingItemId,
  KavlingPlacedItem,
  MoodPresetId,
  PaiPackage,
  PetId,
  PlayerProgress,
  QuizAttemptRecord,
  WorldId,
  ZoneId,
} from './src/types/pai.ts';
import {
  requireAdmin,
  requireAnyAuth,
  requireAuth,
  type AuthRequest,
} from './src/middleware/auth.ts';
import {
  clearSessionCookie,
  extractSessionToken,
  setSessionCookie,
  verifyCookieCsrf,
} from './src/lib/session-cookie.ts';
import {
  signAdminToken,
  signStudentToken,
  signTeacherToken,
  verifyAdminToken,
  verifyStudentToken,
  verifyTeacherToken,
} from './src/lib/student-auth-server.ts';
import {
  authenticateAdminAccount,
  authenticateStudentAccount,
  authenticateStudentByIdentifier,
  authenticateTeacherAccount,
  type ClassroomOwnerRef,
  createInitialAdminAccount,
  deleteClassroomByCode,
  deleteClassroomStudentAccount,
  deleteTeacherAccount,
  getAdminAccountById,
  getClassroomByCode,
  getOrCreateUser,
  getStudentAccountProgressById,
  getStudentProgressByUserId,
  getTeacherAccountById,
  hasAnyAdminAccount,
  listClassroomsByOwner,
  listClassroomStudentAccounts,
  listTeacherAccounts,
  saveStudentAccountProgress,
  saveStudentProgress,
  toggleTeacherAccountStatus,
  updateAdminAccountCredentials,
  updateAdminPassword,
  updateClassroomByCode,
  upsertClassroom,
  upsertClassroomMember,
  upsertClassroomStudentAccounts,
  upsertTeacherAccounts,
} from './src/db/queries.ts';

interface PeerConnection {
  ws: WebSocket;
  room: string;
  studentId: string;
  name: string;
  avatar: AvatarConfig;
  activePet: PetId;
  level: number;
  worldId: WorldId;
  zoneId?: ZoneId;
  x: number;
  y: number;
  z: number;
  yaw: number;
  moving: boolean;
  swimming: boolean;
  lastMoveAt: number;
  lastEmoteAt: number;
}

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const VALID_FASES = new Set<GradePhaseId>([
  'paud',
  'sd-a',
  'sd-b',
  'sd-c',
  'smp',
  'sma',
  'umum',
]);

const VALID_WORLDS = new Set<WorldId>([
  'madinah',
  'hijrah',
  'nusantara',
  'samudra',
  'falak',
]);

const VALID_ZONES = new Set<ZoneId>([
  'karang',
  'kapal',
  'palung',
  'orbit',
  'bulan',
  'mars',
  'pesisir',
  'toraja',
  'aceh',
  'oasis',
  'bukit',
  'kebun',
]);

const VALID_PETS = new Set<PetId>([
  'none',
  'merpati',
  'unta',
  'penyu',
  'badut',
  'roket',
]);

const VALID_EMOTES = new Set<EmoteId>([
  'salam',
  'semangat',
  'masyaallah',
  'alhamdulillah',
  'keren',
]);

const VALID_MOODS = new Set<MoodPresetId>(['siang', 'senja', 'malam']);

const VALID_ARENAS: ArenaModeId[] = [
  'jembatan',
  'menara',
  'lari',
  'pasar',
  'detektif',
];

const DEFAULT_AVATAR: AvatarConfig = {
  name: 'Siswa',
  skin: '#f1c29b',
  outfit: 'koko_putih',
  headwear: 'peci_hitam',
  accessory: 'none',
  hairColor: '#1f2937',
};

// Bounded in-memory classroom cache to avoid repeated DB queries during WebSocket join/leave bursts
const CLASSROOM_CACHE_TTL_MS = 120_000;
const CLASSROOM_CACHE_MAX = 500;
const classroomCache = new Map<
  string,
  { session: ClassroomSession; cachedAt: number }
>();

function setClassroomCache(session: ClassroomSession) {
  if (classroomCache.size >= CLASSROOM_CACHE_MAX) {
    const oldestKey = classroomCache.keys().next().value;
    if (oldestKey) classroomCache.delete(oldestKey);
  }
  classroomCache.set(session.code, { session, cachedAt: Date.now() });
}

function getCachedClassroom(code: string): ClassroomSession | null {
  const entry = classroomCache.get(code);
  if (!entry) return null;
  if (Date.now() - entry.cachedAt > CLASSROOM_CACHE_TTL_MS) {
    classroomCache.delete(code);
    return null;
  }
  return entry.session;
}

// Bounded sliding-window rate limiter per client key
interface RateBucket {
  count: number;
  resetAt: number;
}
const rateBuckets = new Map<string, RateBucket>();

function checkRateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  if (rateBuckets.size > 5000) {
    for (const [k, b] of rateBuckets.entries()) {
      if (b.resetAt <= now) rateBuckets.delete(k);
    }
  }
  const bucket = rateBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= limit) {
    return false;
  }
  bucket.count += 1;
  return true;
}

function createRateLimitMiddleware(limit: number, windowMs: number, scope: string) {
  return (req: AuthRequest, res: express.Response, next: express.NextFunction) => {
    const identity =
      req.user?.uid ||
      (req.studentSession ? `stu:${req.studentSession.sid}` : req.ip || 'unknown');
    const key = `${scope}:${identity}`;
    if (!checkRateLimit(key, limit, windowMs)) {
      res.status(429).json({
        ok: false,
        error: 'Terlalu banyak permintaan dalam waktu singkat. Coba sebentar lagi.',
      });
      return;
    }
    next();
  };
}

function normalizeCode(raw: string): string {
  return String(raw || '')
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, 12);
}

function normalizeStudentUsername(raw: string): string {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '.')
    .replace(/^\.+|\.+$/g, '')
    .slice(0, 32);
}

function safeInt(
  value: unknown,
  fallback: number,
  min = 0,
  max = 1_000_000,
): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function safeCoord(value: unknown, fallback = 0): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(-500, Math.min(500, n));
}

function sanitizeAvatar(raw: unknown): AvatarConfig {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...DEFAULT_AVATAR };
  }
  const obj = raw as Partial<AvatarConfig>;
  return {
    name: String(obj.name || DEFAULT_AVATAR.name).slice(0, 24),
    skin: String(obj.skin || DEFAULT_AVATAR.skin).slice(0, 24),
    outfit: String(obj.outfit || DEFAULT_AVATAR.outfit).slice(0, 40),
    headwear: String(obj.headwear || DEFAULT_AVATAR.headwear).slice(0, 40),
    accessory: String(obj.accessory || DEFAULT_AVATAR.accessory).slice(0, 40),
    hairColor: String(obj.hairColor || DEFAULT_AVATAR.hairColor).slice(0, 24),
  };
}

function sanitizeCustomPackage(raw: unknown): PaiPackage | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const pkg = raw as Partial<PaiPackage>;
  if (
    typeof pkg.judul !== 'string' ||
    !Array.isArray(pkg.mapel) ||
    pkg.mapel.length === 0 ||
    pkg.mapel.length > 40
  ) {
    return null;
  }
  const fase: GradePhaseId =
    pkg.fase && VALID_FASES.has(pkg.fase) ? pkg.fase : 'sd-b';
  return {
    id: String(pkg.id || `custom-${Date.now()}`).slice(0, 64),
    judul: pkg.judul.slice(0, 120),
    guru: String(pkg.guru || 'Guru PAI').slice(0, 60),
    jenjang: String(pkg.jenjang || 'Custom').slice(0, 60),
    ikon: String(pkg.ikon || '📚').slice(0, 12),
    fase,
    deskripsi: String(pkg.deskripsi || '').slice(0, 300),
    mapel: pkg.mapel.slice(0, 40),
  };
}

function sanitizePlayerProgress(
  raw: unknown,
  fallbackStudentId: string,
): PlayerProgress | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const p = raw as Partial<PlayerProgress>;

  const sanitizeStringArray = (val: unknown, maxLen: number): string[] =>
    Array.isArray(val)
      ? val
          .filter((item): item is string => typeof item === 'string')
          .slice(0, maxLen)
          .map((s) => s.slice(0, 80))
      : [];

  const sanitizeNumberRecord = (
    val: unknown,
    maxKeys: number,
    maxVal: number,
  ): Record<string, number> => {
    const out: Record<string, number> = {};
    if (!val || typeof val !== 'object' || Array.isArray(val)) return out;
    for (const [k, v] of Object.entries(val).slice(0, maxKeys)) {
      out[String(k).slice(0, 80)] = safeInt(v, 0, 0, maxVal);
    }
    return out;
  };

  const sanitizeBoolRecord = (
    val: unknown,
    maxKeys: number,
  ): Record<string, boolean> => {
    const out: Record<string, boolean> = {};
    if (!val || typeof val !== 'object' || Array.isArray(val)) return out;
    for (const [k, v] of Object.entries(val).slice(0, maxKeys)) {
      if (v) out[String(k).slice(0, 80)] = true;
    }
    return out;
  };

  const arenaBest: Record<ArenaModeId, number> = {
    jembatan: 0,
    menara: 0,
    lari: 0,
    pasar: 0,
    detektif: 0,
  };
  if (p.arenaBest && typeof p.arenaBest === 'object') {
    for (const mode of VALID_ARENAS) {
      arenaBest[mode] = safeInt(p.arenaBest[mode], 0, 0, 1_000_000);
    }
  }

  const ownedPets = Array.isArray(p.ownedPets)
    ? p.ownedPets.filter((pet): pet is PetId => VALID_PETS.has(pet)).slice(0, 12)
    : (['none', 'merpati'] as PetId[]);

  const kavlingPlot: KavlingPlacedItem[] = Array.isArray(p.kavlingPlot)
    ? p.kavlingPlot
        .filter(
          (item): item is KavlingPlacedItem =>
            Boolean(item) && typeof item === 'object' && typeof item.itemId === 'string',
        )
        .slice(0, 32)
        .map((item) => ({
          slotIndex: safeInt(item.slotIndex, 0, 0, 31),
          itemId: String(item.itemId).slice(0, 40) as KavlingItemId,
          rotation: safeInt(item.rotation, 0, 0, 360),
        }))
    : [];

  const history: QuizAttemptRecord[] = Array.isArray(p.history)
    ? p.history
        .filter((h): h is QuizAttemptRecord => Boolean(h) && typeof h === 'object')
        .slice(-250)
        .map((h) => ({
          id: String(h.id || '').slice(0, 64),
          subjectId: String(h.subjectId || '').slice(0, 64),
          subjectName: String(h.subjectName || '').slice(0, 100),
          score: safeInt(h.score, 0, 0, 100),
          correctCount: safeInt(h.correctCount, 0, 0, 200),
          totalQuestions: safeInt(h.totalQuestions, 0, 0, 200),
          bestStreak: safeInt(h.bestStreak, 0, 0, 200),
          timestamp: safeInt(h.timestamp, Date.now(), 0, 9_999_999_999_999),
          weakTopics: sanitizeStringArray(h.weakTopics, 12),
        }))
    : [];

  const activePet: PetId =
    p.activePet && VALID_PETS.has(p.activePet) ? p.activePet : 'merpati';
  const moodPreset: MoodPresetId =
    p.moodPreset && VALID_MOODS.has(p.moodPreset) ? p.moodPreset : 'siang';
  const classroomCode =
    typeof p.classroomCode === 'string' && p.classroomCode.trim()
      ? normalizeCode(p.classroomCode)
      : null;

  return {
    studentId: String(p.studentId || fallbackStudentId).slice(0, 64),
    avatar: sanitizeAvatar(p.avatar),
    activePet,
    ownedPets: ownedPets.length > 0 ? ownedPets : ['none', 'merpati'],
    level: safeInt(p.level, 1, 1, 999),
    xp: safeInt(p.xp, 0, 0, 10_000_000),
    coins: safeInt(p.coins, 60, 0, 10_000_000),
    ownedItems: sanitizeStringArray(p.ownedItems, 120),
    kavlingOwned: sanitizeStringArray(p.kavlingOwned, 60) as KavlingItemId[],
    kavlingPlot,
    completedBuildings: sanitizeNumberRecord(p.completedBuildings, 200, 100),
    openedMateri: sanitizeBoolRecord(p.openedMateri, 500),
    collectedBooks: sanitizeStringArray(p.collectedBooks, 120),
    helpedNpcs: sanitizeStringArray(p.helpedNpcs, 120),
    claimedMissions: sanitizeStringArray(p.claimedMissions, 120),
    claimedStoryIds: sanitizeStringArray(p.claimedStoryIds, 120),
    arenaBest,
    history,
    topicErrors: sanitizeNumberRecord(p.topicErrors, 200, 10_000),
    moodPreset,
    classroomCode,
    musicEnabled: p.musicEnabled !== false,
    sfxEnabled: p.sfxEnabled !== false,
    ttsEnabled: p.ttsEnabled !== false,
    virtualControlsEnabled: p.virtualControlsEnabled !== false,
  };
}

function serializePeer(p: PeerConnection) {
  return {
    studentId: p.studentId,
    name: p.name,
    avatar: p.avatar,
    activePet: p.activePet,
    level: p.level,
    worldId: p.worldId,
    zoneId: p.zoneId,
    x: p.x,
    y: p.y,
    z: p.z,
    yaw: p.yaw,
    moving: p.moving,
    swimming: p.swimming,
  };
}

const MAX_PEERS_PER_ROOM = 120;
const rooms = new Map<string, Map<string, PeerConnection>>();

function getRoom(code: string): Map<string, PeerConnection> {
  const key = normalizeCode(code) || 'UMUM';
  let map = rooms.get(key);
  if (!map) {
    map = new Map();
    rooms.set(key, map);
  }
  return map;
}

function broadcastRoom(
  roomCode: string,
  payload: unknown,
  excludeStudentId?: string,
) {
  const room = rooms.get(normalizeCode(roomCode) || 'UMUM');
  if (!room) return;
  const msg = JSON.stringify(payload);
  for (const [sid, peer] of room.entries()) {
    if (excludeStudentId && sid === excludeStudentId) continue;
    if (peer.ws.readyState === WebSocket.OPEN) {
      peer.ws.send(msg);
    }
  }
}

function sanitizeClassroomForClient(session: ClassroomSession) {
  const room = rooms.get(session.code);
  const studentsWithOnline: Record<string, ClassroomStudentRecord> = {};
  for (const [sid, st] of Object.entries(session.students)) {
    studentsWithOnline[sid] = {
      ...st,
      online: Boolean(room?.has(sid)),
    };
  }
  return {
    ...session,
    students: studentsWithOnline,
  };
}

async function broadcastRosterFromDbOrCache(roomCode: string) {
  const clean = normalizeCode(roomCode);
  if (!clean || clean === 'UMUM') return;
  try {
    let session = getCachedClassroom(clean);
    if (!session) {
      session = await getClassroomByCode(clean);
      if (session) setClassroomCache(session);
    }
    if (session) {
      broadcastRoom(clean, {
        type: 'classroom:roster_update',
        classroom: sanitizeClassroomForClient(session),
      });
    }
  } catch {
    // Ignore transient broadcast lookup failure
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  app.use(express.json({ limit: '1536kb' }));

  const apiReadLimit = createRateLimitMiddleware(120, 60_000, 'api_read');
  const apiWriteLimit = createRateLimitMiddleware(60, 60_000, 'api_write');
  const studentLoginLimit = createRateLimitMiddleware(20, 60_000, 'stu_login');

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Restore active Admin / Guru / Siswa session from HttpOnly cookie across page reloads
  app.get('/api/auth/session', apiReadLimit, async (req, res) => {
    try {
      const { token } = extractSessionToken(req);
      if (!token) {
        res.json({ ok: true, authenticated: false });
        return;
      }

      if (token.startsWith('adm.')) {
        const payload = verifyAdminToken(token);
        const admin = payload ? await getAdminAccountById(payload.aid) : null;
        if (!admin) {
          clearSessionCookie(req, res);
          res.json({ ok: true, authenticated: false });
          return;
        }
        const freshToken = signAdminToken({
          adminId: admin.id,
          username: admin.username,
          displayName: admin.displayName,
        });
        setSessionCookie(req, res, freshToken);
        res.json({
          ok: true,
          authenticated: true,
          role: 'admin',
          token: freshToken,
          admin,
        });
        return;
      }

      if (token.startsWith('tea.')) {
        const payload = verifyTeacherToken(token);
        const teacher = payload ? await getTeacherAccountById(payload.tid) : null;
        if (!teacher || !teacher.isActive) {
          clearSessionCookie(req, res);
          res.json({ ok: true, authenticated: false });
          return;
        }
        const freshToken = signTeacherToken({
          teacherId: teacher.id,
          username: teacher.username,
          displayName: teacher.displayName,
        });
        const classrooms = await listClassroomsByOwner({ teacherId: teacher.id });
        for (const c of classrooms) setClassroomCache(c);
        setSessionCookie(req, res, freshToken);
        res.json({
          ok: true,
          authenticated: true,
          role: 'guru',
          token: freshToken,
          teacher: {
            id: teacher.id,
            username: teacher.username,
            displayName: teacher.displayName,
            schoolName: teacher.schoolName,
          },
          classrooms: classrooms.map(sanitizeClassroomForClient),
        });
        return;
      }

      if (token.startsWith('stu.')) {
        const payload = verifyStudentToken(token);
        const row = payload ? await getStudentAccountProgressById(payload.sid) : null;
        if (!row) {
          clearSessionCookie(req, res);
          res.json({ ok: true, authenticated: false });
          return;
        }
        const { account, classroom: classroomRow } = row;
        const classroom = await getClassroomByCode(classroomRow.code);
        if (!classroom) {
          clearSessionCookie(req, res);
          res.json({ ok: true, authenticated: false });
          return;
        }
        const freshToken = signStudentToken({
          studentAccountId: account.id,
          classroomId: classroomRow.id,
          classroomCode: classroom.code,
          username: account.username,
          displayName: account.displayName,
        });
        setClassroomCache(classroom);
        setSessionCookie(req, res, freshToken);
        res.json({
          ok: true,
          authenticated: true,
          role: 'siswa',
          token: freshToken,
          student: {
            id: account.id,
            username: account.username,
            displayName: account.displayName,
            classroomCode: classroom.code,
          },
          classroom: sanitizeClassroomForClient(classroom),
          activeFase: account.activeFase || classroom.fase,
          progress: account.progressData ?? null,
          customPackage: classroom.customPackage ?? null,
        });
        return;
      }

      clearSessionCookie(req, res);
      res.json({ ok: true, authenticated: false });
    } catch (error: unknown) {
      console.error('Session restore failed:', error);
      res.json({ ok: true, authenticated: false });
    }
  });

  app.post('/api/auth/logout', (req, res) => {
    const { fromCookie } = extractSessionToken(req);
    if (fromCookie && !verifyCookieCsrf(req)) {
      res.status(403).json({ ok: false, error: 'Permintaan tidak valid.' });
      return;
    }
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  // Unified login endpoint (checks Admin -> Guru -> Siswa identically with username + password)
  app.post('/api/auth/login', studentLoginLimit, async (req, res) => {
    try {
      const body = req.body as {
        username?: string;
        password?: string;
        code?: string;
      };
      const identifier = String(body.username || '').trim();
      const password = String(body.password || '');
      const preferredCode = body.code ? normalizeCode(body.code) : undefined;

      if (!identifier || !password) {
        res.status(400).json({
          ok: false,
          error: 'Username dan password wajib diisi.',
        });
        return;
      }

      // 1. Check Admin account
      const admin = await authenticateAdminAccount({
        username: identifier,
        password,
      });
      if (admin) {
        const token = signAdminToken({
          adminId: admin.id,
          username: admin.username,
          displayName: admin.displayName,
        });
        setSessionCookie(req, res, token);
        res.json({
          ok: true,
          role: 'admin',
          token,
          admin: {
            id: admin.id,
            username: admin.username,
            displayName: admin.displayName,
          },
        });
        return;
      }

      // 2. Check Teacher account
      const teacher = await authenticateTeacherAccount({
        identifier,
        password,
      });
      if (teacher) {
        const token = signTeacherToken({
          teacherId: teacher.id,
          username: teacher.username,
          displayName: teacher.displayName,
        });
        const classrooms = await listClassroomsByOwner({ teacherId: teacher.id });
        for (const c of classrooms) setClassroomCache(c);
        setSessionCookie(req, res, token);

        res.json({
          ok: true,
          role: 'guru',
          token,
          teacher: {
            id: teacher.id,
            username: teacher.username,
            displayName: teacher.displayName,
            schoolName: teacher.schoolName,
          },
          classrooms: classrooms.map(sanitizeClassroomForClient),
        });
        return;
      }

      // 3. Check Student account
      const studentAuth = await authenticateStudentByIdentifier({
        identifier,
        password,
        preferredCode: preferredCode && preferredCode !== 'UMUM' ? preferredCode : undefined,
      });
      if (studentAuth.status === 'ok') {
        const { account, classroom, classroomId } = studentAuth;
        const token = signStudentToken({
          studentAccountId: account.id,
          classroomId,
          classroomCode: classroom.code,
          username: account.username,
          displayName: account.displayName,
        });
        setClassroomCache(classroom);
        setSessionCookie(req, res, token);

        res.json({
          ok: true,
          role: 'siswa',
          token,
          student: {
            id: account.id,
            username: account.username,
            displayName: account.displayName,
            classroomCode: classroom.code,
          },
          classroom: sanitizeClassroomForClient(classroom),
          activeFase: account.activeFase || classroom.fase,
          progress: account.progressData ?? null,
          customPackage: classroom.customPackage ?? null,
        });
        return;
      }

      res.status(401).json({
        ok: false,
        error: 'Username atau password salah.',
      });
    } catch (error: unknown) {
      console.error('Unified auth login failed:', error);
      res.status(500).json({ ok: false, error: 'Gagal memproses login.' });
    }
  });

  // Student login using classroom code + name/username + password created by Teacher (no Gmail required!)
  app.post('/api/student-auth/login', studentLoginLimit, async (req, res) => {
    try {
      const body = req.body as {
        code?: string;
        username?: string;
        password?: string;
      };
      const code = normalizeCode(body.code || '');
      const identifier = String(body.username || '').trim();
      const password = String(body.password || '');

      if (!code || code === 'UMUM' || !identifier || !password) {
        res.status(400).json({
          ok: false,
          error: 'Kode kelas, nama/username, dan password wajib diisi.',
        });
        return;
      }

      const authRes = await authenticateStudentAccount({
        code,
        identifier,
        password,
      });

      if (authRes.status === 'invalid') {
        res.status(401).json({
          ok: false,
          error: 'Kode kelas, nama/username, atau password siswa tidak cocok.',
        });
        return;
      }

      const { account, classroom, classroomId } = authRes;
      const token = signStudentToken({
        studentAccountId: account.id,
        classroomId,
        classroomCode: classroom.code,
        username: account.username,
        displayName: account.displayName,
      });

      setClassroomCache(classroom);
      setSessionCookie(req, res, token);

      res.json({
        ok: true,
        token,
        student: {
          id: account.id,
          username: account.username,
          displayName: account.displayName,
          classroomCode: classroom.code,
        },
        classroom: sanitizeClassroomForClient(classroom),
        activeFase: account.activeFase || classroom.fase,
        progress: account.progressData ?? null,
        customPackage: classroom.customPackage ?? null,
      });
    } catch (error: unknown) {
      console.error('Student login failed:', error);
      const message =
        error instanceof Error ? error.message : 'Gagal masuk akun siswa.';
      res.status(500).json({ ok: false, error: message });
    }
  });

  // Admin status & first-time setup / login / teacher account management
  app.get('/api/admin/status', apiReadLimit, async (_req, res) => {
    try {
      const hasAdmin = await hasAnyAdminAccount();
      res.json({ ok: true, needsSetup: !hasAdmin });
    } catch (error: unknown) {
      console.error('Admin status check failed:', error);
      res.status(500).json({ ok: false, error: 'Gagal memeriksa status admin.' });
    }
  });

  app.post('/api/admin/setup', studentLoginLimit, async (req, res) => {
    try {
      const body = req.body as {
        username?: string;
        displayName?: string;
        password?: string;
      };
      const username = normalizeStudentUsername(body.username || 'admin') || 'admin';
      const displayName = String(body.displayName || 'Admin Sekolah').trim().slice(0, 48);
      const password = String(body.password || '').trim();
      if (username.length < 3 || password.length < 6 || password.length > 64) {
        res.status(400).json({
          ok: false,
          error: 'Username minimal 3 karakter dan password minimal 6 karakter.',
        });
        return;
      }
      const created = await createInitialAdminAccount({
        username,
        displayName: displayName || 'Admin',
        password,
      });
      if (!created) {
        res.status(403).json({
          ok: false,
          error: 'Akun Admin utama sudah terdaftar. Silakan masuk dengan password Admin.',
        });
        return;
      }
      const token = signAdminToken({
        adminId: created.id,
        username: created.username,
        displayName: created.displayName,
      });
      setSessionCookie(req, res, token);
      res.json({
        ok: true,
        token,
        admin: {
          id: created.id,
          username: created.username,
          displayName: created.displayName,
        },
      });
    } catch (error: unknown) {
      console.error('Admin setup failed:', error);
      res.status(500).json({ ok: false, error: 'Gagal membuat akun admin.' });
    }
  });

  app.post('/api/admin/login', studentLoginLimit, async (req, res) => {
    try {
      const body = req.body as { username?: string; password?: string };
      const username = String(body.username || '').trim();
      const password = String(body.password || '');
      if (!username || !password) {
        res.status(400).json({ ok: false, error: 'Username dan password admin wajib diisi.' });
        return;
      }
      const admin = await authenticateAdminAccount({ username, password });
      if (!admin) {
        res.status(401).json({ ok: false, error: 'Username atau password Admin salah.' });
        return;
      }
      const token = signAdminToken({
        adminId: admin.id,
        username: admin.username,
        displayName: admin.displayName,
      });
      setSessionCookie(req, res, token);
      res.json({
        ok: true,
        token,
        admin: {
          id: admin.id,
          username: admin.username,
          displayName: admin.displayName,
        },
      });
    } catch (error: unknown) {
      console.error('Admin login failed:', error);
      res.status(500).json({ ok: false, error: 'Gagal masuk akun admin.' });
    }
  });

  app.post(
    '/api/admin/password',
    requireAdmin,
    apiWriteLimit,
    async (req: AuthRequest, res) => {
      try {
        const body = req.body as {
          username?: string;
          displayName?: string;
          newPassword?: string;
        };
        const username = body.username
          ? normalizeStudentUsername(body.username)
          : undefined;
        const displayName = body.displayName
          ? String(body.displayName).trim().slice(0, 48)
          : undefined;
        const newPassword = body.newPassword ? String(body.newPassword).trim() : undefined;

        if (username !== undefined && username.length < 3) {
          res.status(400).json({
            ok: false,
            error: 'Username admin minimal 3 karakter.',
          });
          return;
        }
        if (newPassword !== undefined && (newPassword.length < 6 || newPassword.length > 64)) {
          res.status(400).json({
            ok: false,
            error: 'Password baru minimal 6 karakter.',
          });
          return;
        }
        if (!username && !displayName && !newPassword) {
          res.status(400).json({
            ok: false,
            error: 'Tidak ada perubahan yang dikirim.',
          });
          return;
        }

        const updated = await updateAdminAccountCredentials({
          adminId: req.adminSession!.aid,
          username,
          displayName,
          newPassword,
        });
        if (!updated) {
          res.status(404).json({ ok: false, error: 'Akun admin tidak ditemukan.' });
          return;
        }
        const token = signAdminToken({
          adminId: updated.id,
          username: updated.username,
          displayName: updated.displayName,
        });
        setSessionCookie(req, res, token);
        res.json({
          ok: true,
          token,
          admin: {
            id: updated.id,
            username: updated.username,
            displayName: updated.displayName,
          },
        });
      } catch (error: unknown) {
        console.error('Admin credentials update failed:', error);
        res.status(500).json({ ok: false, error: 'Gagal memperbarui akun admin.' });
      }
    },
  );

  app.get(
    '/api/admin/teachers',
    requireAdmin,
    apiReadLimit,
    async (_req, res) => {
      try {
        const teachers = await listTeacherAccounts();
        res.json({ ok: true, teachers });
      } catch (error: unknown) {
        console.error('List teachers failed:', error);
        res.status(500).json({ ok: false, error: 'Gagal memuat daftar akun guru.' });
      }
    },
  );

  app.post(
    '/api/admin/teachers',
    requireAdmin,
    apiWriteLimit,
    async (req, res) => {
      try {
        const body = req.body as {
          teachers?: Array<{
            displayName?: string;
            username?: string;
            schoolName?: string;
            password?: string;
          }>;
          displayName?: string;
          username?: string;
          schoolName?: string;
          password?: string;
        };

        const rawEntries = Array.isArray(body.teachers)
          ? body.teachers.slice(0, 100)
          : [
              {
                displayName: body.displayName,
                username: body.username,
                schoolName: body.schoolName,
                password: body.password,
              },
            ];

        const cleanEntries: Array<{
          username: string;
          displayName: string;
          schoolName?: string;
          password: string;
        }> = [];
        const seen = new Set<string>();

        for (const item of rawEntries) {
          const displayName = String(item?.displayName || '').trim().slice(0, 60);
          const username = normalizeStudentUsername(
            item?.username || displayName || '',
          );
          const password = String(item?.password || '').trim();
          const schoolName =
            typeof item?.schoolName === 'string' ? item.schoolName.trim().slice(0, 80) : undefined;

          if (!displayName || username.length < 3 || password.length < 4 || password.length > 64) {
            continue;
          }
          if (seen.has(username)) continue;
          seen.add(username);
          cleanEntries.push({ username, displayName, schoolName, password });
        }

        if (cleanEntries.length === 0) {
          res.status(400).json({
            ok: false,
            error:
              'Isi nama guru, username (min 3 karakter), dan password (min 4 karakter).',
          });
          return;
        }

        const teachers = await upsertTeacherAccounts(cleanEntries);
        res.json({ ok: true, savedCount: cleanEntries.length, teachers });
      } catch (error: unknown) {
        console.error('Upsert teachers failed:', error);
        res.status(500).json({ ok: false, error: 'Gagal menyimpan akun guru.' });
      }
    },
  );

  app.patch(
    '/api/admin/teachers/:teacherId',
    requireAdmin,
    apiWriteLimit,
    async (req, res) => {
      try {
        const teacherId = Number(req.params.teacherId);
        if (!Number.isInteger(teacherId) || teacherId <= 0) {
          res.status(400).json({ ok: false, error: 'ID guru tidak valid.' });
          return;
        }
        const body = req.body as { isActive?: boolean };
        const teachers = await toggleTeacherAccountStatus(
          teacherId,
          body.isActive !== false,
        );
        res.json({ ok: true, teachers });
      } catch (error: unknown) {
        console.error('Toggle teacher status failed:', error);
        res.status(500).json({ ok: false, error: 'Gagal mengubah status akun guru.' });
      }
    },
  );

  app.delete(
    '/api/admin/teachers/:teacherId',
    requireAdmin,
    apiWriteLimit,
    async (req, res) => {
      try {
        const teacherId = Number(req.params.teacherId);
        if (!Number.isInteger(teacherId) || teacherId <= 0) {
          res.status(400).json({ ok: false, error: 'ID guru tidak valid.' });
          return;
        }
        await deleteTeacherAccount(teacherId);
        res.json({ ok: true });
      } catch (error: unknown) {
        console.error('Delete teacher failed:', error);
        res.status(500).json({ ok: false, error: 'Gagal menghapus akun guru.' });
      }
    },
  );

  // Teacher login using username/name + password created by Admin (no Gmail required)
  app.post('/api/teacher-auth/login', studentLoginLimit, async (req, res) => {
    try {
      const body = req.body as { username?: string; password?: string };
      const identifier = String(body.username || '').trim();
      const password = String(body.password || '');
      if (!identifier || !password) {
        res.status(400).json({
          ok: false,
          error: 'Username/nama guru dan password wajib diisi.',
        });
        return;
      }

      const teacher = await authenticateTeacherAccount({ identifier, password });
      if (!teacher) {
        res.status(401).json({
          ok: false,
          error: 'Username/nama guru atau password salah (atau akun dinonaktifkan).',
        });
        return;
      }

      const token = signTeacherToken({
        teacherId: teacher.id,
        username: teacher.username,
        displayName: teacher.displayName,
      });
      const classrooms = await listClassroomsByOwner({ teacherId: teacher.id });
      for (const c of classrooms) setClassroomCache(c);
      setSessionCookie(req, res, token);

      res.json({
        ok: true,
        token,
        teacher: {
          id: teacher.id,
          username: teacher.username,
          displayName: teacher.displayName,
          schoolName: teacher.schoolName,
        },
        classrooms: classrooms.map(sanitizeClassroomForClient),
      });
    } catch (error: unknown) {
      console.error('Teacher login failed:', error);
      res.status(500).json({ ok: false, error: 'Gagal masuk akun guru.' });
    }
  });

  // Load authenticated user's (Guru/Google OR Student account) cloud progress
  app.get(
    '/api/progress',
    requireAnyAuth,
    apiReadLimit,
    async (req: AuthRequest, res) => {
      try {
        if (req.studentSession) {
          const saved = await getStudentAccountProgressById(req.studentSession.sid);
          if (!saved) {
            res.status(404).json({ ok: false, error: 'Akun siswa tidak ditemukan.' });
            return;
          }
          res.json({
            ok: true,
            activeFase: saved.account.activeFase ?? saved.classroom.fase ?? 'sd-b',
            progress: saved.account.progressData ?? null,
            customPackage: saved.classroom.customPackage ?? null,
          });
          return;
        }

        if (req.teacherSession || req.adminSession) {
          res.json({ ok: true, activeFase: null, progress: null, customPackage: null });
          return;
        }

        const uid = req.user!.uid;
        const email = req.user!.email ?? '';
        const displayName =
          typeof req.user!.name === 'string' ? req.user!.name : null;

        const user = await getOrCreateUser(uid, email, displayName);
        const saved = await getStudentProgressByUserId(user.id);

        res.json({
          ok: true,
          user: {
            uid: user.uid,
            email: user.email,
            displayName: user.displayName,
          },
          activeFase: saved?.activeFase ?? null,
          progress: saved?.progressData ?? null,
          customPackage: saved?.customPackage ?? null,
        });
      } catch (error: unknown) {
        console.error('Failed to load progress:', error);
        const message =
          error instanceof Error ? error.message : 'Gagal memuat progres belajar.';
        res.status(500).json({ ok: false, error: message });
      }
    },
  );

  // Save authenticated user's (Guru/Google OR Student account) cloud progress
  app.put(
    '/api/progress',
    requireAnyAuth,
    apiWriteLimit,
    async (req: AuthRequest, res) => {
      try {
        const body = req.body as {
          activeFase?: GradePhaseId;
          progress?: unknown;
          customPackage?: unknown;
        };

        const activeFase: GradePhaseId =
          body.activeFase && VALID_FASES.has(body.activeFase)
            ? body.activeFase
            : 'sd-b';

        if (req.studentSession) {
          const fallbackId = `stu-acc-${req.studentSession.sid}`;
          const sanitizedProgress = sanitizePlayerProgress(body.progress, fallbackId);
          if (!sanitizedProgress) {
            res.status(400).json({ ok: false, error: 'Data progres tidak valid.' });
            return;
          }
          await saveStudentAccountProgress({
            studentAccountId: req.studentSession.sid,
            activeFase,
            progressData: {
              ...sanitizedProgress,
              studentId: fallbackId,
            },
          });
          res.json({ ok: true });
          return;
        }

        if (req.teacherSession || req.adminSession) {
          res.json({ ok: true });
          return;
        }

        const uid = req.user!.uid;
        const email = req.user!.email ?? '';
        const displayName =
          typeof req.user!.name === 'string' ? req.user!.name : null;

        const sanitizedProgress = sanitizePlayerProgress(body.progress, uid);
        if (!sanitizedProgress) {
          res.status(400).json({ ok: false, error: 'Data progres tidak valid.' });
          return;
        }

        const customPackage =
          body.customPackage === undefined
            ? undefined
            : body.customPackage === null
            ? null
            : sanitizeCustomPackage(body.customPackage);

        const user = await getOrCreateUser(uid, email, displayName);
        await saveStudentProgress({
          userId: user.id,
          activeFase,
          progressData: sanitizedProgress,
          customPackage,
        });

        res.json({ ok: true });
      } catch (error: unknown) {
        console.error('Failed to save progress:', error);
        const message =
          error instanceof Error ? error.message : 'Gagal menyimpan progres belajar.';
        res.status(500).json({ ok: false, error: message });
      }
    },
  );

  const resolveTeacherOwnerRef = async (
    req: AuthRequest,
  ): Promise<ClassroomOwnerRef> => {
    if (req.teacherSession) {
      return { teacherId: req.teacherSession.tid };
    }
    const uid = req.user!.uid;
    const email = req.user!.email ?? '';
    const displayName =
      typeof req.user!.name === 'string' ? req.user!.name : null;
    const user = await getOrCreateUser(uid, email, displayName);
    return { userId: user.id };
  };

  // List classrooms owned by the signed-in teacher
  app.get(
    '/api/classrooms/mine',
    requireAuth,
    apiReadLimit,
    async (req: AuthRequest, res) => {
      try {
        const owner = await resolveTeacherOwnerRef(req);
        const sessions = await listClassroomsByOwner(owner);
        for (const s of sessions) setClassroomCache(s);

        res.json({
          ok: true,
          classrooms: sessions.map(sanitizeClassroomForClient),
        });
      } catch (error: unknown) {
        console.error('Failed to list teacher classrooms:', error);
        const message =
          error instanceof Error ? error.message : 'Gagal memuat daftar kelas.';
        res.status(500).json({ ok: false, error: message });
      }
    },
  );

  // Create or update a teacher classroom session (ownership protected)
  app.post(
    '/api/classrooms',
    requireAuth,
    apiWriteLimit,
    async (req: AuthRequest, res) => {
      try {
        const owner = await resolveTeacherOwnerRef(req);

        const body = req.body as {
          code?: string;
          title?: string;
          teacherName?: string;
          fase?: GradePhaseId;
          customPackage?: unknown;
        };

        let code = normalizeCode(body.code || '');
        if (code === 'UMUM') {
          res
            .status(400)
            .json({ ok: false, error: 'Kode UMUM digunakan untuk ruang publik.' });
          return;
        }
        if (!code || code.length < 3) {
          code = `PAI-${Math.floor(100 + Math.random() * 900)}`;
        }

        const fase =
          body.fase && VALID_FASES.has(body.fase) ? body.fase : undefined;

        const customPackage =
          body.customPackage === undefined
            ? undefined
            : body.customPackage === null
            ? null
            : sanitizeCustomPackage(body.customPackage);

        const result = await upsertClassroom({
          code,
          ownerUserId: owner.userId,
          ownerTeacherId: owner.teacherId,
          title: body.title,
          teacherName: body.teacherName || req.teacherSession?.name,
          fase,
          customPackage,
        });

        if (result.conflict) {
          res.status(403).json({
            ok: false,
            error:
              'Kode kelas ini sudah digunakan guru lain. Silakan pilih kode kelas berbeda.',
          });
          return;
        }

        setClassroomCache(result.session);
        const sanitized = sanitizeClassroomForClient(result.session);
        broadcastRoom(code, {
          type: 'classroom:package_updated',
          classroom: sanitized,
        });

        res.json({ ok: true, classroom: sanitized });
      } catch (error: unknown) {
        console.error('Failed to upsert classroom:', error);
        const message =
          error instanceof Error ? error.message : 'Gagal menyimpan sesi kelas.';
        res.status(500).json({ ok: false, error: message });
      }
    },
  );

  // Rename/update a teacher-owned classroom (including safely changing its class code)
  app.patch(
    '/api/classrooms/:code',
    requireAuth,
    apiWriteLimit,
    async (req: AuthRequest, res) => {
      try {
        const currentCode = normalizeCode(req.params.code);
        if (!currentCode || currentCode === 'UMUM') {
          res.status(404).json({ ok: false, error: 'Kode kelas tidak ditemukan.' });
          return;
        }
        const owner = await resolveTeacherOwnerRef(req);
        const body = req.body as {
          newCode?: string;
          title?: string;
          teacherName?: string;
          fase?: GradePhaseId;
          customPackage?: unknown;
        };

        let newCode: string | undefined;
        if (typeof body.newCode === 'string' && body.newCode.trim()) {
          newCode = normalizeCode(body.newCode);
          if (newCode === 'UMUM') {
            res
              .status(400)
              .json({ ok: false, error: 'Kode UMUM digunakan untuk ruang publik.' });
            return;
          }
          if (newCode.length < 3) {
            res
              .status(400)
              .json({ ok: false, error: 'Kode kelas minimal 3 karakter.' });
            return;
          }
        }

        const fase =
          body.fase && VALID_FASES.has(body.fase) ? body.fase : undefined;

        const customPackage =
          body.customPackage === undefined
            ? undefined
            : body.customPackage === null
            ? null
            : sanitizeCustomPackage(body.customPackage);

        const result = await updateClassroomByCode({
          currentCode,
          newCode,
          owner,
          title: body.title,
          teacherName: body.teacherName,
          fase,
          customPackage,
        });

        if (result.status === 'not_found') {
          res.status(404).json({ ok: false, error: 'Kelas tidak ditemukan.' });
          return;
        }
        if (result.status === 'forbidden') {
          res.status(403).json({
            ok: false,
            error: 'Anda tidak memiliki akses untuk mengubah kelas ini.',
          });
          return;
        }
        if (result.status === 'code_taken') {
          res.status(409).json({
            ok: false,
            error: 'Kode kelas baru sudah digunakan kelas lain. Pilih kode lain.',
          });
          return;
        }

        if (result.previousCode !== result.session.code) {
          classroomCache.delete(result.previousCode);
        }
        setClassroomCache(result.session);
        const sanitized = sanitizeClassroomForClient(result.session);
        broadcastRoom(result.session.code, {
          type: 'classroom:package_updated',
          classroom: sanitized,
        });

        res.json({
          ok: true,
          previousCode: result.previousCode,
          classroom: sanitized,
        });
      } catch (error: unknown) {
        console.error('Failed to update classroom:', error);
        const message =
          error instanceof Error ? error.message : 'Gagal memperbarui kelas.';
        res.status(500).json({ ok: false, error: message });
      }
    },
  );

  // Delete a teacher-owned classroom (cascades its student accounts & records)
  app.delete(
    '/api/classrooms/:code',
    requireAuth,
    apiWriteLimit,
    async (req: AuthRequest, res) => {
      try {
        const code = normalizeCode(req.params.code);
        if (!code || code === 'UMUM') {
          res.status(404).json({ ok: false, error: 'Kode kelas tidak ditemukan.' });
          return;
        }
        const owner = await resolveTeacherOwnerRef(req);
        const result = await deleteClassroomByCode({ code, owner });

        if (result.status === 'not_found') {
          res.status(404).json({ ok: false, error: 'Kelas tidak ditemukan.' });
          return;
        }
        if (result.status === 'forbidden') {
          res.status(403).json({
            ok: false,
            error: 'Anda tidak memiliki akses untuk menghapus kelas ini.',
          });
          return;
        }

        classroomCache.delete(code);
        res.json({ ok: true, deletedCode: code });
      } catch (error: unknown) {
        console.error('Failed to delete classroom:', error);
        const message =
          error instanceof Error ? error.message : 'Gagal menghapus kelas.';
        res.status(500).json({ ok: false, error: message });
      }
    },
  );

  // List student login accounts in a teacher-owned classroom
  app.get(
    '/api/classrooms/:code/students',
    requireAuth,
    apiReadLimit,
    async (req: AuthRequest, res) => {
      try {
        const code = normalizeCode(req.params.code);
        if (!code || code === 'UMUM') {
          res.status(404).json({ ok: false, error: 'Kode kelas tidak ditemukan.' });
          return;
        }
        const owner = await resolveTeacherOwnerRef(req);
        const result = await listClassroomStudentAccounts({
          code,
          owner,
        });
        if (result.status === 'not_found') {
          res.status(404).json({ ok: false, error: 'Kode kelas tidak ditemukan.' });
          return;
        }
        if (result.status === 'forbidden') {
          res.status(403).json({
            ok: false,
            error: 'Anda tidak memiliki akses untuk mengelola siswa kelas ini.',
          });
          return;
        }
        res.json({ ok: true, accounts: result.accounts });
      } catch (error: unknown) {
        console.error('Failed to list student accounts:', error);
        const message =
          error instanceof Error ? error.message : 'Gagal memuat daftar akun siswa.';
        res.status(500).json({ ok: false, error: message });
      }
    },
  );

  // Create or update student login accounts (single or bulk list) in a teacher-owned classroom
  app.post(
    '/api/classrooms/:code/students',
    requireAuth,
    apiWriteLimit,
    async (req: AuthRequest, res) => {
      try {
        const code = normalizeCode(req.params.code);
        if (!code || code === 'UMUM') {
          res.status(404).json({ ok: false, error: 'Kode kelas tidak ditemukan.' });
          return;
        }

        const body = req.body as {
          students?: Array<{
            displayName?: string;
            username?: string;
            password?: string;
          }>;
          displayName?: string;
          username?: string;
          password?: string;
        };

        const rawEntries = Array.isArray(body.students)
          ? body.students.slice(0, 100)
          : [{ displayName: body.displayName, username: body.username, password: body.password }];

        const cleanEntries: Array<{
          username: string;
          displayName: string;
          password: string;
        }> = [];
        const seenUsernames = new Set<string>();

        for (const item of rawEntries) {
          const displayName = String(item?.displayName || '').trim().slice(0, 48);
          const rawUsername = String(item?.username || displayName || '').trim();
          const username = normalizeStudentUsername(rawUsername);
          const password = String(item?.password || '').trim();

          if (!displayName || username.length < 2 || password.length < 4 || password.length > 64) {
            continue;
          }
          if (seenUsernames.has(username)) continue;
          seenUsernames.add(username);
          cleanEntries.push({ username, displayName, password });
        }

        if (cleanEntries.length === 0) {
          res.status(400).json({
            ok: false,
            error:
              'Isi nama siswa, username (min 2 karakter), dan password (min 4 karakter).',
          });
          return;
        }

        const owner = await resolveTeacherOwnerRef(req);

        const result = await upsertClassroomStudentAccounts({
          code,
          owner,
          entries: cleanEntries,
        });

        if (result.status === 'not_found') {
          res.status(404).json({ ok: false, error: 'Kode kelas belum terdaftar.' });
          return;
        }
        if (result.status === 'forbidden') {
          res.status(403).json({
            ok: false,
            error: 'Anda tidak memiliki akses untuk mengelola siswa kelas ini.',
          });
          return;
        }

        res.json({
          ok: true,
          savedCount: cleanEntries.length,
          accounts: result.accounts,
        });
      } catch (error: unknown) {
        console.error('Failed to save student accounts:', error);
        const message =
          error instanceof Error ? error.message : 'Gagal menyimpan akun siswa.';
        res.status(500).json({ ok: false, error: message });
      }
    },
  );

  // Delete a student login account from a teacher-owned classroom
  app.delete(
    '/api/classrooms/:code/students/:accountId',
    requireAuth,
    apiWriteLimit,
    async (req: AuthRequest, res) => {
      try {
        const code = normalizeCode(req.params.code);
        const accountId = Number(req.params.accountId);
        if (!code || !Number.isInteger(accountId) || accountId <= 0) {
          res.status(400).json({ ok: false, error: 'Parameter akun tidak valid.' });
          return;
        }

        const owner = await resolveTeacherOwnerRef(req);

        const status = await deleteClassroomStudentAccount({
          code,
          owner,
          studentAccountId: accountId,
        });

        if (status === 'not_found') {
          res.status(404).json({ ok: false, error: 'Kelas tidak ditemukan.' });
          return;
        }
        if (status === 'forbidden') {
          res.status(403).json({ ok: false, error: 'Akses ditolak.' });
          return;
        }
        res.json({ ok: true });
      } catch (error: unknown) {
        console.error('Failed to delete student account:', error);
        const message =
          error instanceof Error ? error.message : 'Gagal menghapus akun siswa.';
        res.status(500).json({ ok: false, error: message });
      }
    },
  );

  // Fetch classroom info & live student roster
  app.get(
    '/api/classrooms/:code',
    requireAnyAuth,
    apiReadLimit,
    async (req: AuthRequest, res) => {
      try {
        const code = normalizeCode(req.params.code);
        if (!code || code === 'UMUM') {
          res.status(404).json({ ok: false, error: 'Kode kelas tidak ditemukan.' });
          return;
        }
        if (req.studentSession && req.studentSession.code !== code) {
          res.status(403).json({
            ok: false,
            error: 'Akun siswa ini terdaftar di kelas lain.',
          });
          return;
        }
        const session = await getClassroomByCode(code);
        if (!session) {
          res.status(404).json({ ok: false, error: 'Kode kelas tidak ditemukan.' });
          return;
        }
        setClassroomCache(session);
        res.json({ ok: true, classroom: sanitizeClassroomForClient(session) });
      } catch (error: unknown) {
        console.error('Failed to fetch classroom:', error);
        const message =
          error instanceof Error ? error.message : 'Gagal memuat data kelas.';
        res.status(500).json({ ok: false, error: message });
      }
    },
  );

  const handleMemberUpsert = async (
    req: AuthRequest,
    res: express.Response,
    notFoundError: string,
  ) => {
    try {
      const code = normalizeCode(req.params.code);
      if (!code || code === 'UMUM') {
        res.status(404).json({ ok: false, error: notFoundError });
        return;
      }

      if (req.studentSession && req.studentSession.code !== code) {
        res.status(403).json({
          ok: false,
          error: 'Akun siswa hanya dapat menyinkronkan nilai ke kelasnya sendiri.',
        });
        return;
      }

      const body = req.body as Partial<ClassroomStudentRecord>;
      const weakTopics = Array.isArray(body.weakTopics)
        ? body.weakTopics
            .filter((t): t is string => typeof t === 'string')
            .slice(0, 10)
            .map((t) => t.slice(0, 80))
        : [];

      let session: ClassroomSession | null = null;
      if (req.studentSession) {
        const stuId = `stu-acc-${req.studentSession.sid}`;
        session = await upsertClassroomMember({
          code,
          studentAccountId: req.studentSession.sid,
          studentId: stuId,
          name: String(
            body.name || req.studentSession.name || req.studentSession.uname,
          ).slice(0, 24),
          avatar: sanitizeAvatar(body.avatar),
          level: safeInt(body.level, 1, 1, 999),
          xp: safeInt(body.xp, 0, 0, 10_000_000),
          coins: safeInt(body.coins, 60, 0, 10_000_000),
          buildingsDone: safeInt(body.buildingsDone, 0, 0, 10_000),
          avgScore: safeInt(body.avgScore, 0, 0, 100),
          bestArena: safeInt(body.bestArena, 0, 0, 1_000_000),
          booksCount: safeInt(body.booksCount, 0, 0, 10_000),
          kavlingCount: safeInt(body.kavlingCount, 0, 0, 1_000),
          weakTopics,
        });
      } else {
        const uid = req.user!.uid;
        const email = req.user!.email ?? '';
        const displayName =
          typeof req.user!.name === 'string' ? req.user!.name : null;

        const studentId = String(body.studentId || uid).slice(0, 64);
        if (!studentId) {
          res.status(400).json({ ok: false, error: 'studentId wajib diisi.' });
          return;
        }
        const user = await getOrCreateUser(uid, email, displayName);
        session = await upsertClassroomMember({
          code,
          userId: user.id,
          studentId,
          name: String(body.name || displayName || 'Siswa').slice(0, 24),
          avatar: sanitizeAvatar(body.avatar),
          level: safeInt(body.level, 1, 1, 999),
          xp: safeInt(body.xp, 0, 0, 10_000_000),
          coins: safeInt(body.coins, 60, 0, 10_000_000),
          buildingsDone: safeInt(body.buildingsDone, 0, 0, 10_000),
          avgScore: safeInt(body.avgScore, 0, 0, 100),
          bestArena: safeInt(body.bestArena, 0, 0, 1_000_000),
          booksCount: safeInt(body.booksCount, 0, 0, 10_000),
          kavlingCount: safeInt(body.kavlingCount, 0, 0, 1_000),
          weakTopics,
        });
      }

      if (!session) {
        res.status(404).json({ ok: false, error: notFoundError });
        return;
      }

      setClassroomCache(session);
      const sanitized = sanitizeClassroomForClient(session);
      broadcastRoom(code, {
        type: 'classroom:roster_update',
        classroom: sanitized,
      });
      res.json({ ok: true, classroom: sanitized });
    } catch (error: unknown) {
      console.error('Failed to sync classroom member:', error);
      const message =
        error instanceof Error ? error.message : 'Gagal menyinkronkan data siswa.';
      res.status(500).json({ ok: false, error: message });
    }
  };

  // Student joins classroom
  app.post(
    '/api/classrooms/:code/join',
    requireAnyAuth,
    apiWriteLimit,
    (req: AuthRequest, res) =>
      handleMemberUpsert(
        req,
        res,
        'Kode kelas belum terdaftar. Minta kode resmi dari gurumu atau gunakan Ruang Publik.',
      ),
  );

  // Sync student score & progress to classroom
  app.post(
    '/api/classrooms/:code/sync',
    requireAnyAuth,
    apiWriteLimit,
    (req: AuthRequest, res) =>
      handleMemberUpsert(req, res, 'Kelas tidak ditemukan.'),
  );

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: 32 * 1024,
  });

  server.on('upgrade', (request, socket, head) => {
    const urlPath = request.url || '';
    if (urlPath.startsWith('/ws')) {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } else if (IS_PROD) {
      socket.destroy();
    }
  });

  wss.on('connection', (ws) => {
    let activePeer: PeerConnection | null = null;

    const detachPeer = () => {
      if (!activePeer) return;
      const roomCode = activePeer.room;
      const studentId = activePeer.studentId;
      const roomMap = rooms.get(roomCode);
      if (roomMap && roomMap.get(studentId)?.ws === ws) {
        roomMap.delete(studentId);
        if (roomMap.size === 0) {
          rooms.delete(roomCode);
        }
        broadcastRoom(roomCode, { type: 'peer:left', studentId }, studentId);
        void broadcastRosterFromDbOrCache(roomCode);
      }
      activePeer = null;
    };

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(String(raw)) as {
          type: string;
          room?: string;
          studentId?: string;
          name?: string;
          avatar?: AvatarConfig;
          activePet?: PetId;
          level?: number;
          worldId?: WorldId;
          zoneId?: ZoneId;
          x?: number;
          y?: number;
          z?: number;
          yaw?: number;
          moving?: boolean;
          swimming?: boolean;
          emoteId?: EmoteId;
          text?: string;
        };

        if (msg.type === 'player:join' && msg.studentId) {
          const nextRoom = normalizeCode(msg.room || 'UMUM') || 'UMUM';
          if (activePeer && activePeer.room !== nextRoom) {
            detachPeer();
          }

          const roomMap = getRoom(nextRoom);
          const studentId = String(msg.studentId).slice(0, 64);
          if (!roomMap.has(studentId) && roomMap.size >= MAX_PEERS_PER_ROOM) {
            return;
          }

          const worldId: WorldId =
            msg.worldId && VALID_WORLDS.has(msg.worldId) ? msg.worldId : 'madinah';
          const zoneId: ZoneId | undefined =
            msg.zoneId && VALID_ZONES.has(msg.zoneId) ? msg.zoneId : undefined;
          const activePet: PetId =
            msg.activePet && VALID_PETS.has(msg.activePet)
              ? msg.activePet
              : 'merpati';

          const peer: PeerConnection = {
            ws,
            room: nextRoom,
            studentId,
            name: String(msg.name || msg.avatar?.name || 'Siswa').slice(0, 24),
            avatar: sanitizeAvatar(msg.avatar),
            activePet,
            level: safeInt(msg.level, 1, 1, 999),
            worldId,
            zoneId,
            x: safeCoord(msg.x, 0),
            y: safeCoord(msg.y, 0),
            z: safeCoord(msg.z, -6),
            yaw: safeCoord(msg.yaw, 0),
            moving: Boolean(msg.moving),
            swimming: Boolean(msg.swimming),
            lastMoveAt: 0,
            lastEmoteAt: 0,
          };

          activePeer = peer;
          roomMap.set(peer.studentId, peer);

          const peersList = Array.from(roomMap.values())
            .filter((p) => p.studentId !== peer.studentId)
            .map(serializePeer);
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(
              JSON.stringify({
                type: 'room:snapshot',
                room: nextRoom,
                peers: peersList,
              }),
            );
          }
          broadcastRoom(
            nextRoom,
            { type: 'peer:joined', peer: serializePeer(peer) },
            peer.studentId,
          );
          void broadcastRosterFromDbOrCache(nextRoom);
        } else if (msg.type === 'player:move' && activePeer) {
          const now = Date.now();
          if (now - activePeer.lastMoveAt < 40) return;
          activePeer.lastMoveAt = now;

          if (msg.worldId && VALID_WORLDS.has(msg.worldId)) {
            activePeer.worldId = msg.worldId;
          }
          activePeer.zoneId =
            msg.zoneId && VALID_ZONES.has(msg.zoneId) ? msg.zoneId : undefined;
          if (typeof msg.x === 'number') activePeer.x = safeCoord(msg.x, activePeer.x);
          if (typeof msg.y === 'number') activePeer.y = safeCoord(msg.y, activePeer.y);
          if (typeof msg.z === 'number') activePeer.z = safeCoord(msg.z, activePeer.z);
          if (typeof msg.yaw === 'number') {
            activePeer.yaw = safeCoord(msg.yaw, activePeer.yaw);
          }
          activePeer.moving = Boolean(msg.moving);
          activePeer.swimming = Boolean(msg.swimming);
          if (msg.avatar) activePeer.avatar = sanitizeAvatar(msg.avatar);
          if (msg.activePet && VALID_PETS.has(msg.activePet)) {
            activePeer.activePet = msg.activePet;
          }
          if (typeof msg.level === 'number') {
            activePeer.level = safeInt(msg.level, activePeer.level, 1, 999);
          }
          if (msg.name) activePeer.name = String(msg.name).slice(0, 24);

          broadcastRoom(
            activePeer.room,
            { type: 'peer:moved', peer: serializePeer(activePeer) },
            activePeer.studentId,
          );
        } else if (
          msg.type === 'player:emote' &&
          activePeer &&
          msg.emoteId &&
          VALID_EMOTES.has(msg.emoteId) &&
          msg.text
        ) {
          const now = Date.now();
          if (now - activePeer.lastEmoteAt < 800) return;
          activePeer.lastEmoteAt = now;

          broadcastRoom(activePeer.room, {
            type: 'peer:emote',
            studentId: activePeer.studentId,
            emoteId: msg.emoteId,
            text: String(msg.text).slice(0, 40),
          });
        } else if (msg.type === 'player:leave') {
          detachPeer();
        }
      } catch {
        // Ignore malformed socket frames
      }
    });

    ws.on('close', detachPeer);
    ws.on('error', detachPeer);
  });

  const shutdown = () => {
    wss.close();
    server.close(() => {
      process.exit(0);
    });
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`NusaIman 3D server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
