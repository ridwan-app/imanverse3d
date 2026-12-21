import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleAuthProvider = new GoogleAuthProvider();

export const signInWithGoogle = () => signInWithPopup(auth, googleAuthProvider);
export const logOut = () => signOut(auth);
export { onAuthStateChanged, type User };

// Role session Bearer token (adm./tea./stu.) kept strictly in JS memory (never localStorage/sessionStorage)
let inMemorySessionToken: string | null = null;

export function setAuthSessionToken(token: string | null) {
  inMemorySessionToken = token;
}

export function getAuthSessionToken(): string | null {
  return inMemorySessionToken;
}

export const setStudentSessionToken = setAuthSessionToken;
export const getStudentSessionToken = getAuthSessionToken;

export async function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  headers.set('X-Requested-With', 'ImanVerse');

  if (inMemorySessionToken) {
    headers.set('Authorization', `Bearer ${inMemorySessionToken}`);
    return fetch(input, { ...init, headers, credentials: 'same-origin' });
  }

  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) {
    throw new Error('User must be signed in.');
  }
  const token = await user.getIdToken();
  headers.set('Authorization', `Bearer ${token}`);
  return fetch(input, { ...init, headers, credentials: 'same-origin' });
}
