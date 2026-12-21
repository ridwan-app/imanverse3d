import crypto from 'crypto';

const SESSION_SECRET =
  process.env['STUDENT_SESSION_SECRET'] || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export interface StudentTokenPayload {
  sid: number;
  cid: number;
  code: string;
  uname: string;
  name: string;
  exp: number;
}

export interface TeacherTokenPayload {
  tid: number;
  uname: string;
  name: string;
  exp: number;
}

export interface AdminTokenPayload {
  aid: number;
  uname: string;
  name: string;
  exp: number;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, hexHash] = parts;
  if (!salt || !hexHash) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(hexHash, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export const hashStudentPassword = hashPassword;
export const verifyStudentPassword = verifyPassword;

function signPrefixedToken(prefix: 'stu' | 'tea' | 'adm', payload: object): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`${prefix}.${encoded}`)
    .digest('base64url');
  return `${prefix}.${encoded}.${sig}`;
}

function verifyPrefixedToken(prefix: 'stu' | 'tea' | 'adm', token: string): unknown | null {
  if (!token.startsWith(`${prefix}.`)) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, encoded, sig] = parts;
  if (!encoded || !sig) return null;

  try {
    const expectedSig = crypto
      .createHmac('sha256', SESSION_SECRET)
      .update(`${prefix}.${encoded}`)
      .digest('base64url');
    const a = Buffer.from(sig, 'utf-8');
    const b = Buffer.from(expectedSig, 'utf-8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }
    return JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8'));
  } catch {
    return null;
  }
}

export function signStudentToken(params: {
  studentAccountId: number;
  classroomId: number;
  classroomCode: string;
  username: string;
  displayName: string;
}): string {
  const payload: StudentTokenPayload = {
    sid: params.studentAccountId,
    cid: params.classroomId,
    code: params.classroomCode,
    uname: params.username,
    name: params.displayName,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  return signPrefixedToken('stu', payload);
}

export function verifyStudentToken(token: string): StudentTokenPayload | null {
  const parsed = verifyPrefixedToken('stu', token) as Partial<StudentTokenPayload> | null;
  if (
    !parsed ||
    typeof parsed.sid !== 'number' ||
    typeof parsed.cid !== 'number' ||
    typeof parsed.code !== 'string' ||
    typeof parsed.uname !== 'string' ||
    typeof parsed.name !== 'string' ||
    typeof parsed.exp !== 'number' ||
    parsed.exp <= Date.now()
  ) {
    return null;
  }
  return parsed as StudentTokenPayload;
}

export function signTeacherToken(params: {
  teacherId: number;
  username: string;
  displayName: string;
}): string {
  const payload: TeacherTokenPayload = {
    tid: params.teacherId,
    uname: params.username,
    name: params.displayName,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  return signPrefixedToken('tea', payload);
}

export function verifyTeacherToken(token: string): TeacherTokenPayload | null {
  const parsed = verifyPrefixedToken('tea', token) as Partial<TeacherTokenPayload> | null;
  if (
    !parsed ||
    typeof parsed.tid !== 'number' ||
    typeof parsed.uname !== 'string' ||
    typeof parsed.name !== 'string' ||
    typeof parsed.exp !== 'number' ||
    parsed.exp <= Date.now()
  ) {
    return null;
  }
  return parsed as TeacherTokenPayload;
}

export function signAdminToken(params: {
  adminId: number;
  username: string;
  displayName: string;
}): string {
  const payload: AdminTokenPayload = {
    aid: params.adminId,
    uname: params.username,
    name: params.displayName,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  return signPrefixedToken('adm', payload);
}

export function verifyAdminToken(token: string): AdminTokenPayload | null {
  const parsed = verifyPrefixedToken('adm', token) as Partial<AdminTokenPayload> | null;
  if (
    !parsed ||
    typeof parsed.aid !== 'number' ||
    typeof parsed.uname !== 'string' ||
    typeof parsed.name !== 'string' ||
    typeof parsed.exp !== 'number' ||
    parsed.exp <= Date.now()
  ) {
    return null;
  }
  return parsed as AdminTokenPayload;
}
