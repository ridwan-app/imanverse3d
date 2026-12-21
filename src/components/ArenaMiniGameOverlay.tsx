import React, { useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Coins,
  Delete,
  Scale,
  Search,
  ShoppingBag,
  Sparkles,
  Timer,
  Trophy,
  X,
} from 'lucide-react';
import {
  ArenaLiveHud,
  ArenaModeId,
  InteractableHint,
  PaiPackage,
} from '../types/pai';
import {
  DETEKTIF_CASES,
  DetektifCase,
  PASAR_SCENARIOS,
} from '../data/wardrobeAndWorldData';
import { audioEngine } from '../utils/audioEngine';

interface ArenaMiniGameOverlayProps {
  mode: ArenaModeId;
  activePackage: PaiPackage;
  liveHud: ArenaLiveHud | null;
  isTouchDevice: boolean;
  interactHint: InteractableHint | null;
  activeDetektifCase: DetektifCase;
  detektifFoundIds: string[];
  openClueId: string | null;
  playerPose?: { x: number; z: number; yaw: number };
  onSelectDetektifCase: (caseId: string) => void;
  onSolveClue: (clueId: string) => void;
  onCloseClue: () => void;
  onOpenClueById: (clueId: string) => void;
  onStepLane: (delta: number) => void;
  onSelectLane?: (lane: number) => void;
  onJump: () => void;
  onVirtualJoystick: (nx: number, ny: number) => void;
  onFinishArena: (mode: ArenaModeId, score: number, coins: number, xp: number) => void;
  onExit: () => void;
}

const ARENA_META: Record<ArenaModeId, { icon: string; name: string }> = {
  jembatan: { icon: '🌉', name: 'Titian Hikmah 3D' },
  menara: { icon: '🗼', name: 'Menara Jatuh Bangun' },
  lari: { icon: '🏃', name: 'Hijrah Dash 3D' },
  pasar: { icon: '🛒', name: 'Pasar Muamalah' },
  detektif: { icon: '🔍', name: 'Detektif Jejak Amanah' },
};

const PAD_BADGE_COLORS = [
  'bg-[#ef4444] text-white',
  'bg-[#2e7df6] text-white',
  'bg-[#eab308] text-[#14183a]',
  'bg-[#22c55e] text-[#14183a]',
];

