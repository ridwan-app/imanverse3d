import type { RealtimeChannel } from '@supabase/supabase-js';
import type {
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
import {
  callSupabaseRpc,
  getSupabaseSessionToken,
  saveSupabaseSessionToken,
  supabase,
} from './supabaseClient';
import type {
  AdminAuthResponse,
  ClassroomStudentAccountItem,
  CloudProgressPayload,
  CloudProgressResponse,
  CreateClassroomPayload,
  RoomJoinOptions,
  StudentLoginResponse,
  TeacherAccountItem,
  TeacherLoginResponse,
  UnifiedLoginResponse,
} from '../utils/multiplayerClient';

export async function sbFetchAdminStatus() {
  return callSupabaseRpc<{ ok: boolean; needsSetup?: boolean; error?: string }>(
    'iv_admin_status',
  );
}

export async function sbSetupAdmin(payload: {
  username: string;
  displayName: string;
  password: string;
}): Promise<AdminAuthResponse> {
  const res = await callSupabaseRpc<AdminAuthResponse>('iv_admin_setup', {
    p_username: payload.username,
    p_display_name: payload.displayName,
    p_password: payload.password,
  });
  if (res.ok && res.token) saveSupabaseSessionToken(res.token);
  return res as AdminAuthResponse;
}

export async function sbUnifiedLogin(payload: {
  username: string;
  password: string;
}): Promise<UnifiedLoginResponse> {
  const res = await callSupabaseRpc<UnifiedLoginResponse>('iv_unified_login', {
    p_username: payload.username,
    p_password: payload.password,
  });
  if (res.ok && res.token) saveSupabaseSessionToken(res.token);
  return res as UnifiedLoginResponse;
}

export async function sbFetchCurrentSession(): Promise<UnifiedLoginResponse> {
  const token = getSupabaseSessionToken();
  if (!token) return { ok: true, authenticated: false };
  const res = await callSupabaseRpc<UnifiedLoginResponse>('iv_get_session', {
    p_token: token,
  });
  if (res.ok && !res.authenticated) {
    saveSupabaseSessionToken(null);
  } else if (res.ok && res.token) {
    saveSupabaseSessionToken(res.token);
  }
  return res as UnifiedLoginResponse;
}

export async function sbLogoutSession(): Promise<{ ok: boolean }> {
  const token = getSupabaseSessionToken();
  saveSupabaseSessionToken(null);
  if (!token) return { ok: true };
  return callSupabaseRpc<{ ok: boolean }>('iv_logout', { p_token: token });
}

export async function sbUpdateAdminPassword(payload: {
  username?: string;
  displayName?: string;
  newPassword?: string;
}): Promise<AdminAuthResponse> {
  const token = getSupabaseSessionToken();
  if (!token) return { ok: false, error: 'Silakan masuk terlebih dahulu.' };
  return callSupabaseRpc<AdminAuthResponse>('iv_admin_update_self', {
    p_token: token,
    p_username: payload.username ?? null,
    p_display_name: payload.displayName ?? null,
    p_new_password: payload.newPassword ?? null,
  }) as Promise<AdminAuthResponse>;
}

export async function sbFetchAdminTeachers() {
  const token = getSupabaseSessionToken();
  if (!token) return { ok: false, error: 'Silakan masuk terlebih dahulu.' };
  return callSupabaseRpc<{
    ok: boolean;
    teachers?: TeacherAccountItem[];
    error?: string;
  }>('iv_admin_list_teachers', { p_token: token });
}

export async function sbSaveAdminTeachers(
  teachers: Array<{
    displayName: string;
    username?: string;
    schoolName?: string;
    password: string;
  }>,
) {
  const token = getSupabaseSessionToken();
  if (!token) return { ok: false, error: 'Silakan masuk terlebih dahulu.' };
  return callSupabaseRpc<{
    ok: boolean;
    savedCount?: number;
    teachers?: TeacherAccountItem[];
    error?: string;
  }>('iv_admin_save_teachers', {
    p_token: token,
    p_teachers: teachers,
  });
}

export async function sbToggleAdminTeacher(teacherId: number, isActive: boolean) {
  const token = getSupabaseSessionToken();
  if (!token) return { ok: false, error: 'Silakan masuk terlebih dahulu.' };
  return callSupabaseRpc<{
    ok: boolean;
    teachers?: TeacherAccountItem[];
    error?: string;
  }>('iv_admin_toggle_teacher', {
    p_token: token,
    p_teacher_id: teacherId,
    p_is_active: isActive,
  });
}

export async function sbDeleteAdminTeacher(teacherId: number) {
  const token = getSupabaseSessionToken();
  if (!token) return { ok: false, error: 'Silakan masuk terlebih dahulu.' };
  return callSupabaseRpc<{ ok: boolean; error?: string }>(
    'iv_admin_delete_teacher',
    { p_token: token, p_teacher_id: teacherId },
  );
}

export async function sbTeacherLogin(payload: {
  username: string;
  password: string;
}): Promise<TeacherLoginResponse> {
  const res = await sbUnifiedLogin(payload);
  if (!res.ok) return { ok: false, error: res.error };
  if (res.role !== 'guru') {
    return { ok: false, error: 'Akun ini bukan akun Guru.' };
  }
  return {
    ok: true,
    token: res.token,
    teacher: res.teacher,
    classrooms: res.classrooms,
  };
}

export async function sbStudentLogin(payload: {
  username: string;
  password: string;
}): Promise<StudentLoginResponse> {
  const res = await sbUnifiedLogin(payload);
  if (!res.ok) return { ok: false, error: res.error };
  if (res.role !== 'siswa') {
    return { ok: false, error: 'Akun ini bukan akun Siswa.' };
  }
  return {
    ok: true,
    token: res.token,
    student: res.student,
    classroom: res.classroom,
    activeFase: res.activeFase,
    progress: res.progress,
    customPackage: res.customPackage,
  };
}

export async function sbFetchMyClassrooms() {
  const token = getSupabaseSessionToken();
  if (!token) return { ok: false, error: 'Silakan masuk terlebih dahulu.' };
  return callSupabaseRpc<{
    ok: boolean;
    classrooms?: ClassroomSession[];
    error?: string;
  }>('iv_teacher_list_classrooms', { p_token: token });
}

export async function sbCreateClassroom(payload: CreateClassroomPayload) {
  const token = getSupabaseSessionToken();
  if (!token) return { ok: false, error: 'Silakan masuk terlebih dahulu.' };
  return callSupabaseRpc<{
    ok: boolean;
    classroom?: ClassroomSession;
    error?: string;
  }>('iv_teacher_create_classroom', {
    p_token: token,
    p_title: payload.title,
    p_teacher_name: payload.teacherName,
    p_fase: payload.fase,
    p_code: payload.code ?? null,
    p_custom_package: payload.customPackage ?? null,
  });
}

export async function sbUpdateClassroom(
  currentCode: string,
  payload: {
    newCode?: string;
    title?: string;
    teacherName?: string;
    fase?: GradePhaseId;
    customPackage?: PaiPackage | null;
  },
) {
  const token = getSupabaseSessionToken();
  if (!token) return { ok: false, error: 'Silakan masuk terlebih dahulu.' };
  return callSupabaseRpc<{
    ok: boolean;
    previousCode?: string;
    classroom?: ClassroomSession;
    error?: string;
  }>('iv_teacher_update_classroom', {
    p_token: token,
    p_current_code: currentCode,
    p_new_code: payload.newCode ?? null,
    p_title: payload.title ?? null,
    p_teacher_name: payload.teacherName ?? null,
    p_fase: payload.fase ?? null,
    p_custom_package: payload.customPackage ?? null,
  });
}

export async function sbDeleteClassroom(code: string) {
  const token = getSupabaseSessionToken();
  if (!token) return { ok: false, error: 'Silakan masuk terlebih dahulu.' };
  return callSupabaseRpc<{
    ok: boolean;
    deletedCode?: string;
    error?: string;
  }>('iv_teacher_delete_classroom', {
    p_token: token,
    p_code: code,
  });
}

export async function sbFetchClassroomStudents(code: string) {
  const token = getSupabaseSessionToken();
  if (!token) return { ok: false, error: 'Silakan masuk terlebih dahulu.' };
  return callSupabaseRpc<{
    ok: boolean;
    accounts?: ClassroomStudentAccountItem[];
    error?: string;
  }>('iv_teacher_list_students', {
    p_token: token,
    p_code: code,
  });
}

export async function sbSaveClassroomStudents(
  code: string,
  students: Array<{ displayName: string; username?: string; password: string }>,
) {
  const token = getSupabaseSessionToken();
  if (!token) return { ok: false, error: 'Silakan masuk terlebih dahulu.' };
  return callSupabaseRpc<{
    ok: boolean;
    savedCount?: number;
    accounts?: ClassroomStudentAccountItem[];
    error?: string;
  }>('iv_teacher_save_students', {
    p_token: token,
    p_code: code,
    p_students: students,
  });
}

export async function sbDeleteClassroomStudent(code: string, accountId: number) {
  const token = getSupabaseSessionToken();
  if (!token) return { ok: false, error: 'Silakan masuk terlebih dahulu.' };
  return callSupabaseRpc<{ ok: boolean; error?: string }>(
    'iv_teacher_delete_student',
    {
      p_token: token,
      p_code: code,
      p_account_id: accountId,
    },
  );
}

export async function sbFetchClassroom(code: string) {
  return callSupabaseRpc<{
    ok: boolean;
    classroom?: ClassroomSession;
    error?: string;
  }>('iv_get_classroom', { p_code: code });
}

export async function sbUpsertClassroomMember(
  code: string,
  member: ClassroomStudentRecord,
) {
  const token = getSupabaseSessionToken();
  return callSupabaseRpc<{
    ok: boolean;
    classroom?: ClassroomSession;
    error?: string;
  }>('iv_classroom_upsert_member', {
    p_code: code,
    p_member: member,
    p_token: token,
  });
}

export async function sbFetchCloudProgress(): Promise<CloudProgressResponse> {
  const sess = await sbFetchCurrentSession();
  if (!sess.ok || !sess.authenticated || sess.role !== 'siswa') {
    return { ok: false, error: 'Silakan masuk sebagai siswa.' };
  }
  return {
    ok: true,
    activeFase: sess.activeFase ?? null,
    progress: sess.progress ?? null,
    customPackage: sess.customPackage ?? null,
  };
}

export async function sbSaveCloudProgress(
  payload: CloudProgressPayload,
): Promise<{ ok: boolean; error?: string }> {
  const token = getSupabaseSessionToken();
  if (!token) return { ok: false, error: 'Silakan masuk terlebih dahulu.' };
  return callSupabaseRpc<{ ok: boolean; error?: string }>(
    'iv_student_save_progress',
    {
      p_token: token,
      p_active_fase: payload.activeFase,
      p_progress: payload.progress,
      p_custom_package: payload.customPackage ?? null,
    },
  );
}

/**
 * Lightweight Supabase Realtime Broadcast room for 3D multiplayer peers
 * when running on Vercel without an Express/WebSocket server.
 */
export class SupabaseRealtimeRoom {
  private channel: RealtimeChannel | null = null;
  private activeJoin: RoomJoinOptions | null = null;
  private activeRoomKey: string | null = null;
  private lastMoveSent = 0;
  private peersMap = new Map<string, PeerPlayerState>();
  private staleTimer: number | null = null;

  private peersListener: ((peers: PeerPlayerState[]) => void) | null = null;
  private classroomListener: ((c: ClassroomSession) => void) | null = null;
  private connectedListener: ((ok: boolean) => void) | null = null;

  public subscribe(handlers: {
    onPeersChange: (peers: PeerPlayerState[]) => void;
    onClassroomUpdate?: (c: ClassroomSession) => void;
    onConnectionChange?: (ok: boolean) => void;
  }) {
    this.peersListener = handlers.onPeersChange;
    this.classroomListener = handlers.onClassroomUpdate || null;
    this.connectedListener = handlers.onConnectionChange || null;
  }

  public connect(options: RoomJoinOptions) {
    if (!supabase) return;
    this.activeJoin = options;
    const roomKey = `imanverse:room:${options.room.trim().toUpperCase() || 'UMUM'}`;
    if (this.channel && this.activeRoomKey === roomKey) {
      this.sendJoinEvent(options);
      return;
    }
    this.disconnect(false);
    this.activeJoin = options;
    this.activeRoomKey = roomKey;

    const ch = supabase.channel(roomKey, {
      config: { broadcast: { self: false } },
    });
    this.channel = ch;

    ch.on('broadcast', { event: 'peer:join' }, ({ payload }) => {
      const peer = payload?.peer as PeerPlayerState | undefined;
      if (!peer || !peer.studentId || peer.studentId === this.activeJoin?.studentId) return;
      this.peersMap.set(peer.studentId, { ...peer, updatedAt: Date.now() } as PeerPlayerState & { updatedAt: number });
      this.emitPeers();
      // Respond with our current presence so newcomers immediately see us
      if (this.activeJoin) {
        this.sendMoveSnapshot(this.activeJoin);
      }
    });

    ch.on('broadcast', { event: 'peer:move' }, ({ payload }) => {
      const peer = payload?.peer as PeerPlayerState | undefined;
      if (!peer || !peer.studentId || peer.studentId === this.activeJoin?.studentId) return;
      const existing = this.peersMap.get(peer.studentId);
      this.peersMap.set(peer.studentId, {
        ...peer,
        emote: existing?.emote || null,
        updatedAt: Date.now(),
      } as PeerPlayerState & { updatedAt: number });
      this.emitPeers();
    });

    ch.on('broadcast', { event: 'peer:leave' }, ({ payload }) => {
      const studentId = payload?.studentId as string | undefined;
      if (!studentId) return;
      this.peersMap.delete(studentId);
      this.emitPeers();
    });

    ch.on('broadcast', { event: 'peer:emote' }, ({ payload }) => {
      const studentId = payload?.studentId as string | undefined;
      if (!studentId) return;
      const existing = this.peersMap.get(studentId);
      if (existing) {
        this.peersMap.set(studentId, {
          ...existing,
          emote: {
            id: payload.emoteId as EmoteId,
            text: String(payload.text || ''),
            expiresAt: Date.now() + 3600,
          },
        });
        this.emitPeers();
      }
    });

    ch.on('broadcast', { event: 'classroom:updated' }, ({ payload }) => {
      if (payload?.classroom) {
        this.classroomListener?.(payload.classroom as ClassroomSession);
      }
    });

    ch.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        this.connectedListener?.(true);
        if (this.activeJoin) {
          this.sendJoinEvent(this.activeJoin);
        }
      } else if (status === 'CLOSED' || status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        this.connectedListener?.(false);
      }
    });

    if (typeof window !== 'undefined' && this.staleTimer === null) {
      this.staleTimer = window.setInterval(() => {
        const now = Date.now();
        let changed = false;
        this.peersMap.forEach((p, id) => {
          const ts = (p as PeerPlayerState & { updatedAt?: number }).updatedAt || now;
          if (now - ts > 18000) {
            this.peersMap.delete(id);
            changed = true;
          }
        });
        if (changed) this.emitPeers();
      }, 6000);
    }
  }

  private sendJoinEvent(options: RoomJoinOptions) {
    if (!this.channel) return;
    this.channel
      .send({
        type: 'broadcast',
        event: 'peer:join',
        payload: {
          peer: {
            studentId: options.studentId,
            name: options.name,
            avatar: options.avatar,
            activePet: options.activePet,
            level: options.level,
            worldId: options.worldId,
            zoneId: options.zoneId,
            x: options.x,
            y: options.y,
            z: options.z,
            yaw: options.yaw,
            moving: false,
            swimming: false,
            emote: null,
          },
        },
      })
      .catch(() => {});
  }

  private sendMoveSnapshot(options: RoomJoinOptions) {
    if (!this.channel) return;
    this.channel
      .send({
        type: 'broadcast',
        event: 'peer:move',
        payload: {
          peer: {
            studentId: options.studentId,
            name: options.name,
            avatar: options.avatar,
            activePet: options.activePet,
            level: options.level,
            worldId: options.worldId,
            zoneId: options.zoneId,
            x: options.x,
            y: options.y,
            z: options.z,
            yaw: options.yaw,
            moving: false,
            swimming: false,
          },
        },
      })
      .catch(() => {});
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
    if (!this.channel || !this.activeJoin) return;
    const now = performance.now();
    if (now - this.lastMoveSent < 100) return;
    this.lastMoveSent = now;
    this.activeJoin = { ...this.activeJoin, ...payload };
    this.channel
      .send({
        type: 'broadcast',
        event: 'peer:move',
        payload: {
          peer: {
            studentId: this.activeJoin.studentId,
            ...payload,
          },
        },
      })
      .catch(() => {});
  }

  public sendEmote(emoteId: EmoteId, text: string) {
    if (!this.channel || !this.activeJoin) return;
    this.channel
      .send({
        type: 'broadcast',
        event: 'peer:emote',
        payload: {
          studentId: this.activeJoin.studentId,
          emoteId,
          text,
        },
      })
      .catch(() => {});
  }

  public disconnect(clearJoin = true) {
    if (this.staleTimer !== null) {
      clearInterval(this.staleTimer);
      this.staleTimer = null;
    }
    if (this.channel && supabase) {
      try {
        if (this.activeJoin) {
          this.channel
            .send({
              type: 'broadcast',
              event: 'peer:leave',
              payload: { studentId: this.activeJoin.studentId },
            })
            .catch(() => {});
        }
        supabase.removeChannel(this.channel).catch(() => {});
      } catch {
        // Ignore cleanup errors
      }
      this.channel = null;
    }
    this.activeRoomKey = null;
    if (clearJoin) this.activeJoin = null;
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
