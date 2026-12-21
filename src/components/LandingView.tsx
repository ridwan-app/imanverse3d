import React, { useState } from 'react';
import {
  BookMarked,
  ChevronDown,
  Compass,
  Gamepad2,
  LogIn,
  LogOut,
  Play,
  School,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import type { User } from '../lib/firebase';
import {
  GradePhaseId,
  PaiPackage,
  PlayerProgress,
  WorldId,
} from '../types/pai';
import { PAI_PACKAGES } from '../data/paiCurriculum';
import { WORLDS } from '../data/wardrobeAndWorldData';
import { HIKMAH_CARDS } from '../data/enrichmentData';
import type {
  AdminSessionInfo,
  StudentSessionInfo,
  TeacherSessionInfo,
} from '../utils/multiplayerClient';
import { AvatarPortraitIcon } from './AvatarPortraitIcon';

interface LandingViewProps {
  activePackage: PaiPackage;
  activeFase: GradePhaseId;
  activeWorld: WorldId;
  progress: PlayerProgress;
  authUser: User | null;
  studentSession: StudentSessionInfo | null;
  teacherSession: TeacherSessionInfo | null;
  adminSession: AdminSessionInfo | null;
  classroomTitle?: string | null;
  onOpenLogin: () => void;
  onOpenAdminPanel: () => void;
  onOpenTeacherStudio: () => void;
  onSignOutAccount: () => void;
  onSelectFase: (fase: GradePhaseId) => void;
  onSelectAndPlayWorld: (worldId: WorldId) => void;
  onOpenArena: () => void;
  onOpenWardrobe: () => void;
  onOpenClassroom: () => void;
  onOpenAlbum: () => void;
}

const PHASE_ORDER: GradePhaseId[] = [
  'paud',
  'sd-a',
  'sd-b',
  'sd-c',
  'smp',
  'sma',
  'umum',
];

export const LandingView: React.FC<LandingViewProps> = ({
  activePackage,
  activeFase,
  activeWorld,
  progress,
  authUser,
  studentSession,
  teacherSession,
  adminSession,
  classroomTitle,
  onOpenLogin,
  onOpenAdminPanel,
  onOpenTeacherStudio,
  onSignOutAccount,
  onSelectFase,
  onSelectAndPlayWorld,
  onOpenArena,
  onOpenWardrobe,
  onOpenClassroom,
  onOpenAlbum,
}) => {
  const [showJenjangModal, setShowJenjangModal] = useState(false);
  const [showWorldPickerModal, setShowWorldPickerModal] = useState(false);

  const totalBuildings = activePackage.mapel.length;
  const totalSoal = activePackage.mapel.reduce((sum, m) => sum + m.soal.length, 0);
  const unlockedCards = HIKMAH_CARDS.filter((c) => c.isUnlocked(progress)).length;

  const isStudentLoggedIn = Boolean(studentSession || authUser);
  const isAnyLoggedIn = Boolean(adminSession || teacherSession || isStudentLoggedIn);
  const hasActiveClass = Boolean(studentSession || (progress.classroomCode && progress.classroomCode !== 'UMUM'));
  const activeClassLabel = classroomTitle
    ? classroomTitle
    : progress.classroomCode === 'UMUM'
    ? 'Ruang Umum'
    : hasActiveClass
    ? 'Kelas Saya'
    : null;

  return (
    <div
      className="fixed inset-0 z-20 overflow-y-auto overflow-x-hidden text-white"
      style={{
        background:
          'linear-gradient(180deg, rgba(14,18,48,0.16) 0%, rgba(14,18,48,0.56) 66vh, rgba(14,18,48,0.94) 100vh, rgba(14,18,48,0.97) 100%)',
        backgroundAttachment: 'local',
      }}
    >
      {/* Clean Top Bar: Brand + Single Corner Action */}
      <header className="relative z-40 max-w-6xl mx-auto px-4 py-3.5 flex items-center justify-between gap-3">
        <a
          href="#top"
          className="inline-flex items-center gap-2 text-base sm:text-xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 font-display drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)]"
        >
          <span className="text-xl sm:text-2xl">🕌</span>
          <span>ImanVerse 3D</span>
        </a>

        <div className="relative flex items-center gap-2 shrink-0 min-w-0">
          {adminSession ? (
            <div className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#38bdf8]/70 bg-[#14183a]/90 p-1 shadow-lg max-w-[240px] sm:max-w-none">
              <button
                type="button"
                onClick={onOpenAdminPanel}
                className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg hover:bg-[#1f2550] px-2.5 py-1 text-xs font-extrabold text-sky-200 transition-colors cursor-pointer min-w-0"
              >
                <ShieldCheck className="w-4 h-4 text-[#38bdf8] shrink-0" />
                <span className="truncate max-w-[110px] sm:max-w-[160px]">
                  Admin · {adminSession.displayName}
                </span>
              </button>
              <button
                type="button"
                onClick={onSignOutAccount}
                title="Keluar akun"
                aria-label="Keluar akun"
                className="min-h-[36px] min-w-[36px] rounded-lg bg-[#2a3166] hover:bg-rose-600/80 flex items-center justify-center text-slate-200 hover:text-white transition-colors cursor-pointer shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : teacherSession ? (
            <div className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#fbbf24]/70 bg-[#14183a]/90 p-1 shadow-lg max-w-[240px] sm:max-w-none">
              <button
                type="button"
                onClick={onOpenTeacherStudio}
                className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg hover:bg-[#1f2550] px-2.5 py-1 text-xs font-extrabold text-amber-200 transition-colors cursor-pointer min-w-0"
              >
                <UserCheck className="w-4 h-4 text-[#fbbf24] shrink-0" />
                <span className="truncate max-w-[110px] sm:max-w-[160px]">
                  {teacherSession.displayName}
                </span>
              </button>
              <button
                type="button"
                onClick={onSignOutAccount}
                title="Keluar akun"
                aria-label="Keluar akun"
                className="min-h-[36px] min-w-[36px] rounded-lg bg-[#2a3166] hover:bg-rose-600/80 flex items-center justify-center text-slate-200 hover:text-white transition-colors cursor-pointer shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : isStudentLoggedIn ? (
            <div className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#22c55e]/60 bg-[#14183a]/90 p-1 shadow-lg max-w-[220px] sm:max-w-none">
              <button
                type="button"
                onClick={onOpenWardrobe}
                title="Atur Karakter & Sahabat 3D"
                className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg hover:bg-[#1f2550] px-2 py-1 text-xs font-extrabold text-white transition-colors cursor-pointer min-w-0"
              >
                <AvatarPortraitIcon avatar={progress.avatar} size={22} />
                <span className="max-w-[78px] sm:max-w-[130px] truncate">
                  {progress.avatar.name}
                </span>
                <span className="text-[11px] text-[#fbbf24] font-mono-num shrink-0">
                  Lv.{progress.level}
                </span>
              </button>
              <button
                type="button"
                onClick={onSignOutAccount}
                title="Keluar akun"
                aria-label="Keluar akun"
                className="min-h-[36px] min-w-[36px] rounded-lg bg-[#2a3166] hover:bg-rose-600/80 flex items-center justify-center text-slate-200 hover:text-white transition-colors cursor-pointer shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenLogin}
              className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-[#fbbf24] border-b-4 border-[#d97706] px-4 py-2 text-xs sm:text-sm font-extrabold text-[#14183a] shadow-xl hover:brightness-105 active:translate-y-[1px] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn className="w-4 h-4 shrink-0" />
              <span>Masuk</span>
            </button>
          )}
        </div>
      </header>

      {/* Open Hero over Aerial 3D City */}
      <main id="top" className="max-w-6xl mx-auto px-4 sm:px-6 pb-14 space-y-12">
        <section className="min-h-[calc(100svh-80px)] flex flex-col justify-center py-4 sm:py-6 space-y-5 max-w-2xl">
          <h1
            className="font-display font-extrabold leading-[0.98] tracking-wide"
            style={{ fontSize: 'clamp(38px, 6.8vw, 76px)' }}
          >
            <span
              className="text-white"
              style={{
                textShadow:
                  '0 4px 0 #1a55b3, 0 8px 0 #0f2f6b, 0 14px 26px rgba(0,0,0,0.55)',
              }}
            >
              IMANVERSE{' '}
            </span>
            <span
              className="text-[#fbbf24]"
              style={{
                textShadow:
                  '0 4px 0 #b45309, 0 8px 0 #7c2d12, 0 14px 26px rgba(0,0,0,0.55)',
              }}
            >
              3D
            </span>
          </h1>

          {/* Clean Action & Selector Stack */}
          <div className="w-full max-w-lg space-y-3">
            {adminSession ? (
              <button
                type="button"
                onClick={onOpenAdminPanel}
                className="w-full min-h-[50px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#38bdf8] border-b-4 border-[#0284c7] px-4 py-3 text-sm font-extrabold text-[#0f172a] shadow-xl hover:brightness-105 active:translate-y-[2px] cursor-pointer"
              >
                <ShieldCheck className="w-5 h-5 shrink-0" />
                <span>Buka Panel Admin · Kelola Akun Guru</span>
              </button>
            ) : teacherSession ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => setShowJenjangModal(true)}
                  className="w-full min-h-[48px] inline-flex items-center justify-between gap-2 rounded-2xl border-2 border-white/35 bg-[#0f122d]/80 hover:border-[#fbbf24] px-3.5 py-2.5 text-xs sm:text-sm font-extrabold text-white shadow-xl transition-transform active:translate-y-[2px] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <span className="text-base sm:text-lg shrink-0">{activePackage.ikon}</span>
                    <span className="truncate">{activePackage.jenjang}</span>
                  </span>
                  <ChevronDown className="w-4 h-4 text-[#fbbf24] shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={onOpenTeacherStudio}
                  className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#fbbf24] border-b-4 border-[#d97706] px-4 py-2.5 text-xs sm:text-sm font-extrabold text-[#14183a] shadow-xl hover:brightness-105 active:translate-y-[2px] cursor-pointer"
                >
                  <School className="w-4 h-4 shrink-0" />
                  <span>Studio Guru</span>
                </button>
              </div>
            ) : isStudentLoggedIn ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => setShowJenjangModal(true)}
                  className="w-full min-h-[48px] inline-flex items-center justify-between gap-2 rounded-2xl border-2 border-white/35 bg-[#0f122d]/80 hover:border-[#fbbf24] px-3.5 py-2.5 text-xs sm:text-sm font-extrabold text-white shadow-xl transition-transform active:translate-y-[2px] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <span className="text-base sm:text-lg shrink-0">{activePackage.ikon}</span>
                    <span className="truncate">{activePackage.jenjang}</span>
                  </span>
                  <ChevronDown className="w-4 h-4 text-[#fbbf24] shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={onOpenClassroom}
                  className={`w-full min-h-[48px] inline-flex items-center justify-center sm:justify-start gap-2 rounded-2xl border-2 px-3.5 py-2.5 text-xs sm:text-sm font-extrabold shadow-xl transition-transform active:translate-y-[2px] cursor-pointer ${
                    activeClassLabel
                      ? 'border-[#22c55e] bg-[#14532d]/80 text-emerald-200'
                      : 'border-white/30 bg-[#0f122d]/80 hover:border-[#38bdf8] text-white'
                  }`}
                >
                  <School className="w-4 h-4 text-[#38bdf8] shrink-0" />
                  <span className="truncate">
                    {activeClassLabel || 'Ruang Kelas'}
                  </span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowJenjangModal(true)}
                className="w-full min-h-[48px] inline-flex items-center justify-between gap-2 rounded-2xl border-2 border-white/35 bg-[#0f122d]/80 hover:border-[#fbbf24] px-4 py-2.5 text-xs sm:text-sm font-extrabold text-white shadow-xl transition-transform active:translate-y-[2px] cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <span className="text-base sm:text-lg shrink-0">{activePackage.ikon}</span>
                  <span className="truncate">{activePackage.jenjang}</span>
                </span>
                <ChevronDown className="w-4 h-4 text-[#fbbf24] shrink-0" />
              </button>
            )}

            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => setShowWorldPickerModal(true)}
                className="w-full min-h-[50px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#22c55e] border-b-4 border-[#15803d] px-4 py-3 text-xs sm:text-sm font-extrabold text-[#14183a] shadow-xl hover:brightness-105 active:translate-y-[2px] whitespace-nowrap cursor-pointer"
              >
                <Play className="w-4 h-4 fill-[#14183a] shrink-0" />
                <span>Main Sekarang</span>
              </button>
              <button
                type="button"
                onClick={onOpenArena}
                className="w-full min-h-[50px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#2e7df6] border-b-4 border-[#1d4ed8] px-4 py-3 text-xs sm:text-sm font-extrabold text-white shadow-xl hover:brightness-105 active:translate-y-[2px] whitespace-nowrap cursor-pointer"
              >
                <Gamepad2 className="w-4 h-4 shrink-0" />
                <span>5 Arena Seru</span>
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2 sm:gap-3">
              {[
                [totalBuildings, 'Gedung'],
                [totalSoal, 'Soal'],
                ['5', 'Dunia 3D'],
                [
                  adminSession
                    ? 'Admin'
                    : teacherSession
                    ? 'Guru'
                    : isStudentLoggedIn
                    ? `Lv.${progress.level}`
                    : 'Tamu',
                  isAnyLoggedIn ? 'Akun' : 'Mode',
                ],
              ].map(([val, lbl]) => (
                <div
                  key={String(lbl)}
                  className="rounded-2xl border border-white/25 bg-[#0f122d]/70 px-2.5 py-2.5 sm:px-3.5 sm:py-3 shadow-lg text-center sm:text-left"
                >
                  <div className="text-base sm:text-xl font-extrabold text-[#fbbf24] font-display font-mono-num leading-none tabular-nums truncate">
                    {val}
                  </div>
                  <div className="text-[10px] sm:text-[11px] font-bold text-slate-200 mt-1 truncate">
                    {lbl}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Below-fold: 5 Worlds */}
        <section id="dunia" className="space-y-4 pt-2">
          <h2 className="text-xl sm:text-2xl font-extrabold text-white font-display flex items-center gap-2">
            <span>🌍</span> 5 Dunia Eksplorasi
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-3.5">
            {(Object.keys(WORLDS) as WorldId[]).map((wId) => {
              const w = WORLDS[wId];
              const isSelected = activeWorld === wId;
              return (
                <button
                  key={wId}
                  onClick={() => onSelectAndPlayWorld(wId)}
                  className={`h-full min-h-[126px] last:col-span-2 sm:last:col-span-1 text-left rounded-2xl border-2 border-b-4 p-3.5 sm:p-4 flex flex-col justify-between gap-2.5 shadow-lg transition-transform hover:-translate-y-0.5 active:translate-y-[2px] cursor-pointer ${
                    isSelected
                      ? 'border-[#22c55e] bg-[#14532d]/45'
                      : 'border-[#3d4687] bg-[#1f2550] hover:border-[#fbbf24]'
                  }`}
                >
                  <span className="text-2xl sm:text-3xl leading-none">{w.ikon}</span>
                  <div>
                    <h3 className="text-sm font-extrabold text-white font-display leading-snug">
                      {w.nama}
                    </h3>
                    <div
                      className="text-[11px] font-bold mt-0.5"
                      style={{ color: w.accentColor }}
                    >
                      {w.subjudul}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Below-fold: Feature Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-3.5">
          {[
            [
              '🏗️',
              'Kavling 3D',
              `${progress.kavlingPlot.length}/16 petak`,
              () => onSelectAndPlayWorld('madinah'),
            ],
            [
              '🐾',
              'Sahabat 3D',
              isStudentLoggedIn ? 'Avatar & Pet' : 'Masuk akun dulu',
              isStudentLoggedIn ? onOpenWardrobe : onOpenLogin,
            ],
            ['🎮', '5 Arena', 'Mini-game kuis', onOpenArena],
            ['📖', 'Album Hikmah', `${unlockedCards}/${HIKMAH_CARDS.length} kartu`, onOpenAlbum],
          ].map(([icon, title, sub, handler]) => (
            <button
              key={String(title)}
              onClick={handler as () => void}
              className="w-full h-full min-h-[72px] text-left rounded-2xl border-2 border-[#3d4687] bg-[#1f2550] hover:border-[#fbbf24] p-3.5 flex items-center gap-3 shadow-lg transition-colors cursor-pointer"
            >
              <span className="w-10 h-10 rounded-xl bg-[#14183a] flex items-center justify-center text-xl shrink-0">
                {String(icon)}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-xs sm:text-sm font-extrabold text-white flex items-center gap-1.5">
                  <span className="truncate">{String(title)}</span>
                  {title === 'Album Hikmah' && (
                    <BookMarked className="w-3.5 h-3.5 text-[#fbbf24] shrink-0" />
                  )}
                </div>
                <div className="text-[11px] font-semibold text-slate-300 truncate mt-0.5">
                  {String(sub)}
                </div>
              </div>
            </button>
          ))}
        </section>

        <footer className="border-t border-[#3d4687]/60 pt-5 flex items-center justify-between gap-3 text-xs font-bold text-slate-300">
          <span>ImanVerse 3D</span>
          <span className="text-slate-400">Edukasi PAI Interaktif</span>
        </footer>
      </main>

      {/* World Picker Modal when clicking "Main Sekarang" */}
      {showWorldPickerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b0e24]/85 p-4">
          <div className="w-full max-w-2xl rounded-3xl border-2 border-[#3d4687] bg-[#1f2550] text-white shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between border-b border-[#3d4687] bg-[#14183a] px-5 py-4">
              <div className="flex items-center gap-2.5 text-base sm:text-lg font-extrabold font-display">
                <Compass className="w-5 h-5 text-[#22c55e]" />
                <span>Pilih Dunia 3D</span>
              </div>
              <button
                onClick={() => setShowWorldPickerModal(false)}
                className="rounded-xl bg-[#2a3166] border border-[#3d4687] p-2 text-slate-200 hover:bg-[#3d4687] cursor-pointer"
                aria-label="Tutup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 sm:p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(Object.keys(WORLDS) as WorldId[]).map((wId) => {
                const w = WORLDS[wId];
                const isSelected = activeWorld === wId;
                return (
                  <button
                    key={wId}
                    onClick={() => {
                      setShowWorldPickerModal(false);
                      onSelectAndPlayWorld(wId);
                    }}
                    className={`text-left rounded-2xl border-2 border-b-4 p-4 flex items-center gap-3.5 transition-transform hover:-translate-y-0.5 active:translate-y-[2px] cursor-pointer ${
                      isSelected
                        ? 'border-[#22c55e] bg-[#14532d]/45'
                        : 'border-[#3d4687] bg-[#2a3166] hover:border-[#fbbf24]'
                    }`}
                  >
                    <span className="w-12 h-12 rounded-2xl bg-[#14183a] border border-[#3d4687] flex items-center justify-center text-2xl shrink-0">
                      {w.ikon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm sm:text-base font-extrabold text-white font-display truncate">
                        {w.nama}
                      </div>
                      <div
                        className="text-xs font-bold truncate mt-0.5"
                        style={{ color: w.accentColor }}
                      >
                        {w.subjudul}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Clean Jenjang Picker Modal */}
      {showJenjangModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b0e24]/85 p-4">
          <div className="w-full max-w-lg rounded-3xl border-2 border-[#3d4687] bg-[#1f2550] text-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#3d4687] bg-[#14183a] px-5 py-4">
              <div className="flex items-center gap-2 text-base font-extrabold font-display">
                <span>🎒</span>
                <span>Pilih Jenjang</span>
              </div>
              <button
                onClick={() => setShowJenjangModal(false)}
                className="rounded-xl bg-[#2a3166] border border-[#3d4687] p-1.5 text-slate-200 hover:bg-[#3d4687] cursor-pointer"
                aria-label="Tutup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[75vh] overflow-y-auto">
              {PHASE_ORDER.map((fId) => {
                const p = PAI_PACKAGES[fId];
                const isActive = activeFase === fId;
                return (
                  <button
                    key={fId}
                    onClick={() => {
                      onSelectFase(fId);
                      setShowJenjangModal(false);
                    }}
                    className={`text-left rounded-2xl border-2 border-b-4 p-3.5 flex items-center gap-3 transition-transform active:translate-y-[2px] cursor-pointer ${
                      isActive
                        ? 'border-[#22c55e] bg-[#14532d]/50'
                        : 'border-[#3d4687] bg-[#2a3166] hover:border-[#fbbf24]'
                    }`}
                  >
                    <span className="w-10 h-10 rounded-xl bg-[#14183a] flex items-center justify-center text-xl shrink-0">
                      {p.ikon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-extrabold text-white truncate">
                        {p.jenjang}
                      </div>
                      <div className="text-[11px] font-bold text-slate-300 font-mono-num">
                        {p.mapel.length} gedung ·{' '}
                        {p.mapel.reduce((s, m) => s + m.soal.length, 0)} soal
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
