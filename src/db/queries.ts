import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  adminAccounts,
  classroomMembers,
  classrooms,
  studentAccounts,
  studentProgress,
  teacherAccounts,
  users,
} from './schema.ts';
import {
  hashPassword,
  hashStudentPassword,
  verifyPassword,
  verifyStudentPassword,
} from '../lib/student-auth-server.ts';
import type {
  AvatarConfig,
  ClassroomSession,
  ClassroomStudentRecord,
  GradePhaseId,
  PaiPackage,
  PlayerProgress,
} from '../types/pai.ts';

export interface ClassroomStudentAccountSummary {
  id: number;
  username: string;
  displayName: string;
  hasProgress: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface TeacherAccountSummary {
  id: number;
  username: string;
  displayName: string;
  schoolName: string;
  isActive: boolean;
  classCount: number;
  createdAt: number;
  updatedAt: number;
}

export type ClassroomOwnerRef =
  | { teacherId: number; userId?: undefined }
  | { userId: number; teacherId?: undefined };

function isClassroomOwnedBy(
  cls: typeof classrooms.$inferSelect,
  owner: ClassroomOwnerRef,
): boolean {
  if (typeof owner.teacherId === 'number') {
    return cls.ownerTeacherId === owner.teacherId;
  }
  if (typeof owner.userId === 'number') {
    return cls.ownerUserId === owner.userId;
  }
  return false;
}

export async function getOrCreateUser(
  uid: string,
  email: string,
  displayName?: string | null,
) {
  try {
    const cleanEmail = email || `${uid}@firebase.local`;
    const cleanName = displayName ? String(displayName).slice(0, 80) : null;
    const result = await db
      .insert(users)
      .values({
        uid,
        email: cleanEmail,
        displayName: cleanName,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: cleanEmail,
          ...(cleanName ? { displayName: cleanName } : {}),
          updatedAt: new Date(),
        },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Gagal menyinkronkan akun pengguna. Silakan coba lagi.', {
      cause: error,
    });
  }
}

export async function getStudentProgressByUserId(userId: number) {
  try {
    const rows = await db
      .select()
      .from(studentProgress)
      .where(eq(studentProgress.userId, userId))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database fetch student progress failed:', error);
    throw new Error('Gagal mengambil progres belajar dari server.', {
      cause: error,
    });
  }
}

