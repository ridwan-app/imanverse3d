import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { getStudentSessionToken, setStudentSessionToken } from './firebase';

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

const SB_TOKEN_STORAGE_KEY = 'imanverse_sb_session_v1';

export const isSupabaseEnabled = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const supabase: SupabaseClient | null = isSupabaseEnabled
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
      realtime: {
        params: {
          eventsPerSecond: 15,
        },
      },
    })
  : null;

export function getSupabaseSessionToken(): string | null {
  const mem = getStudentSessionToken();
  if (mem) return mem;
  if (typeof window === 'undefined') return null;
  try {
    const saved = window.localStorage.getItem(SB_TOKEN_STORAGE_KEY);
    if (saved) {
      setStudentSessionToken(saved);
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

export function saveSupabaseSessionToken(token: string | null) {
  setStudentSessionToken(token);
  if (typeof window === 'undefined') return;
  try {
    if (token) {
      window.localStorage.setItem(SB_TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(SB_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export async function callSupabaseRpc<T>(
  fnName: string,
  args: Record<string, unknown> = {},
): Promise<T & { ok?: boolean; error?: string }> {
  if (!supabase) {
    return {
      ok: false,
      error: 'Konfigurasi Supabase belum diisi.',
    } as T & { ok?: boolean; error?: string };
  }
  try {
    const { data, error } = await supabase.rpc(fnName, args);
    if (error) {
      return {
        ok: false,
        error: error.message || 'Gagal terhubung ke server Supabase.',
      } as T & { ok?: boolean; error?: string };
    }
    return (data || { ok: false, error: 'Respons kosong dari server.' }) as T & {
      ok?: boolean;
      error?: string;
    };
  } catch {
    return {
      ok: false,
      error: 'Gagal terhubung ke server Supabase.',
    } as T & { ok?: boolean; error?: string };
  }
}
