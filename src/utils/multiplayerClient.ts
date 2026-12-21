import {
  AvatarConfig,
  ClassroomSession,
  ClassroomStudentRecord,
  EmoteId,
  GradePhaseId,
  PaiPackage,
  PeerPlayerState,
  PetId,
  PlayerProgress,
  WorldId,
  ZoneId,
} from '../types/pai';
import { auth, authFetch, getStudentSessionToken } from '../lib/firebase';
import { isSupabaseEnabled } from '../lib/supabaseClient';
import {
  sbCreateClassroom,
  sbDeleteAdminTeacher,
  sbDeleteClassroom,
  sbDeleteClassroomStudent,
  sbFetchAdminStatus,
  sbFetchAdminTeachers,
  sbFetchClassroom,
  sbFetchClassroomStudents,
  sbFetchCloudProgress,
  sbFetchCurrentSession,
  sbFetchMyClassrooms,
  sbLogoutSession,
  sbSaveAdminTeachers,
  sbSaveClassroomStudents,
  sbSaveCloudProgress,
  sbSetupAdmin,
  sbStudentLogin,
  sbTeacherLogin,
  sbToggleAdminTeacher,
  sbUnifiedLogin,
  sbUpdateAdminPassword,
  sbUpdateClassroom,
  sbUpsertClassroomMember,
  SupabaseRealtimeRoom,
} from '../lib/supabaseBackend';

export interface CreateClassroomPayload {
  code?: string;
  title: string;
  teacherName: string;
  fase: GradePhaseId;
  customPackage?: PaiPackage | null;
}

export interface CloudProgressPayload {
  activeFase: GradePhaseId;
  progress: PlayerProgress;
  customPackage?: PaiPackage | null;
}

export interface CloudProgressResponse {
  ok: boolean;
  activeFase?: GradePhaseId | null;
  progress?: PlayerProgress | null;
  customPackage?: PaiPackage | null;
  error?: string;
}

export interface StudentSessionInfo {
  id: number;
  username: string;
  displayName: string;
  classroomCode: string;
}

export interface StudentLoginResponse {
  ok: boolean;
  token?: string;
  student?: StudentSessionInfo;
  classroom?: ClassroomSession;
  activeFase?: GradePhaseId;
  progress?: PlayerProgress | null;
  customPackage?: PaiPackage | null;
  error?: string;
}

export interface TeacherSessionInfo {
  id: number;
  username: string;
  displayName: string;
  schoolName?: string;
}

export interface TeacherLoginResponse {
  ok: boolean;
  token?: string;
  teacher?: TeacherSessionInfo;
  classrooms?: ClassroomSession[];
  error?: string;
}

export interface AdminSessionInfo {
  id: number;
  username: string;
  displayName: string;
}

export interface AdminAuthResponse {
  ok: boolean;
  token?: string;
  admin?: AdminSessionInfo;
  error?: string;
}

export interface TeacherAccountItem {
  id: number;
  username: string;
  displayName: string;
  schoolName: string;
  isActive: boolean;
  classCount: number;
  createdAt: number;
  updatedAt: number;
}

export interface ClassroomStudentAccountItem {
  id: number;
  username: string;
  displayName: string;
  hasProgress: boolean;
  createdAt: number;
  updatedAt: number;
}

async function safeAuthJson<T>(
  input: string,
  init: RequestInit = {},
): Promise<T & { ok?: boolean; error?: string }> {
  if (!getStudentSessionToken()) {
    await auth.authStateReady();
    if (!auth.currentUser) {
      return {
        ok: false,
        error: 'Silakan masuk terlebih dahulu.',
      } as T & { ok?: boolean; error?: string };
    }
  }
  const res = await authFetch(input, init);
  return res.json();
}

export async function fetchAdminStatusApi(): Promise<{
  ok: boolean;
  needsSetup?: boolean;
  error?: string;
}> {
  if (isSupabaseEnabled) return sbFetchAdminStatus();
  const res = await fetch('/api/admin/status');
  return res.json();
}

export async function setupAdminApi(payload: {
  username: string;
  displayName: string;
  password: string;
}): Promise<AdminAuthResponse> {
  if (isSupabaseEnabled) return sbSetupAdmin(payload);
  const res = await fetch('/api/admin/setup', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'ImanVerse' },
    body: JSON.stringify(payload),
  });
  return res.json();
}