export async function saveStudentProgress(params: {
  userId: number;
  activeFase: GradePhaseId;
  progressData: PlayerProgress;
  customPackage?: PaiPackage | null;
}) {
  try {
    const hasCustomPkg = params.customPackage !== undefined;
    const updateSet: {
      activeFase: GradePhaseId;
      progressData: PlayerProgress;
      customPackage?: PaiPackage | null;
      updatedAt: Date;
    } = {
      activeFase: params.activeFase,
      progressData: params.progressData,
      updatedAt: new Date(),
    };
    if (hasCustomPkg) {
      updateSet.customPackage = params.customPackage ?? null;
    }

    const result = await db
      .insert(studentProgress)
      .values({
        userId: params.userId,
        activeFase: params.activeFase,
        progressData: params.progressData,
        customPackage: params.customPackage ?? null,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: studentProgress.userId,
        set: updateSet,
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database save student progress failed:', error);
    throw new Error('Gagal menyimpan progres belajar ke server.', {
      cause: error,
    });
  }
}

export async function getStudentAccountProgressById(studentAccountId: number) {
  try {
    const rows = await db
      .select({
        account: studentAccounts,
        classroom: classrooms,
      })
      .from(studentAccounts)
      .innerJoin(classrooms, eq(studentAccounts.classroomId, classrooms.id))
      .where(eq(studentAccounts.id, studentAccountId))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database getStudentAccountProgressById failed:', error);
    throw new Error('Gagal memuat progres akun siswa.', { cause: error });
  }
}

export async function saveStudentAccountProgress(params: {
  studentAccountId: number;
  activeFase: GradePhaseId;
  progressData: PlayerProgress;
}) {
  try {
    const result = await db
      .update(studentAccounts)
      .set({
        activeFase: params.activeFase,
        progressData: params.progressData,
        updatedAt: new Date(),
      })
      .where(eq(studentAccounts.id, params.studentAccountId))
      .returning();
    return result[0] ?? null;
  } catch (error) {
    console.error('Database saveStudentAccountProgress failed:', error);
    throw new Error('Gagal menyimpan progres akun siswa.', { cause: error });
  }
}

function mapClassroomRowToSession(
  cls: typeof classrooms.$inferSelect,
  members: Array<typeof classroomMembers.$inferSelect>,
): ClassroomSession {
  const students: Record<string, ClassroomStudentRecord> = {};
  for (const m of members) {
    students[m.studentId] = {
      studentId: m.studentId,
      name: m.name,
      avatar: m.avatar,
      level: m.level,
      xp: m.xp,
      coins: m.coins,
      buildingsDone: m.buildingsDone,
      avgScore: m.avgScore,
      bestArena: m.bestArena,
      booksCount: m.booksCount,
      kavlingCount: m.kavlingCount,
      weakTopics: Array.isArray(m.weakTopics) ? m.weakTopics : [],
      lastActive: m.lastActive.getTime(),
    };
  }
  return {
    code: cls.code,
    title: cls.title,
    teacherName: cls.teacherName,
    fase: cls.fase,
    customPackage: cls.customPackage ?? null,
    createdAt: cls.createdAt.getTime(),
    students,
  };
}

export async function getClassroomByCode(
  code: string,
): Promise<ClassroomSession | null> {
  try {
    const rows = await db
      .select()
      .from(classrooms)
      .where(eq(classrooms.code, code))
      .limit(1);
    const cls = rows[0];
    if (!cls) return null;

    const members = await db
      .select()
      .from(classroomMembers)
      .where(eq(classroomMembers.classroomId, cls.id));

    return mapClassroomRowToSession(cls, members);
  } catch (error) {
    console.error('Database getClassroomByCode failed:', error);
    throw new Error('Gagal memuat data kelas.', { cause: error });
  }
}

export async function listClassroomsByOwner(
  owner: ClassroomOwnerRef | number,
): Promise<ClassroomSession[]> {
  try {
    const ownerFilter =
      typeof owner === 'number'
        ? eq(classrooms.ownerUserId, owner)
        : typeof owner.teacherId === 'number'
        ? eq(classrooms.ownerTeacherId, owner.teacherId)
        : eq(classrooms.ownerUserId, owner.userId!);

    const owned = await db
      .select()
      .from(classrooms)
      .where(ownerFilter)
      .orderBy(desc(classrooms.updatedAt));

    if (owned.length === 0) return [];

    const classIds = owned.map((c) => c.id);
    const allMembers = await db
      .select()
      .from(classroomMembers)
      .where(inArray(classroomMembers.classroomId, classIds));

    const membersByClassId = new Map<
      number,
      Array<typeof classroomMembers.$inferSelect>
    >();
    for (const m of allMembers) {
      const list = membersByClassId.get(m.classroomId) || [];
      list.push(m);
      membersByClassId.set(m.classroomId, list);
    }

    return owned.map((cls) =>
      mapClassroomRowToSession(cls, membersByClassId.get(cls.id) || []),
    );
  } catch (error) {
    console.error('Database listClassroomsByOwner failed:', error);
    throw new Error('Gagal memuat daftar kelas guru.', { cause: error });
  }
}

export async function upsertClassroom(params: {
  code: string;
  ownerUserId?: number;
  ownerTeacherId?: number;
  title?: string;
  teacherName?: string;
  fase?: GradePhaseId;
  customPackage?: PaiPackage | null;
}): Promise<{ conflict: true } | { conflict: false; session: ClassroomSession }> {
  try {
    const existingRows = await db
      .select()
      .from(classrooms)
      .where(eq(classrooms.code, params.code))
      .limit(1);
    const existing = existingRows[0];

    const ownerRef: ClassroomOwnerRef | null =
      typeof params.ownerTeacherId === 'number'
        ? { teacherId: params.ownerTeacherId }
        : typeof params.ownerUserId === 'number'
        ? { userId: params.ownerUserId }
        : null;

    if (!ownerRef) {
      throw new Error('Pemilik kelas wajib ditentukan.');
    }

    if (existing && !isClassroomOwnedBy(existing, ownerRef)) {
      return { conflict: true };
    }

    const nextTitle = String(
      params.title || existing?.title || `Kelas ${params.code}`,
    ).slice(0, 80);
    const nextTeacherName = String(
      params.teacherName || existing?.teacherName || 'Guru PAI',
    ).slice(0, 60);
    const nextFase: GradePhaseId = params.fase || existing?.fase || 'sd-b';
    const nextCustomPkg =
      params.customPackage !== undefined
        ? params.customPackage
        : existing?.customPackage ?? null;

    let saved: typeof classrooms.$inferSelect;
    if (existing) {
      const updated = await db
        .update(classrooms)
        .set({
          title: nextTitle,
          teacherName: nextTeacherName,
          fase: nextFase,
          customPackage: nextCustomPkg,
          updatedAt: new Date(),
        })
        .where(eq(classrooms.id, existing.id))
        .returning();
      saved = updated[0];
    } else {
      const inserted = await db
        .insert(classrooms)
        .values({
          code: params.code,
          ownerUserId: params.ownerUserId ?? null,
          ownerTeacherId: params.ownerTeacherId ?? null,
          title: nextTitle,
          teacherName: nextTeacherName,
          fase: nextFase,
          customPackage: nextCustomPkg,
        })
        .returning();
      saved = inserted[0];
    }

    const members = await db
      .select()
      .from(classroomMembers)
      .where(eq(classroomMembers.classroomId, saved.id));

    return {
      conflict: false,
      session: mapClassroomRowToSession(saved, members),
    };
  } catch (error) {
    console.error('Database upsertClassroom failed:', error);
    throw new Error('Gagal menyimpan kelas ke database.', { cause: error });
  }
}

export async function updateClassroomByCode(params: {
  currentCode: string;
  newCode?: string;
  owner: ClassroomOwnerRef;
  title?: string;
  teacherName?: string;
  fase?: GradePhaseId;
  customPackage?: PaiPackage | null;
}): Promise<
  | { status: 'not_found' }
  | { status: 'forbidden' }
  | { status: 'code_taken' }
  | { status: 'ok'; session: ClassroomSession; previousCode: string }
> {
  try {
    const existingRows = await db
      .select()
      .from(classrooms)
      .where(eq(classrooms.code, params.currentCode))
      .limit(1);
    const existing = existingRows[0];
    if (!existing) return { status: 'not_found' };
    if (!isClassroomOwnedBy(existing, params.owner)) return { status: 'forbidden' };

    const targetCode = params.newCode || existing.code;
    if (targetCode !== existing.code) {
      const clash = await db
        .select({ id: classrooms.id })
        .from(classrooms)
        .where(eq(classrooms.code, targetCode))
        .limit(1);
      if (clash.length > 0) {
        return { status: 'code_taken' };
      }
    }

    const nextTitle = String(params.title || existing.title).trim().slice(0, 80);
    const nextTeacherName = String(params.teacherName || existing.teacherName)
      .trim()
      .slice(0, 60);
    const nextFase: GradePhaseId = params.fase || existing.fase;
    const nextCustomPkg =
      params.customPackage !== undefined
        ? params.customPackage
        : existing.customPackage ?? null;

    const updated = await db
      .update(classrooms)
      .set({
        code: targetCode,
        title: nextTitle || existing.title,
        teacherName: nextTeacherName || existing.teacherName,
        fase: nextFase,
        customPackage: nextCustomPkg,
        updatedAt: new Date(),
      })
      .where(eq(classrooms.id, existing.id))
      .returning();

    const saved = updated[0];
    const members = await db
      .select()
      .from(classroomMembers)
      .where(eq(classroomMembers.classroomId, saved.id));

    return {
      status: 'ok',
      previousCode: existing.code,
      session: mapClassroomRowToSession(saved, members),
    };
  } catch (error) {
    console.error('Database updateClassroomByCode failed:', error);
    throw new Error('Gagal memperbarui kelas di database.', { cause: error });
  }
}

export async function deleteClassroomByCode(params: {
  code: string;
  owner: ClassroomOwnerRef;
}): Promise<{ status: 'not_found' } | { status: 'forbidden' } | { status: 'ok' }> {
  try {
    const existingRows = await db
      .select()
      .from(classrooms)
      .where(eq(classrooms.code, params.code))
      .limit(1);
    const existing = existingRows[0];
    if (!existing) return { status: 'not_found' };
    if (!isClassroomOwnedBy(existing, params.owner)) return { status: 'forbidden' };

    await db.delete(classrooms).where(eq(classrooms.id, existing.id));
    return { status: 'ok' };
  } catch (error) {
    console.error('Database deleteClassroomByCode failed:', error);
    throw new Error('Gagal menghapus kelas dari database.', { cause: error });
  }
}

function formatAccountSummary(
  row: typeof studentAccounts.$inferSelect,
): ClassroomStudentAccountSummary {
  return {
    id: row.id,
    username: row.username,
    displayName: row.displayName,
    hasProgress: Boolean(row.progressData),
    createdAt: row.createdAt.getTime(),
    updatedAt: row.updatedAt.getTime(),
  };
}

export async function listClassroomStudentAccounts(params: {
  code: string;
  owner: ClassroomOwnerRef;
}): Promise<
  | { status: 'not_found' }
  | { status: 'forbidden' }
  | { status: 'ok'; accounts: ClassroomStudentAccountSummary[] }
> {
  try {
    const clsRows = await db
      .select()
      .from(classrooms)
      .where(eq(classrooms.code, params.code))
      .limit(1);
    const cls = clsRows[0];
    if (!cls) return { status: 'not_found' };
    if (!isClassroomOwnedBy(cls, params.owner)) return { status: 'forbidden' };

    const rows = await db
      .select()
      .from(studentAccounts)
      .where(eq(studentAccounts.classroomId, cls.id))
      .orderBy(studentAccounts.displayName);

    return {
      status: 'ok',
      accounts: rows.map(formatAccountSummary),
    };
  } catch (error) {
    console.error('Database listClassroomStudentAccounts failed:', error);
    throw new Error('Gagal memuat daftar akun siswa.', { cause: error });
  }
}

export async function upsertClassroomStudentAccounts(params: {
  code: string;
  owner: ClassroomOwnerRef;
  entries: Array<{ username: string; displayName: string; password: string }>;
}): Promise<
  | { status: 'not_found' }
  | { status: 'forbidden' }
  | { status: 'ok'; accounts: ClassroomStudentAccountSummary[] }
> {
  try {
    const clsRows = await db
      .select()
      .from(classrooms)
      .where(eq(classrooms.code, params.code))
      .limit(1);
    const cls = clsRows[0];
    if (!cls) return { status: 'not_found' };
    if (!isClassroomOwnedBy(cls, params.owner)) return { status: 'forbidden' };

    for (const entry of params.entries) {
      const passwordHash = hashStudentPassword(entry.password);
      await db
        .insert(studentAccounts)
        .values({
          classroomId: cls.id,
          username: entry.username,
          displayName: entry.displayName,
          passwordHash,
          activeFase: cls.fase,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: [studentAccounts.classroomId, studentAccounts.username],
          set: {
            displayName: entry.displayName,
            passwordHash,
            updatedAt: new Date(),
          },
        });
    }

    const rows = await db
      .select()
      .from(studentAccounts)
      .where(eq(studentAccounts.classroomId, cls.id))
      .orderBy(studentAccounts.displayName);

    return {
      status: 'ok',
      accounts: rows.map(formatAccountSummary),
    };
  } catch (error) {
    console.error('Database upsertClassroomStudentAccounts failed:', error);
    throw new Error('Gagal menyimpan daftar akun siswa.', { cause: error });
  }
}

export async function deleteClassroomStudentAccount(params: {
  code: string;
  owner: ClassroomOwnerRef;
  studentAccountId: number;
}): Promise<'ok' | 'not_found' | 'forbidden'> {
  try {
    const clsRows = await db
      .select()
      .from(classrooms)
      .where(eq(classrooms.code, params.code))
      .limit(1);
    const cls = clsRows[0];
    if (!cls) return 'not_found';
    if (!isClassroomOwnedBy(cls, params.owner)) return 'forbidden';

    await db
      .delete(studentAccounts)
      .where(
        and(
          eq(studentAccounts.id, params.studentAccountId),
          eq(studentAccounts.classroomId, cls.id),
        ),
      );
    return 'ok';
  } catch (error) {
    console.error('Database deleteClassroomStudentAccount failed:', error);
    throw new Error('Gagal menghapus akun siswa.', { cause: error });
  }
}

export async function authenticateStudentAccount(params: {
  code: string;
  identifier: string;
  password: string;
}): Promise<
  | { status: 'invalid' }
  | {
      status: 'ok';
      account: typeof studentAccounts.$inferSelect;
      classroom: ClassroomSession;
      classroomId: number;
    }
> {
  try {
    const clsRows = await db
      .select()
      .from(classrooms)
      .where(eq(classrooms.code, params.code))
      .limit(1);
    const cls = clsRows[0];
    if (!cls) return { status: 'invalid' };

    const rawLower = params.identifier.trim().toLowerCase();
    const normalizedUname = rawLower
      .replace(/[^a-z0-9._-]+/g, '.')
      .replace(/^\.+|\.+$/g, '')
      .slice(0, 32);

    const accounts = await db
      .select()
      .from(studentAccounts)
      .where(eq(studentAccounts.classroomId, cls.id));

    const matched = accounts.find(
      (a) =>
        a.username === rawLower ||
        (normalizedUname && a.username === normalizedUname) ||
        a.displayName.trim().toLowerCase() === rawLower,
    );

    if (!matched || !verifyStudentPassword(params.password, matched.passwordHash)) {
      return { status: 'invalid' };
    }

    const members = await db
      .select()
      .from(classroomMembers)
      .where(eq(classroomMembers.classroomId, cls.id));

    return {
      status: 'ok',
      account: matched,
      classroom: mapClassroomRowToSession(cls, members),
      classroomId: cls.id,
    };
  } catch (error) {
    console.error('Database authenticateStudentAccount failed:', error);
    throw new Error('Gagal memverifikasi akun siswa.', { cause: error });
  }
}

export async function authenticateStudentByIdentifier(params: {
  identifier: string;
  password: string;
  preferredCode?: string;
}): Promise<
  | { status: 'invalid' }
  | {
      status: 'ok';
      account: typeof studentAccounts.$inferSelect;
      classroom: ClassroomSession;
      classroomId: number;
    }
> {
  try {
    const rawLower = params.identifier.trim().toLowerCase();
    if (!rawLower) return { status: 'invalid' };
    const normalizedUname = rawLower
      .replace(/[^a-z0-9._-]+/g, '.')
      .replace(/^\.+|\.+$/g, '')
      .slice(0, 32);

    const candidates = await db
      .select({
        account: studentAccounts,
        classroom: classrooms,
      })
      .from(studentAccounts)
      .innerJoin(classrooms, eq(studentAccounts.classroomId, classrooms.id))
      .where(
        sql`(lower(${studentAccounts.username}) = ${rawLower} OR lower(${studentAccounts.username}) = ${normalizedUname} OR lower(trim(${studentAccounts.displayName})) = ${rawLower})`,
      );

    if (candidates.length === 0) {
      return { status: 'invalid' };
    }

    const ordered = params.preferredCode
      ? [
          ...candidates.filter((c) => c.classroom.code === params.preferredCode),
          ...candidates.filter((c) => c.classroom.code !== params.preferredCode),
        ]
      : candidates;

    const matched = ordered.find((c) =>
      verifyStudentPassword(params.password, c.account.passwordHash),
    );
    if (!matched) {
      return { status: 'invalid' };
    }

    const members = await db
      .select()
      .from(classroomMembers)
      .where(eq(classroomMembers.classroomId, matched.classroom.id));

    return {
      status: 'ok',
      account: matched.account,
      classroom: mapClassroomRowToSession(matched.classroom, members),
      classroomId: matched.classroom.id,
    };
  } catch (error) {
    console.error('Database authenticateStudentByIdentifier failed:', error);
    throw new Error('Gagal memverifikasi akun siswa.', { cause: error });
  }
}

export async function upsertClassroomMember(params: {
  code: string;
  userId?: number;
  studentAccountId?: number;
  studentId: string;
  name: string;
  avatar: AvatarConfig;
  level: number;
  xp: number;
  coins: number;
  buildingsDone: number;
  avgScore: number;
  bestArena: number;
  booksCount: number;
  kavlingCount: number;
  weakTopics: string[];
}): Promise<ClassroomSession | null> {
  try {
    const clsRows = await db
      .select()
      .from(classrooms)
      .where(eq(classrooms.code, params.code))
      .limit(1);
    const cls = clsRows[0];
    if (!cls) return null;

    if (typeof params.studentAccountId === 'number') {
      await db
        .insert(classroomMembers)
        .values({
          classroomId: cls.id,
          userId: null,
          studentAccountId: params.studentAccountId,
          studentId: params.studentId,
          name: params.name,
          avatar: params.avatar,
          level: params.level,
          xp: params.xp,
          coins: params.coins,
          buildingsDone: params.buildingsDone,
          avgScore: params.avgScore,
          bestArena: params.bestArena,
          booksCount: params.booksCount,
          kavlingCount: params.kavlingCount,
          weakTopics: params.weakTopics,
          lastActive: new Date(),
        })
        .onConflictDoUpdate({
          target: [
            classroomMembers.classroomId,
            classroomMembers.studentAccountId,
          ],
          set: {
            studentId: params.studentId,
            name: params.name,
            avatar: params.avatar,
            level: params.level,
            xp: params.xp,
            coins: params.coins,
            buildingsDone: params.buildingsDone,
            avgScore: params.avgScore,
            bestArena: params.bestArena,
            booksCount: params.booksCount,
            kavlingCount: params.kavlingCount,
            weakTopics: params.weakTopics,
            lastActive: new Date(),
          },
        });
    } else if (typeof params.userId === 'number') {
      await db
        .insert(classroomMembers)
        .values({
          classroomId: cls.id,
          userId: params.userId,
          studentAccountId: null,
          studentId: params.studentId,
          name: params.name,
          avatar: params.avatar,
          level: params.level,
          xp: params.xp,
          coins: params.coins,
          buildingsDone: params.buildingsDone,
          avgScore: params.avgScore,
          bestArena: params.bestArena,
          booksCount: params.booksCount,
          kavlingCount: params.kavlingCount,
          weakTopics: params.weakTopics,
          lastActive: new Date(),
        })
        .onConflictDoUpdate({
          target: [classroomMembers.classroomId, classroomMembers.userId],
          set: {
            studentId: params.studentId,
            name: params.name,
            avatar: params.avatar,
            level: params.level,
            xp: params.xp,
            coins: params.coins,
            buildingsDone: params.buildingsDone,
            avgScore: params.avgScore,
            bestArena: params.bestArena,
            booksCount: params.booksCount,
            kavlingCount: params.kavlingCount,
            weakTopics: params.weakTopics,
            lastActive: new Date(),
          },
        });
    } else {
      throw new Error('Identitas anggota kelas tidak valid.');
    }

    const members = await db
      .select()
      .from(classroomMembers)
      .where(eq(classroomMembers.classroomId, cls.id));

    return mapClassroomRowToSession(cls, members);
  } catch (error) {
    console.error('Database upsertClassroomMember failed:', error);
    throw new Error('Gagal memperbarui data siswa di kelas.', {
      cause: error,
    });
  }
}

export async function hasAnyAdminAccount(): Promise<boolean> {
  const rows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(adminAccounts);
  return (rows[0]?.count ?? 0) > 0;
}

export async function createInitialAdminAccount(params: {
  username: string;
  displayName: string;
  password: string;
}) {
  const exists = await hasAnyAdminAccount();
  if (exists) {
    return null;
  }
  const passwordHash = hashPassword(params.password);
  const inserted = await db
    .insert(adminAccounts)
    .values({
      username: params.username,
      displayName: params.displayName,
      passwordHash,
      updatedAt: new Date(),
    })
    .returning();
  return inserted[0] ?? null;
}

export async function authenticateAdminAccount(params: {
  username: string;
  password: string;
}) {
  const raw = params.username.trim().toLowerCase();
  const rows = await db
    .select()
    .from(adminAccounts)
    .where(eq(adminAccounts.username, raw))
    .limit(1);
  const admin = rows[0];
  if (!admin || !verifyPassword(params.password, admin.passwordHash)) {
    return null;
  }
  return admin;
}

export async function updateAdminPassword(params: {
  adminId: number;
  newPassword: string;
}) {
  const passwordHash = hashPassword(params.newPassword);
  const updated = await db
    .update(adminAccounts)
    .set({ passwordHash, updatedAt: new Date() })
    .where(eq(adminAccounts.id, params.adminId))
    .returning();
  return updated[0] ?? null;
}

export async function updateAdminAccountCredentials(params: {
  adminId: number;
  username?: string;
  displayName?: string;
  newPassword?: string;
}) {
  const patch: {
    username?: string;
    displayName?: string;
    passwordHash?: string;
    updatedAt: Date;
  } = { updatedAt: new Date() };

  if (params.username) {
    patch.username = params.username;
  }
  if (params.displayName) {
    patch.displayName = params.displayName;
  }
  if (params.newPassword) {
    patch.passwordHash = hashPassword(params.newPassword);
  }

  const updated = await db
    .update(adminAccounts)
    .set(patch)
    .where(eq(adminAccounts.id, params.adminId))
    .returning();
  return updated[0] ?? null;
}

export async function listTeacherAccounts(): Promise<TeacherAccountSummary[]> {
  const teachers = await db
    .select()
    .from(teacherAccounts)
    .orderBy(teacherAccounts.displayName);

  if (teachers.length === 0) return [];

  const countsRows = await db
    .select({
      ownerTeacherId: classrooms.ownerTeacherId,
      count: sql<number>`count(*)::int`,
    })
    .from(classrooms)
    .where(inArray(classrooms.ownerTeacherId, teachers.map((t) => t.id)))
    .groupBy(classrooms.ownerTeacherId);

  const countMap = new Map<number, number>();
  for (const row of countsRows) {
    if (typeof row.ownerTeacherId === 'number') {
      countMap.set(row.ownerTeacherId, row.count);
    }
  }

  return teachers.map((t) => ({
    id: t.id,
    username: t.username,
    displayName: t.displayName,
    schoolName: t.schoolName,
    isActive: t.isActive,
    classCount: countMap.get(t.id) ?? 0,
    createdAt: t.createdAt.getTime(),
    updatedAt: t.updatedAt.getTime(),
  }));
}

export async function upsertTeacherAccounts(
  entries: Array<{
    username: string;
    displayName: string;
    schoolName?: string;
    password: string;
  }>,
): Promise<TeacherAccountSummary[]> {
  for (const entry of entries) {
    const passwordHash = hashPassword(entry.password);
    await db
      .insert(teacherAccounts)
      .values({
        username: entry.username,
        displayName: entry.displayName,
        schoolName: (entry.schoolName || '').slice(0, 80),
        passwordHash,
        isActive: true,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: teacherAccounts.username,
        set: {
          displayName: entry.displayName,
          ...(entry.schoolName !== undefined
            ? { schoolName: entry.schoolName.slice(0, 80) }
            : {}),
          passwordHash,
          isActive: true,
          updatedAt: new Date(),
        },
      });
  }
  return listTeacherAccounts();
}

export async function toggleTeacherAccountStatus(
  teacherId: number,
  isActive: boolean,
) {
  await db
    .update(teacherAccounts)
    .set({ isActive, updatedAt: new Date() })
    .where(eq(teacherAccounts.id, teacherId));
  return listTeacherAccounts();
}

export async function deleteTeacherAccount(teacherId: number) {
  await db.delete(teacherAccounts).where(eq(teacherAccounts.id, teacherId));
}

export async function authenticateTeacherAccount(params: {
  identifier: string;
  password: string;
}) {
  const rawLower = params.identifier.trim().toLowerCase();
  const normalizedUname = rawLower
    .replace(/[^a-z0-9._-]+/g, '.')
    .replace(/^\.+|\.+$/g, '')
    .slice(0, 32);

  const allTeachers = await db.select().from(teacherAccounts);
  const matched = allTeachers.find(
    (t) =>
      t.username === rawLower ||
      (normalizedUname && t.username === normalizedUname) ||
      t.displayName.trim().toLowerCase() === rawLower,
  );

  if (!matched || !matched.isActive || !verifyPassword(params.password, matched.passwordHash)) {
    return null;
  }
  return matched;
}

export async function getAdminAccountById(adminId: number) {
  const rows = await db
    .select({
      id: adminAccounts.id,
      username: adminAccounts.username,
      displayName: adminAccounts.displayName,
    })
    .from(adminAccounts)
    .where(eq(adminAccounts.id, adminId))
    .limit(1);
  return rows[0] ?? null;
}

export async function getTeacherAccountById(teacherId: number) {
  const rows = await db
    .select({
      id: teacherAccounts.id,
      username: teacherAccounts.username,
      displayName: teacherAccounts.displayName,
      schoolName: teacherAccounts.schoolName,
      isActive: teacherAccounts.isActive,
    })
    .from(teacherAccounts)
    .where(eq(teacherAccounts.id, teacherId))
    .limit(1);
  return rows[0] ?? null;
}