export const ArenaMiniGameOverlay: React.FC<ArenaMiniGameOverlayProps> = ({
  mode,
  activePackage,
  liveHud,
  isTouchDevice,
  interactHint,
  activeDetektifCase,
  detektifFoundIds,
  openClueId,
  playerPose,
  onSelectDetektifCase,
  onSolveClue,
  onCloseClue,
  onOpenClueById,
  onStepLane,
  onSelectLane,
  onJump,
  onVirtualJoystick,
  onFinishArena,
  onExit,
}) => {
  /* ---------- PASAR MUAMALAH STATE (KEYPAD + TIMBANGAN) ---------- */
  const pasarPool = useMemo(() => {
    const fase = activePackage.fase;
    const preferred =
      fase === 'paud' || fase === 'sd-a'
        ? 'mudah'
        : fase === 'sd-b' || fase === 'sd-c'
        ? 'sedang'
        : 'lanjut';
    const primary = PASAR_SCENARIOS.filter((s) => s.levelGroup === preferred);
    const others = PASAR_SCENARIOS.filter((s) => s.levelGroup !== preferred);
    return [...primary, ...others].slice(0, 5);
  }, [activePackage.fase]);

  const [pasarIdx, setPasarIdx] = useState(0);
  const [pasarScore, setPasarScore] = useState(0);
  const [pasarDigits, setPasarDigits] = useState('');
  const [pasarFeedback, setPasarFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [pasarFinished, setPasarFinished] = useState(false);

  /* ---------- DETEKTIF JEJAK AMANAH STATE ---------- */
  const [cluePick, setCluePick] = useState<number | null>(null);
  const [clueFeedback, setClueFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [showNotebook, setShowNotebook] = useState(false);
  const [showDetektifIntro, setShowDetektifIntro] = useState(true);
  const [suspectPicked, setSuspectPicked] = useState<number | null>(null);
  const [detektifFinished, setDetektifFinished] = useState(false);

  const joyKnobRef = useRef<HTMLDivElement | null>(null);
  const joyOriginRef = useRef<{ x: number; y: number } | null>(null);

  const meta = ARENA_META[mode];
  const curPasar = pasarPool[pasarIdx];
  const activeClue = openClueId
    ? activeDetektifCase.clues.find((c) => c.id === openClueId) || null
    : null;

  /* ---------- PASAR HANDLERS ---------- */
  const handlePasarSubmit = (chosenScaleIdx?: number) => {
    if (!curPasar || pasarFeedback || pasarFinished) return;
    let ok = false;
    if (curPasar.inputType === 'timbangan') {
      ok = chosenScaleIdx === curPasar.jawab;
    } else {
      const val = parseInt(pasarDigits || '0', 10);
      ok = val === curPasar.kunciAngka;
    }

    if (ok) {
      audioEngine.playCorrect();
      const nextScore = pasarScore + 1;
      setPasarScore(nextScore);
      setPasarFeedback({ ok: true, msg: curPasar.bahas });
      window.setTimeout(() => {
        setPasarFeedback(null);
        setPasarDigits('');
        if (pasarIdx + 1 >= pasarPool.length) {
          audioEngine.playVictory();
          setPasarFinished(true);
          onFinishArena('pasar', nextScore, nextScore * 18 + 20, nextScore * 22 + 25);
        } else {
          setPasarIdx((i) => i + 1);
        }
      }, 1500);
    } else {
      audioEngine.playWrong();
      setPasarFeedback({
        ok: false,
        msg:
          curPasar.inputType === 'keypad'
            ? 'Hitungan belum tepat. Coba periksa kembali total, diskon, atau kembalian!'
            : 'Timbangan belum tepat. Ingat 1 kg = 1.000 gram!',
      });
      window.setTimeout(() => setPasarFeedback(null), 1300);
    }
  };

  /* ---------- DETEKTIF HANDLERS ---------- */
  const handleClueAnswer = (idx: number) => {
    if (!activeClue || clueFeedback) return;
    setCluePick(idx);
    if (idx === activeClue.jawab) {
      audioEngine.playCorrect();
      setClueFeedback({ ok: true, msg: `Petunjuk disimpan: ${activeClue.petunjuk}` });
      onSolveClue(activeClue.id);
      window.setTimeout(() => {
        setClueFeedback(null);
        setCluePick(null);
        onCloseClue();
      }, 1450);
    } else {
      audioEngine.playWrong();
      setClueFeedback({ ok: false, msg: 'Baca kembali kesaksiannya dengan teliti.' });
      window.setTimeout(() => {
        setClueFeedback(null);
        setCluePick(null);
      }, 1100);
    }
  };

  const handleSolveMystery = (suspectIdx: number) => {
    setSuspectPicked(suspectIdx);
    if (suspectIdx === activeDetektifCase.pelaku) {
      audioEngine.playVictory();
      const score = detektifFoundIds.length + 1;
      setDetektifFinished(true);
      onFinishArena('detektif', score, score * 18 + 25, score * 22 + 30);
    } else {
      audioEngine.playWrong();
    }
  };

  /* ---------- FINISHED SUMMARY MODAL ---------- */
  const is3DFinished =
    (mode === 'lari' || mode === 'menara' || mode === 'jembatan') &&
    liveHud?.phase === 'finished';

  if (is3DFinished || pasarFinished || detektifFinished) {
    const finalScore = is3DFinished
      ? liveHud!.score
      : pasarFinished
      ? pasarScore
      : detektifFoundIds.length + 1;
    const finalMax = is3DFinished
      ? liveHud!.totalRounds
      : pasarFinished
      ? pasarPool.length
      : activeDetektifCase.clues.length + 1;
    const coins = is3DFinished
      ? liveHud!.coinsEarned
      : finalScore * 18 + 20;
    const xp = is3DFinished ? liveHud!.xpEarned : finalScore * 22 + 25;

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b0e24]/85 p-4">
        <div className="w-full max-w-md rounded-3xl border-2 border-[#3d4687] bg-[#1f2550] p-6 text-center space-y-4 shadow-2xl text-white">
          <div className="w-16 h-16 rounded-2xl bg-[#fbbf24] text-[#14183a] flex items-center justify-center mx-auto shadow-lg">
            <Trophy className="w-8 h-8" />
          </div>
          <h3 className="text-2xl font-extrabold font-display flex items-center justify-center gap-2">
            <Sparkles className="w-5 h-5 text-[#fbbf24]" /> {meta.name} Selesai!
          </h3>
          {detektifFinished && (
            <p className="text-xs font-semibold text-emerald-200 bg-[#14532d]/45 border border-[#22c55e] rounded-2xl p-3">
              {activeDetektifCase.alasanAkhir}
            </p>
          )}
          <div className="grid grid-cols-3 gap-2.5 pt-1">
            <div className="rounded-2xl bg-[#14183a] border border-[#3d4687] p-3">
              <div className="text-[11px] font-bold text-slate-400">Skor</div>
              <div className="text-xl font-extrabold text-[#22c55e] font-mono-num">
                {finalScore}/{finalMax}
              </div>
            </div>
            <div className="rounded-2xl bg-[#14183a] border border-[#3d4687] p-3">
              <div className="text-[11px] font-bold text-slate-400">Koin</div>
              <div className="text-xl font-extrabold text-[#fbbf24] font-mono-num inline-flex items-center gap-1">
                <Coins className="w-4 h-4" />+{coins}
              </div>
            </div>
            <div className="rounded-2xl bg-[#14183a] border border-[#3d4687] p-3">
              <div className="text-[11px] font-bold text-slate-400">XP</div>
              <div className="text-xl font-extrabold text-sky-400 font-mono-num inline-flex items-center gap-1">
                <Award className="w-4 h-4" />+{xp}
              </div>
            </div>
          </div>
          <button
            onClick={onExit}
            className="w-full rounded-2xl bg-[#fbbf24] border-b-4 border-[#d97706] py-3.5 text-sm font-extrabold text-[#14183a] hover:brightness-105 active:translate-y-[2px] cursor-pointer"
          >
            Kembali ke Dunia 3D
          </button>
        </div>
      </div>
    );
  }

  /* =====================================================================
     1. ACTION-FIRST 3D ARENAS (LARI / MENARA / JEMBATAN) — NO A-D BUTTONS!
     ===================================================================== */
  if (mode === 'lari' || mode === 'menara' || mode === 'jembatan') {
    const q = liveHud?.question;
    const isBS = (q?.opsi?.length || 0) === 2;
    const timerPct =
      liveHud && liveHud.maxTime > 0
        ? Math.round((liveHud.timeLeft / liveHud.maxTime) * 100)
        : 0;

    const renderChoiceLegend = (interactiveLari: boolean) => {
      if (!q?.opsi?.length) return null;
      return (
        <div
          className={`grid gap-1.5 ${
            isBS ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'
          }`}
        >
          {q.opsi.map((opt, idx) => {
            const active = liveHud?.activeChoice === idx;
            const letter = isBS
              ? idx === 0
                ? 'B'
                : 'S'
              : String.fromCharCode(65 + idx);
            const badgeStyle = isBS
              ? idx === 0
                ? 'bg-[#22c55e] text-[#14183a]'
                : 'bg-[#ef4444] text-white'
              : PAD_BADGE_COLORS[idx] || 'bg-[#3d4687] text-white';

            if (interactiveLari) {
              const targetLane = isBS ? (idx === 0 ? 0 : 2) : idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onSelectLane?.(targetLane)}
                  className={`min-h-[42px] rounded-xl border-2 px-2.5 py-1.5 text-left text-[11px] sm:text-xs font-extrabold flex items-center gap-2 transition-transform active:scale-95 cursor-pointer ${
                    active
                      ? 'border-[#fbbf24] bg-[#2a3166] ring-2 ring-[#fbbf24] text-white shadow-lg'
                      : 'border-[#3d4687] bg-[#14183a]/95 text-slate-100 hover:border-[#fbbf24]'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-extrabold shrink-0 ${badgeStyle}`}
                  >
                    {letter}
                  </span>
                  <span className="truncate">{opt}</span>
                </button>
              );
            }

            return (
              <div
                key={idx}
                className={`rounded-xl border px-2.5 py-1.5 text-[11px] sm:text-xs font-bold flex items-center gap-2 transition-all ${
                  active
                    ? 'border-[#fbbf24] bg-[#2a3166] ring-2 ring-[#fbbf24] text-white'
                    : 'border-[#3d4687]/70 bg-[#1f2550]/75 text-slate-200'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-extrabold shrink-0 ${badgeStyle}`}
                >
                  {letter}
                </span>
                <span className="truncate">{opt}</span>
              </div>
            );
          })}
        </div>
      );
    };

    return (
      <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-2.5 sm:p-4">
        {/* Compact Top Action HUD */}
        <div className="pointer-events-auto max-w-4xl mx-auto w-full space-y-1.5 sm:space-y-2">
          <div className="flex items-center justify-between gap-2 rounded-2xl border-2 border-[#3d4687] bg-[#1f2550]/95 px-3 py-2 sm:px-3.5 sm:py-2.5 shadow-xl text-white">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-lg sm:text-xl shrink-0">{meta.icon}</span>
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-extrabold font-display leading-tight truncate hidden sm:block">
                  {meta.name}
                </div>
                <div className="text-[11px] font-bold text-[#fbbf24] font-mono-num whitespace-nowrap">
                  Ronde {Math.min((liveHud?.roundIdx ?? 0) + 1, liveHud?.totalRounds ?? 5)}/
                  {liveHud?.totalRounds ?? 5}
                  {mode === 'menara' && ` · Lantai ${(liveHud?.tier ?? 0) + 1}`}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap justify-end">
              {mode === 'lari' && (
                <>
                  <div className="rounded-xl bg-[#14183a] border border-[#3d4687] px-2 py-1 text-[10px] sm:text-[11px] font-extrabold text-amber-300 font-mono-num whitespace-nowrap">
                    🐪 {(liveHud?.chaserDist ?? 8.5).toFixed(1)}m
                  </div>
                  {(liveHud?.powerups.shield ?? 0) > 0 && (
                    <span className="rounded-xl bg-[#14532d] border border-[#22c55e] px-2 py-1 text-[10px] sm:text-[11px] font-extrabold text-emerald-200">
                      🛡️ {Math.ceil(liveHud!.powerups.shield)}s
                    </span>
                  )}
                  {(liveHud?.powerups.magnet ?? 0) > 0 && (
                    <span className="rounded-xl bg-sky-900 border border-sky-400 px-2 py-1 text-[10px] sm:text-[11px] font-extrabold text-sky-200">
                      🧲 {Math.ceil(liveHud!.powerups.magnet)}s
                    </span>
                  )}
                  {(liveHud?.powerups.boost ?? 0) > 0 && (
                    <span className="rounded-xl bg-amber-900 border border-[#fbbf24] px-2 py-1 text-[10px] sm:text-[11px] font-extrabold text-[#fbbf24]">
                      ⚡ {Math.ceil(liveHud!.powerups.boost)}s
                    </span>
                  )}
                </>
              )}

              {(mode === 'menara' || mode === 'jembatan') && (
                <div className="flex items-center gap-1 rounded-xl bg-[#14183a] border border-[#3d4687] px-2.5 py-1 text-xs font-extrabold text-[#fbbf24] font-mono-num">
                  <Timer className="w-3.5 h-3.5" />
                  <span>{Math.ceil(liveHud?.timeLeft ?? 0)}d</span>
                </div>
              )}

              <div className="rounded-xl bg-[#2a3166] border border-[#3d4687] px-2 py-1 text-[11px] sm:text-xs font-extrabold text-[#22c55e] font-mono-num">
                ⭐ {liveHud?.score ?? 0}
              </div>

              {mode === 'lari' && (
                <div className="rounded-xl bg-[#2a3166] border border-[#3d4687] px-2 py-1 text-[11px] sm:text-xs font-extrabold text-[#fbbf24] font-mono-num">
                  ✨ {liveHud?.bonusStars ?? 0}
                </div>
              )}

              <button
                onClick={onExit}
                className="inline-flex items-center gap-1 rounded-xl bg-[#ef4444] border-b-4 border-[#b91c1c] px-2.5 py-1 sm:px-3 sm:py-1.5 text-[11px] sm:text-xs font-extrabold text-white active:translate-y-[2px] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            </div>
          </div>

          {/* Question Strip: Slim on mobile for all 3D action arenas so tiles & gates stay visible! */}
          {q && liveHud?.phase !== 'countdown' && (
            <div
              className={`rounded-2xl border-2 border-[#3d4687] bg-[#14183a]/92 shadow-xl text-white ${
                mode === 'lari'
                  ? 'px-3.5 py-2'
                  : 'px-3.5 py-2 sm:px-4 sm:py-3 space-y-1.5 sm:space-y-2'
              }`}
            >
              {(mode === 'menara' || mode === 'jembatan') && liveHud && (
                <div className="h-1.5 w-full rounded-full bg-[#2a3166] overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      timerPct > 35 ? 'bg-[#22c55e]' : 'bg-[#ef4444]'
                    }`}
                    style={{ width: `${timerPct}%` }}
                  />
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <p className="text-xs sm:text-sm font-extrabold leading-snug">{q.q}</p>
                {q.arab && (
                  <span className="font-arabic text-base sm:text-xl text-[#fbbf24] shrink-0">
                    {q.arab}
                  </span>
                )}
              </div>

              {mode !== 'lari' && (
                <div className="hidden sm:block space-y-1.5">
                  {renderChoiceLegend(false)}
                  <div className="text-[11px] font-bold text-sky-300 text-center">
                    {mode === 'menara'
                      ? '🗼 Berdiri di ubin warna 3D!'
                      : '🌉 Tahan 1 detik di ubin A–D untuk buka jembatan!'}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Center Countdown / Action Feedback Banner & Hold Lock Bar */}
        <div className="flex flex-col items-center justify-center gap-3 my-auto">
          {liveHud?.banner && (
            <div
              className={`max-w-lg rounded-2xl border-2 px-5 py-3 font-display font-extrabold text-lg sm:text-2xl shadow-2xl text-center ${
                liveHud.banner.ok === true
                  ? 'border-[#22c55e] bg-[#14532d]/95 text-white'
                  : liveHud.banner.ok === false
                  ? 'border-[#ef4444] bg-[#7f1d1d]/95 text-white'
                  : 'border-[#fbbf24] bg-[#14183a]/95 text-[#fbbf24]'
              }`}
            >
              {liveHud.banner.text}
            </div>
          )}

          {mode === 'jembatan' &&
            liveHud?.phase === 'active' &&
            (liveHud?.holdProgress ?? 0) > 0.05 && (
              <div className="w-56 rounded-2xl border-2 border-[#fbbf24] bg-[#14183a]/95 px-4 py-2 text-center shadow-xl">
                <div className="text-[11px] font-extrabold text-[#fbbf24] mb-1">
                  🔒 Mengunci Pilihan...
                </div>
                <div className="h-2.5 rounded-full bg-[#2a3166] overflow-hidden">
                  <div
                    className="h-full bg-[#fbbf24]"
                    style={{ width: `${Math.round(liveHud.holdProgress * 100)}%` }}
                  />
                </div>
              </div>
            )}
        </div>

        {/* Bottom Physical Action Controls + Thumb-Zone Choice Dock */}
        {mode === 'lari' ? (
          <div className="pointer-events-auto max-w-4xl mx-auto w-full space-y-2 pb-1">
            {q && liveHud?.phase !== 'countdown' && (
              <div className="pointer-events-auto max-w-4xl mx-auto w-full rounded-2xl border border-[#3d4687] bg-[#14183a]/90 p-2 shadow-xl">
                {renderChoiceLegend(true)}
              </div>
            )}

            <div className="flex items-end justify-between gap-4 w-full">
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => onStepLane(-1)}
                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-[#2e7df6] border-b-4 border-[#1d4ed8] text-white flex items-center justify-center shadow-xl active:translate-y-[2px] cursor-pointer"
                  aria-label="Geser Kiri"
                >
                  <ChevronLeft className="w-7 h-7 sm:w-8 sm:h-8" />
                </button>
                <button
                  onClick={() => onStepLane(1)}
                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-[#2e7df6] border-b-4 border-[#1d4ed8] text-white flex items-center justify-center shadow-xl active:translate-y-[2px] cursor-pointer"
                  aria-label="Geser Kanan"
                >
                  <ChevronRight className="w-7 h-7 sm:w-8 sm:h-8" />
                </button>
              </div>

              <button
                onClick={onJump}
                className="h-14 sm:h-16 px-5 sm:px-6 rounded-2xl bg-[#22c55e] border-b-4 border-[#15803d] text-xs sm:text-sm font-extrabold text-[#14183a] shadow-xl active:translate-y-[2px] cursor-pointer"
              >
                🦘 LOMPAT
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2 w-full max-w-4xl mx-auto">
            {q && liveHud?.phase !== 'countdown' && (
              <div className="pointer-events-auto sm:hidden rounded-2xl border border-[#3d4687] bg-[#14183a]/92 p-2 shadow-xl space-y-1">
                {renderChoiceLegend(false)}
                <div className="text-[10px] font-bold text-sky-300 text-center">
                  {mode === 'menara'
                    ? '🗼 Berdiri di ubin warna!'
                    : '🌉 Tahan 1 detik di ubin jawaban!'}
                </div>
              </div>
            )}

            {isTouchDevice ? (
              <div className="flex items-end justify-between px-2 pb-2">
                <div
                  onPointerDown={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    joyOriginRef.current = {
                      x: rect.left + rect.width / 2,
                      y: rect.top + rect.height / 2,
                    };
                    e.currentTarget.setPointerCapture(e.pointerId);
                  }}
                  onPointerMove={(e) => {
                    if (!joyOriginRef.current) return;
                    const dx = e.clientX - joyOriginRef.current.x;
                    const dy = e.clientY - joyOriginRef.current.y;
                    const maxR = 40;
                    const dist = Math.hypot(dx, dy);
                    const clamped = Math.min(dist, maxR);
                    const ang = Math.atan2(dy, dx);
                    const nx = (Math.cos(ang) * clamped) / maxR;
                    const ny = (Math.sin(ang) * clamped) / maxR;
                    if (joyKnobRef.current) {
                      joyKnobRef.current.style.transform = `translate(${nx * 32}px, ${ny * 32}px)`;
                    }
                    onVirtualJoystick(nx, ny);
                  }}
                  onPointerUp={() => {
                    joyOriginRef.current = null;
                    if (joyKnobRef.current) {
                      joyKnobRef.current.style.transform = 'translate(0px, 0px)';
                    }
                    onVirtualJoystick(0, 0);
                  }}
                  onPointerCancel={() => {
                    joyOriginRef.current = null;
                    if (joyKnobRef.current) {
                      joyKnobRef.current.style.transform = 'translate(0px, 0px)';
                    }
                    onVirtualJoystick(0, 0);
                  }}
                  className="pointer-events-auto w-24 h-24 rounded-full border-2 border-white/60 bg-[#14183a]/70 flex items-center justify-center touch-none cursor-grab active:cursor-grabbing"
                >
                  <div
                    ref={joyKnobRef}
                    className="w-10 h-10 rounded-full bg-white border-2 border-[#fbbf24]"
                  />
                </div>

                <button
                  onClick={onJump}
                  className="pointer-events-auto w-18 h-18 rounded-full bg-[#22c55e] border-2 border-white border-b-4 border-[#15803d] text-xs font-extrabold text-[#14183a] shadow-lg active:scale-95 hover:brightness-105 cursor-pointer"
                >
                  LOMPAT
                </button>
              </div>
            ) : (
              <div className="mx-auto w-fit rounded-xl border border-[#3d4687] bg-[#14183a]/85 px-4 py-1.5 text-[11px] font-bold text-slate-200">
                WASD / Panah · Spasi Lompat
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  /* =====================================================================
     2. DETEKTIF JEJAK AMANAH (3D EXPLORATION MYSTERY + DEDUCTION TABLE)
     ===================================================================== */
  if (mode === 'detektif') {
    const foundClues = activeDetektifCase.clues.filter((c) =>
      detektifFoundIds.includes(c.id)
    );
    const remainingClues = activeDetektifCase.clues.filter(
      (c) => !detektifFoundIds.includes(c.id)
    );

    const px = playerPose?.x ?? 0;
    const pz = playerPose?.z ?? -6;
    const camYaw = playerPose?.yaw ?? 0;
    let nearestClue = remainingClues[0] || null;
    let nearestDist = Infinity;
    remainingClues.forEach((c) => {
      const d = Math.hypot(c.x - px, c.z - pz);
      if (d < nearestDist) {
        nearestDist = d;
        nearestClue = c;
      }
    });

    let compassArrow = '⬆️';
    if (nearestClue) {
      const dx = nearestClue.x - px;
      const dz = nearestClue.z - pz;
      // Camera forward in XZ is (-sin(camYaw), -cos(camYaw)); right is (cos(camYaw), -sin(camYaw))
      const fwd = -dx * Math.sin(camYaw) - dz * Math.cos(camYaw);
      const right = dx * Math.cos(camYaw) - dz * Math.sin(camYaw);
      const ang = Math.atan2(right, fwd);
      const arrows = ['⬆️', '↗️', '➡️', '↘️', '⬇️', '↙️', '⬅️', '↖️'];
      const oct = ((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8;
      compassArrow = arrows[oct];
    }

    const allFound = remainingClues.length === 0;

    return (
      <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-3 sm:p-4">
        {/* Top Detective HUD with Live Compass */}
        <div className="pointer-events-auto max-w-4xl mx-auto w-full space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#3d4687] bg-[#1f2550]/95 px-4 py-2.5 shadow-2xl text-white">
            <div className="flex items-center gap-2.5">
              <span className="text-xl">{activeDetektifCase.ikon}</span>
              <div>
                <div className="text-sm font-extrabold font-display">
                  {activeDetektifCase.judul}
                </div>
                <div className="text-[11px] font-bold text-emerald-300">
                  🔎 Petunjuk: {foundClues.length} / {activeDetektifCase.clues.length}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <select
                value={activeDetektifCase.id}
                onChange={(e) => {
                  setShowNotebook(false);
                  setSuspectPicked(null);
                  setShowDetektifIntro(true);
                  onSelectDetektifCase(e.target.value);
                }}
                className="rounded-xl border border-[#3d4687] bg-[#14183a] px-2.5 py-1.5 text-xs font-bold text-white"
              >
                {DETEKTIF_CASES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.ikon} {c.judul}
                  </option>
                ))}
              </select>

              <button
                onClick={() => setShowNotebook(true)}
                className={`inline-flex items-center gap-1.5 rounded-xl border-b-4 px-3 py-1.5 text-xs font-extrabold active:translate-y-[2px] cursor-pointer ${
                  allFound
                    ? 'bg-[#22c55e] border-[#15803d] text-[#14183a] ring-2 ring-[#86efac]'
                    : 'bg-[#fbbf24] border-[#d97706] text-[#14183a]'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                {allFound
                  ? 'Tebak Pelaku Sekarang! (4/4)'
                  : `Catatan (${foundClues.length}/4)`}
              </button>

              <button
                onClick={onExit}
                className="inline-flex items-center gap-1 rounded-xl bg-[#ef4444] border-b-4 border-[#b91c1c] px-3 py-1.5 text-xs font-extrabold text-white active:translate-y-[2px] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" /> Keluar
              </button>
            </div>
          </div>

          {/* Live Directional Compass Bar */}
          {!showDetektifIntro && (
            <div className="rounded-xl border border-[#3d4687] bg-[#14183a]/90 px-4 py-2 text-xs font-extrabold text-white flex items-center justify-between gap-2 shadow-lg">
              {nearestClue ? (
                <>
                  <span className="text-amber-200 flex items-center gap-2">
                    <span className="text-lg leading-none">{compassArrow}</span>
                    <span>Arah Pilar Terdekat: {nearestClue.lokasi}</span>
                  </span>
                  <span className="rounded-lg bg-[#2a3166] px-2.5 py-0.5 text-[#fbbf24] font-mono-num shrink-0">
                    {Math.round(nearestDist)} m
                  </span>
                </>
              ) : (
                <span className="text-[#22c55e] mx-auto">
                  ✅ Semua petunjuk terkumpul! Buka Catatan.
                </span>
              )}
            </div>
          )}
        </div>

        {/* Intro Briefing Card */}
        {showDetektifIntro && (
          <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#0b0e24]/85 p-4">
            <div className="w-full max-w-md rounded-3xl border-2 border-[#a855f7] bg-[#1f2550] p-6 text-white space-y-4 shadow-2xl">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-[#a855f7] flex items-center justify-center text-2xl shrink-0">
                  {activeDetektifCase.ikon}
                </div>
                <div>
                  <div className="text-[11px] font-extrabold text-[#fbbf24]">
                    MISI DETEKTIF 3D
                  </div>
                  <h3 className="text-lg font-extrabold font-display">
                    {activeDetektifCase.judul}
                  </h3>
                </div>
              </div>

              <p className="text-xs text-slate-200 leading-relaxed bg-[#14183a] border border-[#3d4687] rounded-2xl p-3.5">
                {activeDetektifCase.deskripsi}
              </p>

              <div className="space-y-2 text-xs font-bold text-sky-200">
                <div className="flex items-center gap-2">
                  <span>1️⃣</span>
                  <span>Ikuti kompas panah & jarak meter menuju 4 Pilar Cahaya Ungu di kota.</span>
                </div>
                <div className="flex items-center gap-2">
                  <span>2️⃣</span>
                  <span>Dekati pilar, tekan Periksa [E], dan jawab pertanyaan untuk mencatat bukti.</span>
                </div>
                <div className="flex items-center gap-2">
                  <span>3️⃣</span>
                  <span>Buka Catatan & cocokkan bukti dengan ciri 4 warga untuk menebak!</span>
                </div>
              </div>

              <button
                onClick={() => setShowDetektifIntro(false)}
                className="w-full rounded-2xl bg-[#fbbf24] border-b-4 border-[#d97706] py-3 text-sm font-extrabold text-[#14183a] hover:brightness-105 active:translate-y-[2px] cursor-pointer"
              >
                🔍 Mulai Menyelidiki!
              </button>
            </div>
          </div>
        )}

        {/* Bottom Interact Prompt for 3D Clue Beacons */}
        <div className="flex flex-col items-center gap-2 pb-2">
          {interactHint && interactHint.kind === 'clue' && !activeClue && !showNotebook && !showDetektifIntro && (
            <button
              onClick={() => onOpenClueById(interactHint.id)}
              className="pointer-events-auto rounded-2xl bg-[#a855f7] border-b-4 border-[#7e22ce] px-5 py-3 text-sm font-extrabold text-white shadow-2xl hover:brightness-110 active:translate-y-[2px] flex items-center gap-2 cursor-pointer"
            >
              <Search className="w-4 h-4" />
              <span>{interactHint.label}</span>
              <kbd className="rounded bg-black/25 px-1.5 py-0.5 text-xs">E</kbd>
            </button>
          )}

          {isTouchDevice && !activeClue && !showNotebook && (
            <div className="w-full flex items-end justify-between px-2">
              <div
                onPointerDown={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  joyOriginRef.current = {
                    x: rect.left + rect.width / 2,
                    y: rect.top + rect.height / 2,
                  };
                  e.currentTarget.setPointerCapture(e.pointerId);
                }}
                onPointerMove={(e) => {
                  if (!joyOriginRef.current) return;
                  const dx = e.clientX - joyOriginRef.current.x;
                  const dy = e.clientY - joyOriginRef.current.y;
                  const maxR = 40;
                  const dist = Math.hypot(dx, dy);
                  const clamped = Math.min(dist, maxR);
                  const ang = Math.atan2(dy, dx);
                  const nx = (Math.cos(ang) * clamped) / maxR;
                  const ny = (Math.sin(ang) * clamped) / maxR;
                  if (joyKnobRef.current) {
                    joyKnobRef.current.style.transform = `translate(${nx * 32}px, ${ny * 32}px)`;
                  }
                  onVirtualJoystick(nx, ny);
                }}
                onPointerUp={() => {
                  joyOriginRef.current = null;
                  if (joyKnobRef.current) {
                    joyKnobRef.current.style.transform = 'translate(0px, 0px)';
                  }
                  onVirtualJoystick(0, 0);
                }}
                onPointerCancel={() => {
                  joyOriginRef.current = null;
                  if (joyKnobRef.current) {
                    joyKnobRef.current.style.transform = 'translate(0px, 0px)';
                  }
                  onVirtualJoystick(0, 0);
                }}
                className="pointer-events-auto w-24 h-24 rounded-full border-2 border-white/60 bg-[#14183a]/70 flex items-center justify-center touch-none cursor-grab active:cursor-grabbing"
              >
                <div
                  ref={joyKnobRef}
                  className="w-10 h-10 rounded-full bg-white border-2 border-[#fbbf24]"
                />
              </div>

              <button
                onClick={onJump}
                className="pointer-events-auto w-18 h-18 rounded-full bg-[#22c55e] border-2 border-white border-b-4 border-[#15803d] text-xs font-extrabold text-[#14183a] shadow-lg active:scale-95 hover:brightness-105 cursor-pointer"
              >
                LOMPAT
              </button>
            </div>
          )}
        </div>

        {/* Clue Inspection Modal */}
        {activeClue && (
          <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#0b0e24]/85 p-4">
            <div className="w-full max-w-lg rounded-3xl border-2 border-[#a855f7] bg-[#1f2550] p-5 sm:p-6 text-white space-y-4 shadow-2xl">
              <div className="flex items-center justify-between">
                <span className="text-sm font-extrabold text-[#fbbf24]">
                  {activeClue.lokasi}
                </span>
                <button
                  onClick={onCloseClue}
                  className="rounded-xl bg-[#2a3166] p-1.5 text-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="rounded-2xl bg-[#14183a] border border-[#3d4687] p-4 text-sm text-amber-100 leading-relaxed">
                “{activeClue.teks}”
              </div>
              <p className="text-sm font-extrabold">{activeClue.tanya}</p>
              {clueFeedback ? (
                <div
                  className={`rounded-2xl border-2 px-4 py-3 text-xs font-bold ${
                    clueFeedback.ok
                      ? 'border-[#22c55e] bg-[#14532d]/60 text-emerald-200'
                      : 'border-[#ef4444] bg-[#7f1d1d]/60 text-rose-200'
                  }`}
                >
                  {clueFeedback.msg}
                </div>
              ) : (
                <div className="space-y-2">
                  {activeClue.opsi.map((opt, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleClueAnswer(idx)}
                      className={`w-full text-left rounded-2xl border-2 border-b-4 px-4 py-2.5 text-xs sm:text-sm font-bold cursor-pointer ${
                        cluePick === idx
                          ? 'border-[#fbbf24] bg-[#3d4687]'
                          : 'border-[#3d4687] bg-[#2a3166] hover:border-[#fbbf24]'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Detective Notebook & Suspect Deduction Table Modal */}
        {showNotebook && (
          <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#0b0e24]/85 p-4">
            <div className="w-full max-w-2xl rounded-3xl border-2 border-[#3d4687] bg-[#1f2550] text-white shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
              <div className="flex items-center justify-between border-b border-[#3d4687] bg-[#14183a] px-5 py-4">
                <div className="flex items-center gap-2 font-extrabold font-display text-base">
                  <span>📒</span>
                  <span>Catatan Detektif & Tabel Tersangka</span>
                </div>
                <button
                  onClick={() => setShowNotebook(false)}
                  className="rounded-xl bg-[#2a3166] border border-[#3d4687] p-1.5 text-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 overflow-y-auto space-y-4">
                <div className="rounded-2xl bg-[#14183a] border border-[#3d4687] p-3.5 space-y-2">
                  <div className="text-xs font-extrabold text-[#fbbf24]">
                    Petunjuk yang Berhasil Kamu Kumpulkan ({foundClues.length}/4):
                  </div>
                  {foundClues.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      Belum ada petunjuk. Kelilingi kota menuju pilar cahaya ungu 🔍!
                    </p>
                  ) : (
                    <ul className="space-y-1.5 text-xs text-emerald-200">
                      {foundClues.map((c) => (
                        <li key={c.id} className="flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#22c55e]" />
                          <span>{c.petunjuk}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Suspect Comparison Table */}
                <div className="space-y-2">
                  <div className="text-xs font-extrabold text-sky-300">
                    Pilih sosok yang dicari:
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {activeDetektifCase.tersangka.map((t, idx) => {
                      const pickedWrong =
                        suspectPicked === idx && idx !== activeDetektifCase.pelaku;
                      return (
                        <button
                          key={t.nama}
                          onClick={() => handleSolveMystery(idx)}
                          className={`text-left rounded-2xl border-2 border-b-4 p-3.5 space-y-2 transition-transform active:translate-y-[2px] cursor-pointer ${
                            pickedWrong
                              ? 'border-[#ef4444] bg-[#7f1d1d]/40'
                              : 'border-[#3d4687] bg-[#2a3166] hover:border-[#fbbf24]'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-extrabold text-sm flex items-center gap-2">
                              <span className="text-xl">{t.ikon}</span>
                              {t.nama}
                            </span>
                            <span className="text-[11px] font-extrabold text-[#fbbf24]">
                              Pilih →
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-1 text-[11px] text-slate-200">
                            {Object.entries(activeDetektifCase.attrLabels).map(([k, lbl]) => (
                              <div key={k} className="bg-[#14183a]/70 rounded-lg px-2 py-1">
                                <span className="text-slate-400 block text-[10px]">{lbl}</span>
                                <span className="font-bold">{t.attrs[k]}</span>
                              </div>
                            ))}
                          </div>
                          {pickedWrong && (
                            <div className="text-[11px] font-bold text-rose-300">
                              ❌ Ciri belum cocok semua dengan petunjuk!
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* =====================================================================
     3. PASAR MUAMALAH & ZAKAT (INTERACTIVE CASHIER KEYPAD + TIMBANGAN)
     ===================================================================== */
  const formattedDigits = pasarDigits
    ? Number(pasarDigits).toLocaleString('id-ID')
    : '0';

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-3 sm:p-5">
      <div className="pointer-events-auto flex items-center justify-between gap-3 rounded-2xl border-2 border-[#3d4687] bg-[#1f2550]/95 px-4 py-3 shadow-2xl max-w-2xl mx-auto w-full text-white">
        <div className="flex items-center gap-2.5">
          <span className="text-xl">{meta.icon}</span>
          <div>
            <div className="text-sm sm:text-base font-extrabold font-display">
              {meta.name}
            </div>
            <div className="text-[11px] font-bold text-[#fbbf24] font-mono-num">
              Pembeli {pasarIdx + 1} / {pasarPool.length} · ⭐ {pasarScore}
            </div>
          </div>
        </div>
        <button
          onClick={onExit}
          className="inline-flex items-center gap-1 rounded-xl bg-[#ef4444] border-b-4 border-[#b91c1c] px-3 py-1.5 text-xs font-extrabold text-white cursor-pointer"
        >
          <X className="w-4 h-4" /> Keluar
        </button>
      </div>

      {curPasar && (
        <div className="pointer-events-auto my-auto rounded-3xl border-2 border-[#3d4687] bg-[#1f2550] p-5 shadow-2xl max-w-2xl mx-auto w-full space-y-4 text-white">
          {/* Customer Dialogue & Receipt */}
          <div className="flex items-start gap-3 rounded-2xl bg-[#14183a] border border-[#3d4687] p-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#2a3166] flex items-center justify-center text-2xl shrink-0">
              {curPasar.pembeliIkon}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-extrabold text-[#fbbf24]">{curPasar.pembeli}</span>
                <span className="text-[11px] font-bold text-sky-300">{curPasar.diskonOrInfaq}</span>
              </div>
              <p className="text-xs text-slate-200 mt-0.5">“{curPasar.ucapan}”</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {curPasar.items.map((it, idx) => (
              <div
                key={idx}
                className="rounded-2xl bg-[#2a3166] border border-[#3d4687] px-3.5 py-2.5 flex items-center justify-between text-xs"
              >
                <span className="font-bold flex items-center gap-2">
                  <span className="text-lg">{it.ikon}</span>
                  <span>
                    {it.nama} × {it.qty}
                  </span>
                </span>
                <span className="font-extrabold text-[#fbbf24] font-mono-num">
                  Rp{it.harga.toLocaleString('id-ID')}
                </span>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between text-xs font-bold bg-[#14183a] rounded-xl px-3.5 py-2 border border-[#3d4687]">
            <span className="inline-flex items-center gap-1.5 text-slate-300">
              <ShoppingBag className="w-3.5 h-3.5 text-[#22c55e]" />
              Uang / Dasar Hitung:
            </span>
            <span className="text-[#22c55e] font-extrabold font-mono-num">
              {curPasar.unitPrefix}
              {curPasar.bayar.toLocaleString('id-ID')}
              {curPasar.unitSuffix}
            </span>
          </div>

          <p className="text-sm font-extrabold leading-snug">{curPasar.pertanyaan}</p>

          {pasarFeedback ? (
            <div
              className={`rounded-2xl border-2 px-4 py-3 text-xs font-bold ${
                pasarFeedback.ok
                  ? 'border-[#22c55e] bg-[#14532d]/60 text-emerald-200'
                  : 'border-[#ef4444] bg-[#7f1d1d]/60 text-rose-200'
              }`}
            >
              {pasarFeedback.ok ? '✅ ' : '❌ '} {pasarFeedback.msg}
            </div>
          ) : curPasar.inputType === 'timbangan' ? (
            <div className="grid grid-cols-3 gap-2.5">
              {curPasar.opsi?.map((opt, idx) => (
                <button
                  key={idx}
                  onClick={() => handlePasarSubmit(idx)}
                  className="rounded-2xl bg-[#2a3166] border-2 border-[#3d4687] border-b-4 hover:border-[#fbbf24] p-3 text-xs sm:text-sm font-extrabold flex flex-col items-center gap-1.5 active:translate-y-[2px] cursor-pointer"
                >
                  <Scale className="w-5 h-5 text-[#fbbf24]" />
                  <span>{opt}</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {/* Cashier LCD Display */}
              <div className="rounded-2xl border-2 border-[#fbbf24] bg-[#0b0e24] px-4 py-2.5 flex items-center justify-between font-mono-num">
                <span className="text-xs font-bold text-slate-400">KASIR:</span>
                <span className="text-2xl font-extrabold text-[#22c55e]">
                  {curPasar.unitPrefix}
                  {formattedDigits}
                  {curPasar.unitSuffix}
                </span>
              </div>

              {/* Tactile Calculator Keypad */}
              <div className="grid grid-cols-4 gap-2">
                {['1', '2', '3', '⌫', '4', '5', '6', '000', '7', '8', '9', '0'].map((key) => (
                  <button
                    key={key}
                    onClick={() => {
                      if (key === '⌫') {
                        setPasarDigits((d) => d.slice(0, -1));
                      } else if (pasarDigits.length < 10) {
                        setPasarDigits((d) => (d === '0' ? key : d + key));
                      }
                    }}
                    className="rounded-xl bg-[#2a3166] border-2 border-[#3d4687] border-b-4 hover:border-[#fbbf24] py-2.5 text-sm font-extrabold font-mono-num flex items-center justify-center active:translate-y-[2px] cursor-pointer"
                  >
                    {key === '⌫' ? <Delete className="w-4 h-4 text-rose-300" /> : key}
                  </button>
                ))}
              </div>

              <button
                onClick={() => handlePasarSubmit()}
                disabled={!pasarDigits}
                className="w-full rounded-2xl bg-[#22c55e] border-b-4 border-[#15803d] py-3 text-sm font-extrabold text-[#14183a] disabled:opacity-45 active:translate-y-[2px] cursor-pointer"
              >
                ✓ Serahkan ke {curPasar.pembeli}
              </button>
            </div>
          )}
        </div>
      )}

      <div />
    </div>
  );
};
