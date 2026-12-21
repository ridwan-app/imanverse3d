import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';
import {
  extractSessionToken,
  verifyCookieCsrf,
} from '../lib/session-cookie.ts';
import {
  verifyAdminToken,
  verifyStudentToken,
  verifyTeacherToken,
  type AdminTokenPayload,
  type StudentTokenPayload,
  type TeacherTokenPayload,
} from '../lib/student-auth-server.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  studentSession?: StudentTokenPayload;
  teacherSession?: TeacherTokenPayload;
  adminSession?: AdminTokenPayload;
}

export const requireAdmin = (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): void => {
  const { token, fromCookie } = extractSessionToken(req);
  if (!token) {
    res
      .status(401)
      .json({ ok: false, error: 'Silakan masuk sebagai Admin terlebih dahulu.' });
    return;
  }
  if (fromCookie && !verifyCookieCsrf(req)) {
    res.status(403).json({ ok: false, error: 'Permintaan tidak valid.' });
    return;
  }

  const payload = verifyAdminToken(token);
  if (!payload) {
    res.status(401).json({
      ok: false,
      error: 'Sesi Admin tidak valid atau kedaluwarsa. Silakan masuk ulang.',
    });
    return;
  }
  req.adminSession = payload;
  next();
};

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const { token, fromCookie } = extractSessionToken(req);
  if (!token) {
    res
      .status(401)
      .json({ ok: false, error: 'Silakan masuk dengan akun Guru terlebih dahulu.' });
    return;
  }
  if (fromCookie && !verifyCookieCsrf(req)) {
    res.status(403).json({ ok: false, error: 'Permintaan tidak valid.' });
    return;
  }

  if (token.startsWith('stu.') || token.startsWith('adm.')) {
    res
      .status(401)
      .json({ ok: false, error: 'Hanya akun Guru yang dapat mengakses fitur ini.' });
    return;
  }

  if (token.startsWith('tea.')) {
    const teacherPayload = verifyTeacherToken(token);
    if (!teacherPayload) {
      res.status(401).json({
        ok: false,
        error: 'Sesi Guru berakhir. Silakan masuk ulang dengan akun Guru.',
      });
      return;
    }
    req.teacherSession = teacherPayload;
    next();
    return;
  }

  try {
    req.user = await adminAuth.verifyIdToken(token);
    next();
    return;
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    res.status(401).json({
      ok: false,
      error: 'Sesi masuk tidak valid atau kedaluwarsa. Silakan masuk ulang.',
    });
    return;
  }
};

export const requireAnyAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const { token, fromCookie } = extractSessionToken(req);
  if (!token) {
    res.status(401).json({
      ok: false,
      error: 'Silakan masuk sebagai Siswa atau Guru terlebih dahulu.',
    });
    return;
  }
  if (fromCookie && !verifyCookieCsrf(req)) {
    res.status(403).json({ ok: false, error: 'Permintaan tidak valid.' });
    return;
  }

  if (token.startsWith('stu.')) {
    const studentPayload = verifyStudentToken(token);
    if (!studentPayload) {
      res.status(401).json({
        ok: false,
        error: 'Sesi siswa berakhir. Silakan masuk ulang dengan nama dan password.',
      });
      return;
    }
    req.studentSession = studentPayload;
    next();
    return;
  }

  if (token.startsWith('tea.')) {
    const teacherPayload = verifyTeacherToken(token);
    if (!teacherPayload) {
      res.status(401).json({
        ok: false,
        error: 'Sesi Guru berakhir. Silakan masuk ulang.',
      });
      return;
    }
    req.teacherSession = teacherPayload;
    next();
    return;
  }

  if (token.startsWith('adm.')) {
    const adminPayload = verifyAdminToken(token);
    if (!adminPayload) {
      res.status(401).json({
        ok: false,
        error: 'Sesi Admin berakhir. Silakan masuk ulang.',
      });
      return;
    }
    req.adminSession = adminPayload;
    next();
    return;
  }

  try {
    req.user = await adminAuth.verifyIdToken(token);
    next();
    return;
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    res.status(401).json({
      ok: false,
      error: 'Sesi masuk tidak valid atau kedaluwarsa. Silakan masuk ulang.',
    });
    return;
  }
};