export async function adminLoginApi(payload: {
  username: string;
  password: string;
}): Promise<AdminAuthResponse> {
  if (isSupabaseEnabled) {
    const res = await sbUnifiedLogin(payload);
    if (!res.ok) return { ok: false, error: res.error };
    if (res.role !== 'admin') return { ok: false, error: 'Akun ini bukan akun Admin.' };
    return { ok: true, token: res.token, admin: res.admin };
  }
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'ImanVerse' },
    body: JSON.stringify(payload),
  });
  return res.json();
}

export interface UnifiedLoginResponse {
  ok: boolean;
  authenticated?: boolean;
  role?: 'admin' | 'guru' | 'siswa';
  token?: string;
  admin?: AdminSessionInfo;
  teacher?: TeacherSessionInfo;
  classrooms?: ClassroomSession[];
  student?: StudentSessionInfo;
  classroom?: ClassroomSession;
  activeFase?: GradePhaseId;
  progress?: PlayerProgress | null;
  customPackage?: PaiPackage | null;
  error?: string;
}

export async function unifiedLoginApi(payload: {
  username: string;
  password: string;
  code?: string;
}): Promise<UnifiedLoginResponse> {
  if (isSupabaseEnabled) return sbUnifiedLogin(payload);
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'ImanVerse' },
    body: JSON.stringify(payload),
  });
  return res.json();
}

export async function fetchCurrentSessionApi(): Promise<UnifiedLoginResponse> {
  if (isSupabaseEnabled) return sbFetchCurrentSession();
  const res = await fetch('/api/auth/session', {
    method: 'GET',
    credentials: 'same-origin',
    headers: { 'X-Requested-With': 'ImanVerse' },
  });
  return res.json();
}

export async function logoutSessionApi(): Promise<{ ok: boolean }> {
  if (isSupabaseEnabled) return sbLogoutSession();
  const res = await fetch('/api/auth/logout', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'ImanVerse' },
  });
  return res.json();
}

export async function updateAdminPasswordApi(payload: {
  username?: string;
  displayName?: string;
  newPassword?: string;
}): Promise<AdminAuthResponse> {
  if (isSupabaseEnabled) return sbUpdateAdminPassword(payload);
  return safeAuthJson<AdminAuthResponse>('/api/admin/password', {
    method: 'POST',
    body: JSON.stringify(payload),
  }) as Promise<AdminAuthResponse>;
}

export async function fetchAdminTeachersApi(): Promise<{
  ok: boolean;
  teachers?: TeacherAccountItem[];
  error?: string;
}> {
  if (isSupabaseEnabled) return sbFetchAdminTeachers();
  return safeAuthJson('/api/admin/teachers');
}

export async function saveAdminTeachersApi(
  teachers: Array<{
    displayName: string;
    username?: string;
    schoolName?: string;
    password: string;
  }>,
): Promise<{
  ok: boolean;
  savedCount?: number;
  teachers?: TeacherAccountItem[];
  error?: string;
}> {
  if (isSupabaseEnabled) return sbSaveAdminTeachers(teachers);
  return safeAuthJson('/api/admin/teachers', {
    method: 'POST',
    body: JSON.stringify({ teachers }),
  });
}

export async function toggleAdminTeacherStatusApi(
  teacherId: number,
  isActive: boolean,
): Promise<{ ok: boolean; teachers?: TeacherAccountItem[]; error?: string }> {
  if (isSupabaseEnabled) return sbToggleAdminTeacher(teacherId, isActive);
  return safeAuthJson(`/api/admin/teachers/${teacherId}`, {
    method: 'PATCH',
    body: JSON.stringify({ isActive }),
  });
}

export async function deleteAdminTeacherApi(teacherId: number): Promise<{
  ok: boolean;
  error?: string;
}> {
  if (isSupabaseEnabled) return sbDeleteAdminTeacher(teacherId);
  return safeAuthJson(`/api/admin/teachers/${teacherId}`, {
    method: 'DELETE',
  });
}

export async function teacherLoginApi(payload: {
  username: string;
  password: string;
}): Promise<TeacherLoginResponse> {
  if (isSupabaseEnabled) return sbTeacherLogin(payload);
  const res = await fetch('/api/teacher-auth/login', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'ImanVerse' },
    body: JSON.stringify(payload),
  });
  return res.json();
}

export async function studentLoginApi(payload: {
  code: string;
  username: string;
  password: string;
}): Promise<StudentLoginResponse> {
  if (isSupabaseEnabled) return sbStudentLogin(payload);
  const res = await fetch('/api/student-auth/login', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'ImanVerse' },
    body: JSON.stringify(payload),
  });
  return res.json();
}

