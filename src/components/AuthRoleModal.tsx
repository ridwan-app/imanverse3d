import React, { useState } from 'react';
import { Eye, EyeOff, LogIn, X } from 'lucide-react';
import { unifiedLoginApi, UnifiedLoginResponse } from '../utils/multiplayerClient';

interface AuthRoleModalProps {
  defaultClassCode?: string;
  onLoginSuccess: (res: UnifiedLoginResponse) => void;
  onClose: () => void;
}

export const AuthRoleModal: React.FC<AuthRoleModalProps> = ({
  defaultClassCode,
  onLoginSuccess,
  onClose,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUser = username.trim();
    if (!cleanUser) {
      setErrMsg('Masukkan username.');
      return;
    }
    if (!password) {
      setErrMsg('Masukkan password.');
      return;
    }

    setBusy(true);
    setErrMsg(null);
    try {
      const res = await unifiedLoginApi({
        username: cleanUser,
        password,
        code: defaultClassCode,
      });
      if (res.ok && res.token && res.role) {
        setPassword('');
        onLoginSuccess(res);
      } else {
        setErrMsg(res.error || 'Username atau password salah.');
      }
    } catch {
      setErrMsg('Gagal terhubung ke server.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b0e24]/85 p-3 sm:p-4">
      <div className="w-full max-w-sm rounded-3xl border-2 border-[#3d4687] bg-[#1f2550] text-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-[#3d4687] bg-[#14183a] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <LogIn className="w-5 h-5 text-[#fbbf24] shrink-0" />
            <h2 className="text-base font-extrabold font-display">Masuk</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="rounded-xl bg-[#2a3166] border border-[#3d4687] p-2 text-slate-200 hover:bg-[#3d4687] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label
              htmlFor="login-username"
              className="block text-xs font-extrabold text-slate-200 mb-1.5"
            >
              Username
            </label>
            <input
              id="login-username"
              type="text"
              autoComplete="username"
              autoFocus
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setErrMsg(null);
              }}
              placeholder="Masukkan username"
              className="w-full rounded-xl border-2 border-[#3d4687] bg-[#14183a] px-3.5 py-2.5 text-sm font-bold text-white focus:border-[#fbbf24] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-xs font-extrabold text-slate-200 mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="login-password"
                type={showPw ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setErrMsg(null);
                }}
                placeholder="Masukkan password"
                className="w-full rounded-xl border-2 border-[#3d4687] bg-[#14183a] px-3.5 py-2.5 pr-10 text-sm font-bold text-white focus:border-[#fbbf24] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                aria-label="Lihat password"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {errMsg && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/50 px-3 py-2 text-xs font-bold text-rose-200">
              {errMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#fbbf24] border-b-4 border-[#d97706] px-4 py-2.5 text-sm font-extrabold text-[#14183a] active:translate-y-[2px] cursor-pointer disabled:opacity-60"
          >
            <LogIn className="w-4 h-4" />
            <span>{busy ? 'Memeriksa...' : 'Masuk'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
