import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  ClipboardPaste,
  Copy,
  KeyRound,
  LogOut,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  AdminAuthResponse,
  AdminSessionInfo,
  deleteAdminTeacherApi,
  fetchAdminTeachersApi,
  saveAdminTeachersApi,
  TeacherAccountItem,
  toggleAdminTeacherStatusApi,
  updateAdminPasswordApi,
} from '../utils/multiplayerClient';

interface AdminPanelModalProps {
  adminSession: AdminSessionInfo;
  onAdminUpdated: (res: AdminAuthResponse) => void;
  onSignOut: () => void;
  onClose: () => void;
}

function suggestTeacherUsername(rawName: string): string {
  return rawName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '')
    .slice(0, 32);
}

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  adminSession,
  onAdminUpdated,
  onSignOut,
  onClose,
}) => {
  const [tab, setTab] = useState<'teachers' | 'security'>('teachers');
  const [teachers, setTeachers] = useState<TeacherAccountItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Single teacher form
  const [teacherName, setTeacherName] = useState('');
  const [teacherUsername, setTeacherUsername] = useState('');
  const [usernameTouched, setUsernameTouched] = useState(false);
  const [teacherSchool, setTeacherSchool] = useState('');
  const [teacherPassword, setTeacherPassword] = useState('');

  // Bulk import
  const [bulkText, setBulkText] = useState('');

  // Inline password reset & delete confirm
  const [editingPwId, setEditingPwId] = useState<number | null>(null);
  const [editingPwVal, setEditingPwVal] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  // Credential copy helper
  const [lastSavedCreds, setLastSavedCreds] = useState<
    Array<{ displayName: string; username: string; password: string; schoolName?: string }>
  >([]);
  const [copiedCreds, setCopiedCreds] = useState(false);

  // Admin credentials change
  const [adminUsernameInput, setAdminUsernameInput] = useState(adminSession.username);
  const [adminNameInput, setAdminNameInput] = useState(adminSession.displayName);
  const [newAdminPw, setNewAdminPw] = useState('');
  const [confirmAdminPw, setConfirmAdminPw] = useState('');

  const flash = (kind: 'ok' | 'err', text: string) => {
    setStatusMsg({ kind, text });
    window.setTimeout(() => setStatusMsg(null), 3500);
  };

  const loadTeachers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchAdminTeachersApi();
      if (res.ok && Array.isArray(res.teachers)) {
        setTeachers(res.teachers);
      } else {
        flash('err', res.error || 'Gagal memuat daftar guru.');
      }
    } catch {
      flash('err', 'Gagal terhubung ke server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTeachers();
  }, [loadTeachers]);

  const parsedBulkTeachers = useMemo(() => {
    const rows: Array<{
      displayName: string;
      username: string;
      password: string;
      schoolName?: string;
    }> = [];
    const seen = new Set<string>();
    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    for (const line of lines) {
      const parts = line
        .split(/\t|\||;|,/)
        .map((p) => p.trim())
        .filter(Boolean);
      if (parts.length < 2) continue;

      let displayName = '';
      let username = '';
      let password = '';
      let schoolName = '';

      if (parts.length === 2) {
        displayName = parts[0];
        username = suggestTeacherUsername(parts[0]);
        password = parts[1];
      } else {
        displayName = parts[0];
        username = suggestTeacherUsername(parts[1] || parts[0]);
        password = parts[2];
        schoolName = parts[3] || '';
      }

      if (!displayName || username.length < 2 || password.length < 4) continue;
      if (seen.has(username)) continue;
      seen.add(username);
      rows.push({
        displayName: displayName.slice(0, 64),
        username,
        password: password.slice(0, 64),
        schoolName: schoolName.slice(0, 80),
      });
    }
    return rows;
  }, [bulkText]);

  const handleSaveSingleTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    const displayName = teacherName.trim();
    const username = suggestTeacherUsername(teacherUsername || displayName);
    const password = teacherPassword.trim();
    if (!displayName || username.length < 2 || password.length < 4) {
      flash('err', 'Isi Nama Guru, Username (min 2 huruf), dan Password (min 4 karakter).');
      return;
    }
    setSaving(true);
    try {
      const res = await saveAdminTeachersApi([
        {
          displayName,
          username,
          schoolName: teacherSchool.trim(),
          password,
        },
      ]);
      if (res.ok && Array.isArray(res.teachers)) {
        setTeachers(res.teachers);
        setLastSavedCreds((prev) => [
          { displayName, username, password, schoolName: teacherSchool.trim() },
          ...prev.filter((item) => item.username !== username),
        ]);
        setTeacherName('');
        setTeacherUsername('');
        setUsernameTouched(false);
        setTeacherSchool('');
        setTeacherPassword('');
        flash('ok', `Akun guru "${displayName}" (${username}) berhasil disimpan.`);
      } else {
        flash('err', res.error || 'Gagal menyimpan akun guru.');
      }
    } catch {
      flash('err', 'Gagal terhubung ke server.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveBulkTeachers = async () => {
    if (parsedBulkTeachers.length === 0) {
      flash('err', 'Format belum sesuai. Contoh: Ustadz Ahmad | 1234');
      return;
    }
    setSaving(true);
    try {
      const res = await saveAdminTeachersApi(parsedBulkTeachers);
      if (res.ok && Array.isArray(res.teachers)) {
        setTeachers(res.teachers);
        setLastSavedCreds((prev) => {
          const map = new Map(prev.map((item) => [item.username, item]));
          for (const row of parsedBulkTeachers) {
            map.set(row.username, row);
          }
          return Array.from(map.values());
        });
        setBulkText('');
        flash('ok', `${res.savedCount ?? parsedBulkTeachers.length} akun guru berhasil disimpan!`);
      } else {
        flash('err', res.error || 'Gagal mengimpor daftar guru.');
      }
    } catch {
      flash('err', 'Gagal terhubung ke server.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetTeacherPw = async (teacher: TeacherAccountItem) => {
    const nextPw = editingPwVal.trim();
    if (nextPw.length < 4) {
      flash('err', 'Password baru minimal 4 karakter.');
      return;
    }
    setSaving(true);
    try {
      const res = await saveAdminTeachersApi([
        {
          displayName: teacher.displayName,
          username: teacher.username,
          schoolName: teacher.schoolName,
          password: nextPw,
        },
      ]);
      if (res.ok && Array.isArray(res.teachers)) {
        setTeachers(res.teachers);
        setLastSavedCreds((prev) => [
          {
            displayName: teacher.displayName,
            username: teacher.username,
            password: nextPw,
            schoolName: teacher.schoolName,
          },
          ...prev.filter((item) => item.username !== teacher.username),
        ]);
        setEditingPwId(null);
        setEditingPwVal('');
        flash('ok', `Password ${teacher.displayName} berhasil diubah.`);
      } else {
        flash('err', res.error || 'Gagal mengubah password guru.');
      }
    } catch {
      flash('err', 'Gagal terhubung ke server.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (teacher: TeacherAccountItem) => {
    setSaving(true);
    try {
      const res = await toggleAdminTeacherStatusApi(teacher.id, !teacher.isActive);
      if (res.ok && Array.isArray(res.teachers)) {
        setTeachers(res.teachers);
        flash(
          'ok',
          `${teacher.displayName} kini ${!teacher.isActive ? 'Aktif' : 'Nonaktif'}.`
        );
      } else {
        flash('err', res.error || 'Gagal mengubah status akun.');
      }
    } catch {
      flash('err', 'Gagal terhubung ke server.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTeacher = async (teacher: TeacherAccountItem) => {
    setSaving(true);
    try {
      const res = await deleteAdminTeacherApi(teacher.id);
      if (res.ok) {
        setTeachers((prev) => prev.filter((item) => item.id !== teacher.id));
        setLastSavedCreds((prev) =>
          prev.filter((item) => item.username !== teacher.username)
        );
        setConfirmDeleteId(null);
        flash('ok', `Akun guru ${teacher.displayName} dihapus.`);
      } else {
        flash('err', res.error || 'Gagal menghapus akun guru.');
      }
    } catch {
      flash('err', 'Gagal terhubung ke server.');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyTeacherCredentials = () => {
    const appUrl = `${window.location.origin}${window.location.pathname}`;
    const credMap = new Map(lastSavedCreds.map((c) => [c.username, c.password]));
    const lines = [
      `Akun Guru ImanVerse 3D`,
      `Tautan Aplikasi: ${appUrl}`,
      `Cara Masuk: Klik Masuk (pojok kanan atas) -> Pilih Guru`,
      '',
      ...teachers.map((t, idx) => {
        const pw = credMap.get(t.username);
        return pw
          ? `${idx + 1}. ${t.displayName} | Username: ${t.username} | Password: ${pw}`
          : `${idx + 1}. ${t.displayName} | Username: ${t.username}`;
      }),
    ];
    if (navigator.clipboard) {
      navigator.clipboard.writeText(lines.join('\n')).catch(() => {});
    }
    setCopiedCreds(true);
    window.setTimeout(() => setCopiedCreds(false), 3000);
  };

  const handleUpdateAdminPw = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUsername = adminUsernameInput.trim().toLowerCase();
    const cleanName = adminNameInput.trim();
    const trimmedPw = newAdminPw.trim();

    if (cleanUsername.length < 3) {
      flash('err', 'Username admin minimal 3 karakter.');
      return;
    }
    if (!cleanName) {
      flash('err', 'Nama tampilan admin tidak boleh kosong.');
      return;
    }
    if (trimmedPw && trimmedPw.length < 6) {
      flash('err', 'Password admin minimal 6 karakter.');
      return;
    }
    if (trimmedPw && trimmedPw !== confirmAdminPw.trim()) {
      flash('err', 'Konfirmasi password belum cocok.');
      return;
    }

    setSaving(true);
    try {
      const res = await updateAdminPasswordApi({
        username: cleanUsername,
        displayName: cleanName,
        ...(trimmedPw ? { newPassword: trimmedPw } : {}),
      });
      if (res.ok) {
        onAdminUpdated(res);
        setNewAdminPw('');
        setConfirmAdminPw('');
        flash('ok', 'Akun Admin berhasil diperbarui.');
      } else {
        flash('err', res.error || 'Gagal memperbarui akun Admin.');
      }
    } catch {
      flash('err', 'Gagal terhubung ke server.');
    } finally {
      setSaving(false);
    }
  };

  const totalClasses = teachers.reduce((sum, t) => sum + t.classCount, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b0e24]/85 p-2.5 sm:p-5">
      <div className="w-full max-w-5xl rounded-3xl border-2 border-[#3d4687] bg-[#1f2550] text-white shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#3d4687] bg-[#14183a] px-4 sm:px-6 py-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <ShieldCheck className="w-6 h-6 text-[#38bdf8] shrink-0" />
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold font-display truncate">
                Panel Admin · Kelola Akun Guru
              </h2>
              <div className="text-[11px] font-bold text-slate-300 truncate">
                Masuk sebagai {adminSession.displayName} (@{adminSession.username})
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 max-w-full">
            <div className="flex items-center gap-1 rounded-xl bg-[#2a3166] p-1">
              <button
                type="button"
                onClick={() => setTab('teachers')}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors cursor-pointer ${
                  tab === 'teachers'
                    ? 'bg-[#38bdf8] text-[#0f172a]'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                Akun Guru ({teachers.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('security')}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors cursor-pointer ${
                  tab === 'security'
                    ? 'bg-[#38bdf8] text-[#0f172a]'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                Keamanan Admin
              </button>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              title="Keluar Admin"
              className="rounded-xl bg-[#2a3166] hover:bg-rose-600/80 border border-[#3d4687] px-3 py-2 text-xs font-extrabold text-slate-200 hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="rounded-xl bg-[#2a3166] border border-[#3d4687] p-2 text-slate-200 hover:bg-[#3d4687] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {statusMsg && (
          <div
            className={`border-b px-6 py-2 text-xs font-extrabold ${
              statusMsg.kind === 'ok'
                ? 'bg-[#14532d] border-[#22c55e] text-emerald-200'
                : 'bg-rose-950 border-rose-500 text-rose-200'
            }`}
          >
            {statusMsg.text}
          </div>
        )}

        {tab === 'teachers' && (
          <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
            {/* Compact Summary Row */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="rounded-2xl border border-[#3d4687] bg-[#14183a] p-3.5">
                <div className="text-[11px] font-bold text-slate-300">Total Akun Guru</div>
                <div className="text-xl font-extrabold text-[#38bdf8] font-mono-num mt-0.5">
                  {teachers.length}
                </div>
              </div>
              <div className="rounded-2xl border border-[#3d4687] bg-[#14183a] p-3.5">
                <div className="text-[11px] font-bold text-slate-300">Guru Aktif</div>
                <div className="text-xl font-extrabold text-[#22c55e] font-mono-num mt-0.5">
                  {teachers.filter((t) => t.isActive).length}
                </div>
              </div>
              <div className="col-span-2 sm:col-span-1 rounded-2xl border border-[#3d4687] bg-[#14183a] p-3.5">
                <div className="text-[11px] font-bold text-slate-300">Kelas Dibuat Guru</div>
                <div className="text-xl font-extrabold text-[#fbbf24] font-mono-num mt-0.5">
                  {totalClasses}
                </div>
              </div>
            </div>

            {/* Add Single + Bulk Import */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <form
                onSubmit={handleSaveSingleTeacher}
                className="rounded-2xl border-2 border-[#3d4687] bg-[#2a3166] p-4 space-y-3"
              >
                <div className="flex items-center gap-2 text-sm font-extrabold text-[#38bdf8]">
                  <UserPlus className="w-4 h-4" />
                  <span>Tambah 1 Akun Guru</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-extrabold text-slate-300 mb-1">
                      Nama Guru
                    </label>
                    <input
                      type="text"
                      value={teacherName}
                      onChange={(e) => {
                        const val = e.target.value;
                        setTeacherName(val);
                        if (!usernameTouched) {
                          setTeacherUsername(suggestTeacherUsername(val));
                        }
                      }}
                      placeholder="Contoh: Ustadz Ahmad"
                      className="w-full rounded-xl border border-[#3d4687] bg-[#14183a] px-3 py-2 text-xs font-bold text-white focus:border-[#38bdf8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-extrabold text-slate-300 mb-1">
                      Username Login
                    </label>
                    <input
                      type="text"
                      value={teacherUsername}
                      onChange={(e) => {
                        setUsernameTouched(true);
                        setTeacherUsername(e.target.value.toLowerCase());
                      }}
                      placeholder="ustadz.ahmad"
                      className="w-full rounded-xl border border-[#3d4687] bg-[#14183a] px-3 py-2 text-xs font-mono-num text-sky-200 focus:border-[#38bdf8] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-extrabold text-slate-300 mb-1">
                      Sekolah / Madrasah (Opsional)
                    </label>
                    <input
                      type="text"
                      value={teacherSchool}
                      onChange={(e) => setTeacherSchool(e.target.value)}
                      placeholder="SDN 01 / MI Al-Falah"
                      className="w-full rounded-xl border border-[#3d4687] bg-[#14183a] px-3 py-2 text-xs font-bold text-white focus:border-[#38bdf8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-extrabold text-slate-300 mb-1">
                      Password (min 4 karakter)
                    </label>
                    <input
                      type="text"
                      value={teacherPassword}
                      onChange={(e) => setTeacherPassword(e.target.value)}
                      placeholder="Contoh: guru123"
                      className="w-full rounded-xl border border-[#3d4687] bg-[#14183a] px-3 py-2 text-xs font-mono-num text-white focus:border-[#38bdf8] focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#22c55e] border-b-4 border-[#15803d] px-4 py-2.5 text-xs font-extrabold text-[#14183a] active:translate-y-[2px] cursor-pointer disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" />
                  <span>{saving ? 'Menyimpan...' : 'Simpan Akun Guru'}</span>
                </button>
              </form>

              <div className="rounded-2xl border-2 border-[#3d4687] bg-[#2a3166] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-extrabold text-[#fbbf24]">
                    <ClipboardPaste className="w-4 h-4" />
                    <span>Impor Daftar Guru Sekaligus</span>
                  </div>
                  {parsedBulkTeachers.length > 0 && (
                    <span className="rounded-lg bg-[#14532d] px-2 py-0.5 text-[11px] font-extrabold text-emerald-200 font-mono-num">
                      {parsedBulkTeachers.length} siap
                    </span>
                  )}
                </div>
                <textarea
                  rows={4}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder={
                    'Format 1 baris 1 guru (bisa tempel dari Excel):\nUstadz Ahmad | guru123\nUstadzah Aisyah | aisyah.pai | 4567 | SDN 01'
                  }
                  className="w-full rounded-xl border border-[#3d4687] bg-[#14183a] p-3 text-xs font-mono-num text-emerald-200 focus:border-[#fbbf24] focus:outline-none"
                />
                <button
                  type="button"
                  disabled={saving || parsedBulkTeachers.length === 0}
                  onClick={handleSaveBulkTeachers}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#fbbf24] border-b-4 border-[#d97706] px-4 py-2.5 text-xs font-extrabold text-[#14183a] active:translate-y-[2px] cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>
                    {saving
                      ? 'Menyimpan...'
                      : `Simpan ${parsedBulkTeachers.length || ''} Daftar Guru`}
                  </span>
                </button>
              </div>
            </div>

            {/* Teachers Table */}
            <div className="rounded-2xl border-2 border-[#3d4687] bg-[#14183a] overflow-hidden">
              <div className="px-4 py-3 border-b border-[#3d4687] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-extrabold text-white">
                  <Users className="w-4 h-4 text-[#38bdf8]" />
                  <span>Daftar Akun Guru ({teachers.length})</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void loadTeachers()}
                    disabled={loading}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#2a3166] border border-[#3d4687] hover:border-[#38bdf8] px-3 py-1.5 text-xs font-extrabold text-white cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Muat
                  </button>
                  {teachers.length > 0 && (
                    <button
                      type="button"
                      onClick={handleCopyTeacherCredentials}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#2e7df6] border-b-4 border-[#1d4ed8] px-3 py-1.5 text-xs font-extrabold text-white cursor-pointer"
                    >
                      {copiedCreds ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedCreds ? 'Tersalin!' : 'Salin Info Login Guru'}
                    </button>
                  )}
                </div>
              </div>

              {loading ? (
                <div className="p-6 text-center text-xs font-bold text-slate-300">
                  Memuat daftar guru...
                </div>
              ) : teachers.length === 0 ? (
                <div className="p-6 text-center text-xs font-bold text-slate-400">
                  Belum ada akun guru. Tambahkan akun guru di formulir atas agar guru dapat membuat kelas dan daftar siswa.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#1f2550] text-slate-300 border-b border-[#3d4687]">
                      <tr>
                        <th className="px-4 py-2.5 font-extrabold">Nama Guru</th>
                        <th className="px-4 py-2.5 font-extrabold">Username</th>
                        <th className="px-4 py-2.5 font-extrabold">Sekolah</th>
                        <th className="px-4 py-2.5 font-extrabold">Kelas</th>
                        <th className="px-4 py-2.5 font-extrabold">Status</th>
                        <th className="px-4 py-2.5 font-extrabold text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#3d4687]">
                      {teachers.map((t) => (
                        <tr key={t.id} className="hover:bg-[#2a3166]/40">
                          <td className="px-4 py-2.5 font-extrabold text-white">
                            {t.displayName}
                          </td>
                          <td className="px-4 py-2.5 font-mono-num text-sky-300">
                            {t.username}
                          </td>
                          <td className="px-4 py-2.5 text-slate-300">
                            {t.schoolName || '-'}
                          </td>
                          <td className="px-4 py-2.5 font-mono-num font-bold text-[#fbbf24]">
                            {t.classCount}
                          </td>
                          <td className="px-4 py-2.5">
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => void handleToggleStatus(t)}
                              className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold cursor-pointer transition-colors ${
                                t.isActive
                                  ? 'bg-[#14532d]/80 text-emerald-300 hover:bg-[#14532d]'
                                  : 'bg-[#2a3166] text-slate-400 hover:text-white'
                              }`}
                            >
                              {t.isActive ? 'Aktif' : 'Nonaktif'}
                            </button>
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            {editingPwId === t.id ? (
                              <div className="inline-flex items-center gap-1.5">
                                <input
                                  type="text"
                                  value={editingPwVal}
                                  onChange={(e) => setEditingPwVal(e.target.value)}
                                  placeholder="Password baru"
                                  className="w-28 rounded-lg border border-[#38bdf8] bg-[#1f2550] px-2 py-1 text-xs text-white"
                                />
                                <button
                                  type="button"
                                  disabled={saving}
                                  onClick={() => void handleResetTeacherPw(t)}
                                  className="rounded-lg bg-[#22c55e] px-2.5 py-1 text-[11px] font-extrabold text-[#14183a] cursor-pointer"
                                >
                                  Simpan
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingPwId(null);
                                    setEditingPwVal('');
                                  }}
                                  className="rounded-lg bg-[#2a3166] px-2 py-1 text-[11px] font-bold text-slate-300 cursor-pointer"
                                >
                                  Batal
                                </button>
                              </div>
                            ) : confirmDeleteId === t.id ? (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={saving}
                                  onClick={() => void handleDeleteTeacher(t)}
                                  className="rounded-lg bg-[#ef4444] px-2.5 py-1 text-[11px] font-extrabold text-white cursor-pointer"
                                >
                                  Ya, Hapus
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="rounded-lg bg-[#2a3166] px-2 py-1 text-[11px] font-bold text-slate-300 cursor-pointer"
                                >
                                  Batal
                                </button>
                              </div>
                            ) : (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setConfirmDeleteId(null);
                                    setEditingPwId(t.id);
                                    setEditingPwVal('');
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg bg-[#2a3166] hover:bg-[#3d4687] px-2.5 py-1 text-[11px] font-bold text-amber-200 cursor-pointer"
                                >
                                  <KeyRound className="w-3 h-3" /> Reset PW
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingPwId(null);
                                    setConfirmDeleteId(t.id);
                                  }}
                                  aria-label={`Hapus ${t.displayName}`}
                                  className="rounded-lg bg-[#7f1d1d]/70 hover:bg-[#ef4444] p-1.5 text-rose-200 hover:text-white cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'security' && (
          <div className="p-6 overflow-y-auto">
            <form
              onSubmit={handleUpdateAdminPw}
              className="max-w-md rounded-2xl border-2 border-[#3d4687] bg-[#14183a] p-5 space-y-4"
            >
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#38bdf8]">
                <KeyRound className="w-4 h-4" />
                <span>Pengaturan Akun &amp; Password Admin</span>
              </div>
              <div>
                <label className="block text-[11px] font-extrabold text-slate-300 mb-1">
                  Username Login Admin
                </label>
                <input
                  type="text"
                  value={adminUsernameInput}
                  onChange={(e) => setAdminUsernameInput(e.target.value.toLowerCase())}
                  placeholder="admin"
                  className="w-full rounded-xl border border-[#3d4687] bg-[#1f2550] px-3 py-2 text-xs font-mono-num font-bold text-white focus:border-[#38bdf8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-extrabold text-slate-300 mb-1">
                  Nama Tampilan
                </label>
                <input
                  type="text"
                  value={adminNameInput}
                  onChange={(e) => setAdminNameInput(e.target.value)}
                  placeholder="Administrator"
                  className="w-full rounded-xl border border-[#3d4687] bg-[#1f2550] px-3 py-2 text-xs font-bold text-white focus:border-[#38bdf8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-extrabold text-slate-300 mb-1">
                  Password Baru (opsional, min 6 karakter)
                </label>
                <input
                  type="password"
                  value={newAdminPw}
                  onChange={(e) => setNewAdminPw(e.target.value)}
                  placeholder="Kosongkan jika tidak ganti password"
                  className="w-full rounded-xl border border-[#3d4687] bg-[#1f2550] px-3 py-2 text-xs font-bold text-white focus:border-[#38bdf8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-extrabold text-slate-300 mb-1">
                  Ulangi Password Baru
                </label>
                <input
                  type="password"
                  value={confirmAdminPw}
                  onChange={(e) => setConfirmAdminPw(e.target.value)}
                  placeholder="Ketik ulang password baru"
                  className="w-full rounded-xl border border-[#3d4687] bg-[#1f2550] px-3 py-2 text-xs font-bold text-white focus:border-[#38bdf8] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-[#38bdf8] border-b-4 border-[#0284c7] px-4 py-2.5 text-xs font-extrabold text-[#0f172a] active:translate-y-[2px] cursor-pointer disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Menyimpan...' : 'Simpan Pengaturan Admin'}</span>
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