export async function fetchClassroomStudentsApi(code: string): Promise<{
  ok: boolean;
  accounts?: ClassroomStudentAccountItem[];
  error?: string;
}> {
  if (isSupabaseEnabled) return sbFetchClassroomStudents(code);
  const clean = code.trim().toUpperCase();
  return safeAuthJson<{
    ok: boolean;
    accounts?: ClassroomStudentAccountItem[];
    error?: string;
  }>(`/api/classrooms/${encodeURIComponent(clean)}/students`) as Promise<{
    ok: boolean;
    accounts?: ClassroomStudentAccountItem[];
    error?: string;
  }>;
}

export async function saveClassroomStudentsApi(
  code: string,
  students: Array<{ displayName: string; username?: string; password: string }>,
): Promise<{
  ok: boolean;
  savedCount?: number;
  accounts?: ClassroomStudentAccountItem[];
  error?: string;
}> {
  if (isSupabaseEnabled) return sbSaveClassroomStudents(code, students);
  const clean = code.trim().toUpperCase();
  return safeAuthJson<{
    ok: boolean;
    savedCount?: number;
    accounts?: ClassroomStudentAccountItem[];
    error?: string;
  }>(`/api/classrooms/${encodeURIComponent(clean)}/students`, {
    method: 'POST',
    body: JSON.stringify({ students }),
  }) as Promise<{
    ok: boolean;
    savedCount?: number;
    accounts?: ClassroomStudentAccountItem[];
    error?: string;
  }>;
}

export async function deleteClassroomStudentApi(
  code: string,
  accountId: number,
): Promise<{ ok: boolean; error?: string }> {
  if (isSupabaseEnabled) return sbDeleteClassroomStudent(code, accountId);
  const clean = code.trim().toUpperCase();
  return safeAuthJson<{ ok: boolean; error?: string }>(
    `/api/classrooms/${encodeURIComponent(clean)}/students/${accountId}`,
    { method: 'DELETE' },
  ) as Promise<{ ok: boolean; error?: string }>;
}

export async function fetchCloudProgressApi(): Promise<CloudProgressResponse> {
  if (isSupabaseEnabled) return sbFetchCloudProgress();
  return safeAuthJson<CloudProgressResponse>('/api/progress');
}

export async function saveCloudProgressApi(
  payload: CloudProgressPayload,
): Promise<{ ok: boolean; error?: string }> {
  if (isSupabaseEnabled) return sbSaveCloudProgress(payload);
  return safeAuthJson<{ ok: boolean; error?: string }>('/api/progress', {
    method: 'PUT',
    body: JSON.stringify(payload),
  }) as Promise<{ ok: boolean; error?: string }>;
}

export async function fetchMyClassroomsApi(): Promise<{
  ok: boolean;
  classrooms?: ClassroomSession[];
  error?: string;
}> {
  if (isSupabaseEnabled) return sbFetchMyClassrooms();
  return safeAuthJson<{
    ok: boolean;
    classrooms?: ClassroomSession[];
    error?: string;
  }>('/api/classrooms/mine') as Promise<{
    ok: boolean;
    classrooms?: ClassroomSession[];
    error?: string;
  }>;
}

export async function createClassroomApi(
  payload: CreateClassroomPayload,
): Promise<{ ok: boolean; classroom?: ClassroomSession; error?: string }> {
  if (isSupabaseEnabled) return sbCreateClassroom(payload);
  return safeAuthJson<{
    ok: boolean;
    classroom?: ClassroomSession;
    error?: string;
  }>('/api/classrooms', {
    method: 'POST',
    body: JSON.stringify(payload),
  }) as Promise<{ ok: boolean; classroom?: ClassroomSession; error?: string }>;
}

