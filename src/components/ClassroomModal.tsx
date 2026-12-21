import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  GraduationCap,
  LogIn,
  LogOut,
  RefreshCw,
  School,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import type { User } from '../lib/firebase';
import { ClassroomSession, PeerPlayerState, PlayerProgress } from '../types/pai';
import { AvatarPortraitIcon } from './AvatarPortraitIcon';
import {
  fetchClassroomApi,
  StudentSessionInfo,
} from '../utils/multiplayerClient';

interface ClassroomModalProps {
  progress: PlayerProgress;
  classroom: ClassroomSession | null;
  remotePeers: PeerPlayerState[];
  wsConnected: boolean;
  authUser: User | null;
  studentSession: StudentSessionInfo | null;
  onOpenLogin: () => void;
  onSignOut: () => void;
  onJoinedClassroom: (session: ClassroomSession) => void;
  onJoinPublicRoom: () => void;
  onLeaveRoom: () => void;
  onClose: () => void;
}

export const ClassroomModal: React.FC<ClassroomModalProps> = ({
  progress,
  classroom,
  remotePeers,
  wsConnected,
  authUser,
  studentSession,
  onOpenLogin,
  onSignOut,
  onJoinedClassroom,
  onJoinPublicRoom,
  onLeaveRoom,
  onClose,
}) => {
  const [liveClassroom, setLiveClassroom] = useState<ClassroomSession | null>(classroom);
  const classTitleLabel = liveClassroom?.title || 'Kelas Saya';

  useEffect(() => {
    setLiveClassroom(classroom);
  }, [classroom]);

  const handleRefresh = async () => {
    if (!progress.classroomCode || progress.classroomCode === 'UMUM') return;
    try {
      const res = await fetchClassroomApi(progress.classroomCode);
      if (res.ok && res.classroom) {
        setLiveClassroom(res.classroom);
        onJoinedClassroom(res.classroom);
      }
    } catch {
      // Ignore
    }
  };

  const roster = liveClassroom
    ? Object.values(liveClassroom.students).sort(
        (a, b) =>
          b.buildingsDone * 100 +
          b.avgScore +
          b.level * 20 -
          (a.buildingsDone * 100 + a.avgScore + a.level * 20)
      )
    : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b0e24]/85 p-3 sm:p-4">
      <div className="w-full max-w-2xl rounded-3xl border-2 border-[#3d4687] bg-[#1f2550] text-white shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between gap-3 border-b border-[#3d4687] bg-[#14183a] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <School className="w-6 h-6 text-[#38bdf8]" />
            <div>
              <h2 className="text-base sm:text-lg font-extrabold font-display">
                Kelas Online
              </h2>
              <div className="text-xs font-bold text-slate-300">
                {studentSession
                  ? `${classTitleLabel} · ${wsConnected ? 'Terhubung' : 'Menghubungkan...'}`
                  : progress.classroomCode === 'UMUM'
                  ? `Ruang Umum · ${remotePeers.length + 1} pemain online`
                  : progress.classroomCode
                  ? `${classTitleLabel} · ${wsConnected ? 'Terhubung' : 'Menghubungkan...'}`
                  : 'Masuk untuk terhubung ke kelasmu'}
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Tutup"
            className="rounded-xl bg-[#2a3166] border border-[#3d4687] p-2 text-slate-200 hover:bg-[#3d4687] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {/* Active Account or Sign-In Box */}
          <div className="rounded-2xl border border-[#3d4687] bg-[#14183a] p-4 space-y-3">
            {studentSession ? (
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5">
                  <GraduationCap className="w-5 h-5 text-[#22c55e] shrink-0" />
                  <div>
                    <div className="text-xs font-extrabold text-white">
                      {studentSession.displayName} ({studentSession.username})
                    </div>
                    <div className="text-[11px] font-bold text-emerald-300">
                      {classTitleLabel} · Progres tersimpan otomatis
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#7f1d1d]/80 hover:bg-[#ef4444] border border-[#ef4444]/50 px-3.5 py-2 text-xs font-extrabold text-white cursor-pointer transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" /> Keluar
                </button>
              </div>
            ) : !authUser ? (
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="text-xs font-bold text-slate-200">
                  Masuk dengan username &amp; password untuk terhubung ke kelasmu.
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onOpenLogin}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#fbbf24] border-b-4 border-[#d97706] px-4 py-2 text-xs font-extrabold text-[#14183a] active:translate-y-[2px] cursor-pointer"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Masuk</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onJoinPublicRoom();
                      onClose();
                    }}
                    className="rounded-xl bg-[#2e7df6] border-b-4 border-[#1d4ed8] px-4 py-2 text-xs font-extrabold text-white active:translate-y-[2px] cursor-pointer"
                  >
                    Ruang Umum
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-emerald-200">
                <span>{authUser.displayName || authUser.email}</span>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1 text-rose-300 hover:text-rose-200 font-bold cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" /> Keluar
                </button>
              </div>
            )}

            {!studentSession && progress.classroomCode === 'UMUM' && (
              <div className="flex items-center justify-between pt-1 text-xs border-t border-[#3d4687]/60">
                <span className="text-emerald-300 font-bold inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  Sedang di Ruang Umum
                </span>
                <button
                  onClick={onLeaveRoom}
                  className="inline-flex items-center gap-1 text-rose-300 hover:text-rose-200 font-bold cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" /> Keluar Ruang
                </button>
              </div>
            )}
          </div>

          {/* Live Online Classmates in 3D */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-extrabold text-white">
                <Users className="w-4 h-4 text-[#38bdf8]" />
                <span>Teman Sekelas di Dunia 3D ({remotePeers.length})</span>
              </div>
            </div>

            {remotePeers.length === 0 ? (
              <div className="rounded-2xl border border-[#3d4687] bg-[#2a3166]/60 p-4 text-xs text-slate-300">
                Belum ada teman online di ruang ini.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {remotePeers.map((p) => (
                  <div
                    key={p.studentId}
                    className="rounded-2xl border border-[#3d4687] bg-[#2a3166] p-3 flex items-center gap-3"
                  >
                    <AvatarPortraitIcon avatar={p.avatar} size={34} />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-extrabold text-white truncate">
                        {p.name}
                      </div>
                      <div className="text-[11px] font-bold text-sky-300 truncate">
                        Lv.{p.level} · Dunia {p.worldId}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Real-Time Classroom Leaderboard (when in Teacher Classroom) */}
          {liveClassroom && progress.classroomCode !== 'UMUM' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-extrabold text-[#fbbf24]">
                  <Trophy className="w-4 h-4" />
                  <span>
                    Papan Peringkat · {liveClassroom.title} ({liveClassroom.teacherName})
                  </span>
                </div>
                <button
                  onClick={handleRefresh}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#2a3166] border border-[#3d4687] px-2.5 py-1 text-[11px] font-bold text-slate-200 hover:border-[#fbbf24] cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" /> Segarkan
                </button>
              </div>

              <div className="rounded-2xl border border-[#3d4687] bg-[#14183a] divide-y divide-[#3d4687]/60">
                {roster.length === 0 ? (
                  <div className="p-4 text-xs text-slate-400">
                    Belum ada siswa tercatat di papan kelas ini.
                  </div>
                ) : (
                  roster.map((st, idx) => (
                    <div
                      key={st.studentId}
                      className={`p-3 flex items-center justify-between gap-3 ${
                        st.studentId === progress.studentId ? 'bg-[#14532d]/30' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-6 text-center text-xs font-extrabold text-[#fbbf24] font-mono-num">
                          #{idx + 1}
                        </span>
                        <AvatarPortraitIcon avatar={st.avatar} size={30} />
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-white truncate">
                            {st.name} {st.online ? '🟢' : ''}
                          </div>
                          <div className="text-[10px] text-slate-300 font-bold">
                            Lv.{st.level} · {st.buildingsDone} gedung · {st.booksCount} kitab
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-xs font-extrabold text-[#22c55e] font-mono-num">
                          Rata: {st.avgScore}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono-num">
                          Arena: {st.bestArena}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