export async function updateClassroomApi(
  currentCode: string,
  payload: {
    newCode?: string;
    title?: string;
    teacherName?: string;
    fase?: GradePhaseId;
    customPackage?: PaiPackage | null;
  },
): Promise<{
  ok: boolean;
  previousCode?: string;
  classroom?: ClassroomSession;
  error?: string;
}> {
  if (isSupabaseEnabled) return sbUpdateClassroom(currentCode, payload);
  const clean = currentCode.trim().toUpperCase();
  return safeAuthJson<{
    ok: boolean;
    previousCode?: string;
    classroom?: ClassroomSession;
    error?: string;
  }>(`/api/classrooms/${encodeURIComponent(clean)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  }) as Promise<{
    ok: boolean;
    previousCode?: string;
    classroom?: ClassroomSession;
    error?: string;
  }>;
}

export async function deleteClassroomApi(
  code: string,
): Promise<{ ok: boolean; deletedCode?: string; error?: string }> {
  if (isSupabaseEnabled) return sbDeleteClassroom(code);
  const clean = code.trim().toUpperCase();
  return safeAuthJson<{ ok: boolean; deletedCode?: string; error?: string }>(
    `/api/classrooms/${encodeURIComponent(clean)}`,
    {
      method: 'DELETE',
    },
  ) as Promise<{ ok: boolean; deletedCode?: string; error?: string }>;
}

export async function fetchClassroomApi(
  code: string,
): Promise<{ ok: boolean; classroom?: ClassroomSession; error?: string }> {
  if (isSupabaseEnabled) return sbFetchClassroom(code);
  const clean = code.trim().toUpperCase();
  return safeAuthJson<{
    ok: boolean;
    classroom?: ClassroomSession;
    error?: string;
  }>(`/api/classrooms/${encodeURIComponent(clean)}`) as Promise<{
    ok: boolean;
    classroom?: ClassroomSession;
    error?: string;
  }>;
}

export function buildStudentRosterPayload(
  progress: PlayerProgress,
): ClassroomStudentRecord {
  const buildingsDone = Object.values(progress.completedBuildings).filter(
    (s) => s >= 60,
  ).length;
  const avgScore = progress.history.length
    ? Math.round(
        progress.history.reduce((sum, h) => sum + h.score, 0) /
          progress.history.length,
      )
    : 0;
  const bestArena = Math.max(0, ...Object.values(progress.arenaBest));
  const weakTopics = Object.entries(progress.topicErrors)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([t]) => t);

  return {
    studentId: progress.studentId,
    name: progress.avatar.name,
    avatar: progress.avatar,
    level: progress.level,
    xp: progress.xp,
    coins: progress.coins,
    buildingsDone,
    avgScore,
    bestArena,
    booksCount: progress.collectedBooks.length,
    kavlingCount: progress.kavlingPlot.length,
    weakTopics,
    lastActive: Date.now(),
  };
}

export async function joinClassroomApi(
  code: string,
  progress: PlayerProgress,
): Promise<{ ok: boolean; classroom?: ClassroomSession; error?: string }> {
  if (isSupabaseEnabled) {
    return sbUpsertClassroomMember(code, buildStudentRosterPayload(progress));
  }
  const clean = code.trim().toUpperCase();
  return safeAuthJson<{
    ok: boolean;
    classroom?: ClassroomSession;
    error?: string;
  }>(`/api/classrooms/${encodeURIComponent(clean)}/join`, {
    method: 'POST',
    body: JSON.stringify(buildStudentRosterPayload(progress)),
  }) as Promise<{ ok: boolean; classroom?: ClassroomSession; error?: string }>;
}

export async function syncClassroomProgressApi(
  code: string,
  progress: PlayerProgress,
): Promise<{ ok: boolean; classroom?: ClassroomSession; error?: string }> {
  if (isSupabaseEnabled) {
    return sbUpsertClassroomMember(code, buildStudentRosterPayload(progress));
  }
  const clean = code.trim().toUpperCase();
  return safeAuthJson<{
    ok: boolean;
    classroom?: ClassroomSession;
    error?: string;
  }>(`/api/classrooms/${encodeURIComponent(clean)}/sync`, {
    method: 'POST',
    body: JSON.stringify(buildStudentRosterPayload(progress)),
  }) as Promise<{ ok: boolean; classroom?: ClassroomSession; error?: string }>;
}

export interface RoomJoinOptions {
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
}

class MultiplayerClient {
  private ws: WebSocket | null = null;
  private sbRoom: SupabaseRealtimeRoom | null = isSupabaseEnabled
    ? new SupabaseRealtimeRoom()
    : null;
  private reconnectTimer: number | null = null;
  private lastMoveSent = 0;
  private activeJoin: RoomJoinOptions | null = null;
  private peersMap = new Map<string, PeerPlayerState>();

  private peersListener: ((peers: PeerPlayerState[]) => void) | null = null;
  private classroomListener: ((c: ClassroomSession) => void) | null = null;
  private connectedListener: ((ok: boolean) => void) | null = null;

  public subscribe(handlers: {
    onPeersChange: (peers: PeerPlayerState[]) => void;
    onClassroomUpdate?: (c: ClassroomSession) => void;
    onConnectionChange?: (ok: boolean) => void;
  }) {
    if (this.sbRoom) {
      this.sbRoom.subscribe(handlers);
      return;
    }
    this.peersListener = handlers.onPeersChange;
    this.classroomListener = handlers.onClassroomUpdate || null;
    this.connectedListener = handlers.onConnectionChange || null;
  }

  public connect(options: RoomJoinOptions) {
    if (this.sbRoom) {
      this.sbRoom.connect(options);
      return;
    }
    this.activeJoin = options;
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'player:join', ...options }));
      return;
    }
    if (this.ws && this.ws.readyState === WebSocket.CONNECTING) {
      return;
    }
    this.openSocket();
  }

  private openSocket() {
    if (typeof window === 'undefined' || !this.activeJoin) return;
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws`;

    try {
      const ws = new WebSocket(url);
      this.ws = ws;

      ws.onopen = () => {
        this.connectedListener?.(true);
        if (this.activeJoin) {
          ws.send(JSON.stringify({ type: 'player:join', ...this.activeJoin }));
        }
      };

      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(String(evt.data));
          if (msg.type === 'room:snapshot' && Array.isArray(msg.peers)) {
            this.peersMap.clear();
            msg.peers.forEach((p: PeerPlayerState) => {
              this.peersMap.set(p.studentId, p);
            });
            this.emitPeers();
          } else if (msg.type === 'peer:joined' && msg.peer) {
            this.peersMap.set(msg.peer.studentId, msg.peer);
            this.emitPeers();
          } else if (msg.type === 'peer:moved' && msg.peer) {
            const existing = this.peersMap.get(msg.peer.studentId);
            this.peersMap.set(msg.peer.studentId, {
              ...msg.peer,
              emote: existing?.emote || null,
            });
            this.emitPeers();
          } else if (msg.type === 'peer:left' && msg.studentId) {
            this.peersMap.delete(msg.studentId);
            this.emitPeers();
          } else if (msg.type === 'peer:emote' && msg.studentId) {
            const existing = this.peersMap.get(msg.studentId);
            if (existing) {
              this.peersMap.set(msg.studentId, {
                ...existing,
                emote: {
                  id: msg.emoteId as EmoteId,
                  text: msg.text,
                  expiresAt: Date.now() + 3600,
                },
              });
              this.emitPeers();
            }
          } else if (
            (msg.type === 'classroom:roster_update' ||
              msg.type === 'classroom:package_updated') &&
            msg.classroom
          ) {
            this.classroomListener?.(msg.classroom);
          }
        } catch {
          // Ignore malformed WS message
        }
      };

      ws.onclose = () => {
        this.connectedListener?.(false);
        this.ws = null;
        if (this.activeJoin && this.reconnectTimer === null) {
          this.reconnectTimer = window.setTimeout(() => {
            this.reconnectTimer = null;
            this.openSocket();
          }, 2500);
        }
      };
    } catch {
      this.connectedListener?.(false);
    }
  }

  public sendMove(payload: {
    worldId: WorldId;
    zoneId?: ZoneId;
    x: number;
    y: number;
    z: number;
    yaw: number;
    moving: boolean;
    swimming: boolean;
    avatar: AvatarConfig;
    activePet: PetId;
    level: number;
    name: string;
  }) {
    if (this.sbRoom) {
      this.sbRoom.sendMove(payload);
      return;
    }
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const now = performance.now();
    if (now - this.lastMoveSent < 80) return;
    this.lastMoveSent = now;
    this.ws.send(JSON.stringify({ type: 'player:move', ...payload }));
  }

  public sendEmote(emoteId: EmoteId, text: string) {
    if (this.sbRoom) {
      this.sbRoom.sendEmote(emoteId, text);
      return;
    }
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'player:emote', emoteId, text }));
  }

  public disconnect() {
    if (this.sbRoom) {
      this.sbRoom.disconnect();
      return;
    }
    this.activeJoin = null;
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      try {
        if (this.ws.readyState === WebSocket.OPEN) {
          this.ws.send(JSON.stringify({ type: 'player:leave' }));
        }
        this.ws.close();
      } catch {
        // Ignore
      }
      this.ws = null;
    }
    this.peersMap.clear();
    this.emitPeers();
    this.connectedListener?.(false);
  }

  private emitPeers() {
    const now = Date.now();
    const list = Array.from(this.peersMap.values()).map((p) =>
      p.emote && p.emote.expiresAt < now ? { ...p, emote: null } : p,
    );
    this.peersListener?.(list);
  }
}

export const multiplayerClient = new MultiplayerClient();
