import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Coins,
  ExternalLink,
  Flame,
  Heart,
  HelpCircle,
  Lightbulb,
  RotateCcw,
  Share2,
  Sparkles,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import {
  PaiPackage,
  PaiQuestion,
  PaiSubjectBuilding,
  PlayerProgress,
  QuizAttemptRecord,
} from '../types/pai';
import { audioEngine, speakIndonesian, stopSpeaking } from '../utils/audioEngine';

interface QuizAndMateriModalProps {
  subject: PaiSubjectBuilding;
  activePackage: PaiPackage;
  progress: PlayerProgress;
  onMarkMateriOpened: (subjectId: string) => void;
  onRecordTopicError: (tp: string) => void;
  onSpendHintCoin: (cost: number) => boolean;
  onCompleteQuiz: (record: QuizAttemptRecord, coinsEarned: number, xpEarned: number) => void;
  onClose: () => void;
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const QuizAndMateriModal: React.FC<QuizAndMateriModalProps> = ({
  subject,
  activePackage,
  progress,
  onMarkMateriOpened,
  onRecordTopicError,
  onSpendHintCoin,
  onCompleteQuiz,
  onClose,
}) => {
  const [modeTab, setModeTab] = useState<'materi' | 'kuis' | 'selesai'>('materi');

  const questions = useMemo<PaiQuestion[]>(() => {
    const count = Math.min(subject.jumlah || subject.soal.length, subject.soal.length);
    return subject.soal.slice(0, count);
  }, [subject]);

  const [qIdx, setQIdx] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState(subject.waktu || 180);
  const [weakTopics, setWeakTopics] = useState<string[]>([]);
  const [conceptCard, setConceptCard] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [eliminatedOpts, setEliminatedOpts] = useState<number[]>([]);
  const [earnedSummary, setEarnedSummary] = useState<{
    score: number;
    coins: number;
    xp: number;
  } | null>(null);

  const [textAnswer, setTextAnswer] = useState('');
  const [jodohRightPool, setJodohRightPool] = useState<string[]>([]);
  const [jodohSelectedLeft, setJodohSelectedLeft] = useState<number | null>(null);
  const [jodohMatches, setJodohMatches] = useState<Record<number, string>>({});
  const [urutItems, setUrutItems] = useState<string[]>([]);
  const [waCopied, setWaCopied] = useState(false);

  const curQ = questions[qIdx];

  useEffect(() => {
    if (modeTab === 'materi') {
      onMarkMateriOpened(subject.id);
    }
    return () => stopSpeaking();
  }, [modeTab, subject.id]);

  useEffect(() => {
    if (!curQ) return;
    setFeedback(null);
    setConceptCard(null);
    setEliminatedOpts([]);
    setTextAnswer('');
    setJodohSelectedLeft(null);
    setJodohMatches({});

    if (curQ.type === 'jodoh' && curQ.pasangan) {
      setJodohRightPool(shuffleArray(curQ.pasangan.map((p) => p.kanan)));
    }
    if (curQ.type === 'urut' && curQ.urutan) {
      const shuffled = shuffleArray(curQ.urutan);
      if (shuffled.join('|') === curQ.urutan.join('|') && shuffled.length > 1) {
        [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];
      }
      setUrutItems(shuffled);
    }
  }, [qIdx, curQ]);

  useEffect(() => {
    if (modeTab !== 'kuis' || feedback !== null) return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          finishQuiz(correctCount, bestStreak, weakTopics);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [modeTab, feedback, correctCount, bestStreak, weakTopics]);

  const startQuiz = () => {
    setQIdx(0);
    setHearts(3);
    setStreak(0);
    setBestStreak(0);
    setCorrectCount(0);
    setTimeLeft(subject.waktu || 180);
    setWeakTopics([]);
    setEarnedSummary(null);
    setModeTab('kuis');
  };

  const finishQuiz = (
    finalCorrect: number,
    finalStreak: number,
    finalWeak: string[]
  ) => {
    const total = Math.max(1, questions.length);
    const score = Math.round((finalCorrect / total) * 100);
    const coins = finalCorrect * 12 + finalStreak * 4 + (score >= 60 ? 20 : 5);
    const xp = finalCorrect * 18 + (score >= 60 ? 30 : 10);

    const record: QuizAttemptRecord = {
      id: `${subject.id}-${Date.now()}`,
      subjectId: subject.id,
      subjectName: subject.nama,
      score,
      correctCount: finalCorrect,
      totalQuestions: total,
      bestStreak: finalStreak,
      timestamp: Date.now(),
      weakTopics: Array.from(new Set(finalWeak)),
    };

    if (score >= 60) audioEngine.playVictory();
    setEarnedSummary({ score, coins, xp });
    setModeTab('selesai');
    onCompleteQuiz(record, coins, xp);
  };

  const evaluateAnswer = (isCorrect: boolean) => {
    if (!curQ || feedback) return;
    if (isCorrect) {
      audioEngine.playCorrect();
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setBestStreak(Math.max(bestStreak, nextStreak));
      setCorrectCount((c) => c + 1);
      setFeedback({ ok: true, text: curQ.bahas });
    } else {
      audioEngine.playWrong();
      setStreak(0);
      setHearts((h) => Math.max(0, h - 1));
      onRecordTopicError(curQ.tp);
      setWeakTopics((prev) => [...prev, curQ.tp]);
      setConceptCard(curQ.konsep);
      setFeedback({ ok: false, text: curQ.bahas });
    }
  };

  const handleNextQuestion = () => {
    const nextIdx = qIdx + 1;
    if (hearts <= 0 || nextIdx >= questions.length) {
      finishQuiz(correctCount, bestStreak, weakTopics);
    } else {
      setQIdx(nextIdx);
    }
  };

  const handleUseHint = () => {
    if (!curQ || (curQ.type !== 'pg' && curQ.type !== 'bs') || !curQ.opsi) return;
    if (eliminatedOpts.length > 0) return;
    if (!onSpendHintCoin(10)) {
      audioEngine.playWrong();
      return;
    }
    audioEngine.playCoin();
    const wrongIndices = curQ.opsi.map((_, i) => i).filter((i) => i !== curQ.jawab);
    const toHide = shuffleArray(wrongIndices).slice(0, Math.max(1, Math.floor(wrongIndices.length / 2)));
    setEliminatedOpts(toHide);
  };

  const handleShareWhatsApp = () => {
    if (!earnedSummary) return;
    const msg =
      `Assalamu'alaikum Ustadz/Ustadzah,\n` +
      `Laporan *ImanVerse 3D*\n` +
      `Nama: *${progress.avatar.name}*\n` +
      `Jenjang: ${activePackage.jenjang}\n` +
      `Gedung: *${subject.ikon} ${subject.nama}*\n` +
      `Nilai: *${earnedSummary.score}/100* (${correctCount}/${questions.length} benar)`;
    if (navigator.clipboard) navigator.clipboard.writeText(msg).catch(() => {});
    setWaCopied(true);
    setTimeout(() => setWaCopied(false), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b0e24]/85 p-3 sm:p-5">
      <div className="w-full max-w-3xl rounded-3xl border-2 border-[#3d4687] bg-[#1f2550] text-white shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-b border-[#3d4687] bg-[#14183a] px-5 py-4"
          style={{ borderTopWidth: 5, borderTopColor: subject.warna }}
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#2a3166] border border-[#3d4687] flex items-center justify-center text-2xl">
              {subject.ikon}
            </div>
            <div>
              <div className="text-xs font-extrabold text-[#fbbf24]">
                {activePackage.jenjang}
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold text-white font-display">
                {subject.nama}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {modeTab !== 'selesai' && (
              <div className="flex items-center gap-1 rounded-xl bg-[#2a3166] p-1">
                <button
                  onClick={() => setModeTab('materi')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors whitespace-nowrap cursor-pointer ${
                    modeTab === 'materi'
                      ? 'bg-[#22c55e] text-[#14183a]'
                      : 'text-slate-200 hover:text-white'
                  }`}
                >
                  📖 Materi
                </button>
                <button
                  onClick={startQuiz}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors whitespace-nowrap cursor-pointer ${
                    modeTab === 'kuis'
                      ? 'bg-[#fbbf24] text-[#14183a]'
                      : 'text-slate-200 hover:text-white'
                  }`}
                >
                  ⚡ Kuis ({questions.length})
                </button>
              </div>
            )}
            <button
              onClick={onClose}
              className="rounded-xl bg-[#2a3166] border border-[#3d4687] p-2 text-slate-200 hover:bg-[#3d4687] cursor-pointer"
              aria-label="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* BODY: MATERI */}
        {modeTab === 'materi' && (
          <div className="p-5 overflow-y-auto space-y-4">
            {subject.materi.map((m) => (
              <div
                key={m.id}
                className="rounded-2xl border-2 border-[#3d4687] bg-[#2a3166] p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-base font-extrabold text-white font-display">{m.judul}</h3>
                  {progress.ttsEnabled && (
                    <button
                      onClick={() =>
                        speakIndonesian(`${m.judul}. ${m.arti || ''} ${m.isi}`)
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#2e7df6] border-b-4 border-[#1d4ed8] px-3 py-1.5 text-xs font-extrabold text-white active:translate-y-[2px] cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" /> Dengarkan
                    </button>
                  )}
                </div>

                {m.arab && (
                  <div className="rounded-2xl border border-[#3d4687] bg-[#14183a] p-4 text-right space-y-2">
                    <div className="font-arabic text-2xl sm:text-3xl text-[#fbbf24]">
                      {m.arab}
                    </div>
                    {m.latin && (
                      <div className="text-xs italic text-slate-300 text-left">{m.latin}</div>
                    )}
                    {m.arti && (
                      <div className="text-xs font-bold text-[#22c55e] text-left">
                        “{m.arti}”
                      </div>
                    )}
                  </div>
                )}

                <p className="text-sm text-slate-100 leading-relaxed">{m.isi}</p>

                {m.url && (
                  <a
                    href={m.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#fbbf24] hover:underline"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Buka Tautan Guru
                  </a>
                )}
              </div>
            ))}

            <div className="flex justify-end pt-1">
              <button
                onClick={startQuiz}
                className="rounded-xl bg-[#fbbf24] border-b-4 border-[#d97706] px-5 py-2.5 text-xs sm:text-sm font-extrabold text-[#14183a] hover:brightness-105 active:translate-y-[2px] whitespace-nowrap cursor-pointer"
              >
                Mulai Kuis →
              </button>
            </div>
          </div>
        )}

        {/* BODY: KUIS */}
        {modeTab === 'kuis' && curQ && (
          <div className="p-5 overflow-y-auto space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#3d4687] bg-[#14183a] px-4 py-2.5 text-xs font-extrabold">
              <div className="flex items-center gap-3">
                <span className="text-white font-mono-num">
                  Soal {qIdx + 1}/{questions.length}
                </span>
                <span className="text-[#22c55e]">{curQ.tp}</span>
              </div>

              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1 text-orange-400 font-mono-num">
                  <Flame className="w-4 h-4" /> {streak}x
                </span>
                <span className="inline-flex items-center gap-1">
                  {[0, 1, 2].map((h) => (
                    <Heart
                      key={h}
                      className={`w-4 h-4 ${
                        h < hearts ? 'fill-[#ef4444] text-[#ef4444]' : 'text-slate-600'
                      }`}
                    />
                  ))}
                </span>
                <span className="font-mono-num text-[#fbbf24]">
                  ⏱ {Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, '0')}
                </span>
              </div>
            </div>

            <div className="rounded-2xl border-2 border-[#3d4687] bg-[#2a3166] p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <p className="text-base sm:text-lg font-extrabold text-white leading-snug">
                  {curQ.q}
                </p>
                <div className="flex items-center gap-2 shrink-0">
                  {progress.ttsEnabled && (
                    <button
                      onClick={() => speakIndonesian(curQ.q)}
                      className="rounded-xl bg-[#2e7df6] border-b-4 border-[#1d4ed8] p-2 text-white active:translate-y-[2px] cursor-pointer"
                      title="Bacakan soal"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  )}
                  {(curQ.type === 'pg' || curQ.type === 'bs') && !feedback && (
                    <button
                      onClick={handleUseHint}
                      disabled={eliminatedOpts.length > 0 || progress.coins < 10}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#14183a] border border-[#fbbf24]/60 px-2.5 py-2 text-xs font-extrabold text-[#fbbf24] disabled:opacity-40 cursor-pointer"
                    >
                      <HelpCircle className="w-3.5 h-3.5" /> 50/50
                    </button>
                  )}
                </div>
              </div>

              {curQ.arab && (
                <div className="rounded-2xl border border-[#3d4687] bg-[#14183a] px-4 py-3 text-right">
                  <div className="font-arabic text-2xl sm:text-3xl text-[#fbbf24]">
                    {curQ.arab}
                  </div>
                </div>
              )}

              {(curQ.type === 'pg' || curQ.type === 'bs') && curQ.opsi && (
                <div className="grid grid-cols-1 gap-2.5">
                  {curQ.opsi.map((opt, idx) => {
                    const hidden = eliminatedOpts.includes(idx);
                    const isAnswer = idx === curQ.jawab;
                    let btnStyle =
                      'border-[#3d4687] bg-[#1f2550] hover:border-[#fbbf24] text-white';
                    if (feedback) {
                      btnStyle = isAnswer
                        ? 'border-[#22c55e] bg-[#14532d]/60 text-emerald-200'
                        : 'border-[#3d4687] bg-[#14183a]/60 text-slate-400';
                    }
                    return (
                      <button
                        key={idx}
                        disabled={hidden || feedback !== null}
                        onClick={() => evaluateAnswer(idx === curQ.jawab)}
                        className={`w-full text-left rounded-2xl border-2 border-b-4 px-4 py-3 text-sm font-extrabold transition-colors flex items-center justify-between gap-3 active:translate-y-[2px] cursor-pointer ${btnStyle} ${
                          hidden ? 'opacity-20 pointer-events-none' : ''
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="w-7 h-7 rounded-lg bg-[#14183a] flex items-center justify-center text-xs font-extrabold text-[#fbbf24] shrink-0">
                            {String.fromCharCode(65 + idx)}
                          </span>
                          <span>{opt}</span>
                        </div>
                        {feedback && isAnswer && (
                          <CheckCircle2 className="w-5 h-5 text-[#22c55e] shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {curQ.type === 'isian' && (
                <div className="space-y-3">
                  <input
                    type="text"
                    disabled={feedback !== null}
                    value={textAnswer}
                    onChange={(e) => setTextAnswer(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && textAnswer.trim() && !feedback) {
                        const clean = textAnswer.trim().toLowerCase();
                        evaluateAnswer(
                          (curQ.jawabanTeks || []).some((a) => a.toLowerCase() === clean)
                        );
                      }
                    }}
                    placeholder="Ketik jawaban singkat..."
                    className="w-full rounded-2xl border-2 border-[#3d4687] bg-[#14183a] px-4 py-3 text-sm font-bold text-white focus:border-[#fbbf24] focus:outline-none"
                  />
                  {!feedback && (
                    <button
                      disabled={!textAnswer.trim()}
                      onClick={() => {
                        const clean = textAnswer.trim().toLowerCase();
                        evaluateAnswer(
                          (curQ.jawabanTeks || []).some((a) => a.toLowerCase() === clean)
                        );
                      }}
                      className="rounded-xl bg-[#fbbf24] border-b-4 border-[#d97706] px-5 py-2.5 text-xs font-extrabold text-[#14183a] disabled:opacity-40 cursor-pointer"
                    >
                      Periksa Jawaban
                    </button>
                  )}
                </div>
              )}

              {curQ.type === 'jodoh' && curQ.pasangan && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-2">
                      {curQ.pasangan.map((p, idx) => {
                        const matched = jodohMatches[idx];
                        const selected = jodohSelectedLeft === idx;
                        return (
                          <button
                            key={idx}
                            disabled={feedback !== null}
                            onClick={() => setJodohSelectedLeft(idx)}
                            className={`w-full text-left rounded-2xl border-2 px-3.5 py-2.5 text-xs font-extrabold transition-colors cursor-pointer ${
                              selected
                                ? 'border-[#fbbf24] bg-[#fbbf24]/20 text-[#fbbf24]'
                                : matched
                                ? 'border-[#22c55e] bg-[#14532d]/40 text-emerald-200'
                                : 'border-[#3d4687] bg-[#14183a] text-white'
                            }`}
                          >
                            <div>{p.kiri}</div>
                            {matched && (
                              <div className="text-[11px] text-[#22c55e] mt-1">→ {matched}</div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                    <div className="space-y-2">
                      {jodohRightPool.map((rightText, rIdx) => {
                        const used = Object.values(jodohMatches).includes(rightText);
                        return (
                          <button
                            key={rIdx}
                            disabled={feedback !== null || jodohSelectedLeft === null}
                            onClick={() => {
                              if (jodohSelectedLeft === null) return;
                              setJodohMatches((prev) => ({
                                ...prev,
                                [jodohSelectedLeft]: rightText,
                              }));
                              setJodohSelectedLeft(null);
                            }}
                            className={`w-full text-left rounded-2xl border-2 px-3.5 py-2.5 text-xs font-bold transition-colors cursor-pointer ${
                              used
                                ? 'border-[#3d4687]/40 bg-[#14183a]/50 text-slate-400'
                                : 'border-[#3d4687] bg-[#1f2550] hover:border-sky-400 text-white'
                            }`}
                          >
                            {rightText}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  {!feedback && (
                    <button
                      disabled={Object.keys(jodohMatches).length < curQ.pasangan.length}
                      onClick={() =>
                        evaluateAnswer(
                          curQ.pasangan!.every((p, idx) => jodohMatches[idx] === p.kanan)
                        )
                      }
                      className="rounded-xl bg-[#fbbf24] border-b-4 border-[#d97706] px-5 py-2.5 text-xs font-extrabold text-[#14183a] disabled:opacity-40 cursor-pointer"
                    >
                      Periksa Pasangan
                    </button>
                  )}
                </div>
              )}

              {curQ.type === 'urut' && curQ.urutan && (
                <div className="space-y-2.5">
                  {urutItems.map((itemText, idx) => (
                    <div
                      key={itemText}
                      className="flex items-center justify-between gap-3 rounded-2xl border-2 border-[#3d4687] bg-[#14183a] px-3.5 py-2.5"
                    >
                      <div className="flex items-center gap-3 text-sm font-extrabold">
                        <span className="w-6 h-6 rounded-lg bg-[#2a3166] text-[#fbbf24] text-xs font-mono-num flex items-center justify-center">
                          {idx + 1}
                        </span>
                        <span>{itemText}</span>
                      </div>
                      {!feedback && (
                        <div className="flex items-center gap-1">
                          <button
                            disabled={idx === 0}
                            onClick={() => {
                              const copy = [...urutItems];
                              [copy[idx - 1], copy[idx]] = [copy[idx], copy[idx - 1]];
                              setUrutItems(copy);
                            }}
                            className="rounded-lg bg-[#2a3166] p-1.5 text-white disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            disabled={idx === urutItems.length - 1}
                            onClick={() => {
                              const copy = [...urutItems];
                              [copy[idx + 1], copy[idx]] = [copy[idx], copy[idx + 1]];
                              setUrutItems(copy);
                            }}
                            className="rounded-lg bg-[#2a3166] p-1.5 text-white disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                  {!feedback && (
                    <button
                      onClick={() =>
                        evaluateAnswer(
                          curQ.urutan!.every((val, idx) => urutItems[idx] === val)
                        )
                      }
                      className="rounded-xl bg-[#fbbf24] border-b-4 border-[#d97706] px-5 py-2.5 text-xs font-extrabold text-[#14183a] cursor-pointer"
                    >
                      Periksa Urutan
                    </button>
                  )}
                </div>
              )}

              {conceptCard && (
                <div className="rounded-2xl border-2 border-[#fbbf24] bg-[#78350f]/45 p-3.5 flex items-start gap-3">
                  <Lightbulb className="w-5 h-5 text-[#fbbf24] shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div className="text-xs font-extrabold text-[#fbbf24]">
                      Kartu Konsep · {curQ.tp}
                    </div>
                    <p className="text-xs text-amber-100">{conceptCard}</p>
                    <button
                      onClick={() => setModeTab('materi')}
                      className="text-xs font-extrabold text-[#22c55e] hover:underline cursor-pointer"
                    >
                      Buka Materi →
                    </button>
                  </div>
                </div>
              )}

              {feedback && (
                <div
                  className={`rounded-2xl border-2 p-4 space-y-3 ${
                    feedback.ok
                      ? 'border-[#22c55e] bg-[#14532d]/50'
                      : 'border-[#ef4444] bg-[#7f1d1d]/50'
                  }`}
                >
                  <div className="flex items-center gap-2 font-extrabold text-sm">
                    {feedback.ok ? (
                      <>
                        <CheckCircle2 className="w-5 h-5 text-[#22c55e]" />
                        <span className="text-emerald-200">Benar!</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-5 h-5 text-[#ef4444]" />
                        <span className="text-rose-200">Belum Tepat</span>
                      </>
                    )}
                  </div>
                  <p className="text-xs text-white leading-relaxed">{feedback.text}</p>
                  <div className="flex justify-end">
                    <button
                      onClick={handleNextQuestion}
                      className="rounded-xl bg-white border-b-4 border-slate-300 px-5 py-2 text-xs font-extrabold text-[#14183a] active:translate-y-[2px] cursor-pointer"
                    >
                      {hearts <= 0 || qIdx + 1 >= questions.length
                        ? 'Hasil Akhir →'
                        : 'Lanjut →'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* BODY: SELESAI */}
        {modeTab === 'selesai' && earnedSummary && (
          <div className="p-6 overflow-y-auto text-center space-y-5">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#fbbf24] text-[#14183a] mx-auto shadow-lg">
              <Sparkles className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-2xl font-extrabold text-white font-display">
                {earnedSummary.score >= 80
                  ? 'Mumtaz! Luar Biasa!'
                  : earnedSummary.score >= 60
                  ? 'Alhamdulillah, Tuntas!'
                  : 'Terus Berlatih!'}
              </h3>
              <p className="text-sm font-bold text-slate-300 mt-1">
                {subject.ikon} {subject.nama} · {activePackage.jenjang}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 max-w-lg mx-auto">
              <div className="rounded-2xl border-2 border-[#3d4687] bg-[#14183a] p-3">
                <div className="text-xs font-bold text-slate-400">Nilai</div>
                <div className="text-2xl font-extrabold text-[#22c55e] font-mono-num mt-1">
                  {earnedSummary.score}
                </div>
              </div>
              <div className="rounded-2xl border-2 border-[#3d4687] bg-[#14183a] p-3">
                <div className="text-xs font-bold text-slate-400">Koin</div>
                <div className="text-2xl font-extrabold text-[#fbbf24] font-mono-num mt-1 inline-flex items-center gap-1">
                  <Coins className="w-4 h-4" />+{earnedSummary.coins}
                </div>
              </div>
              <div className="rounded-2xl border-2 border-[#3d4687] bg-[#14183a] p-3">
                <div className="text-xs font-bold text-slate-400">XP</div>
                <div className="text-2xl font-extrabold text-sky-400 font-mono-num mt-1">
                  +{earnedSummary.xp}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                onClick={handleShareWhatsApp}
                className="inline-flex items-center gap-2 rounded-xl bg-[#22c55e] border-b-4 border-[#15803d] px-4 py-2.5 text-xs font-extrabold text-[#14183a] active:translate-y-[2px] cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                {waCopied ? 'Tersalin!' : 'Laporan WA'}
              </button>
              <button
                onClick={startQuiz}
                className="inline-flex items-center gap-2 rounded-xl bg-[#2a3166] border-2 border-[#3d4687] border-b-4 px-4 py-2.5 text-xs font-extrabold text-white active:translate-y-[2px] cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" /> Ulangi
              </button>
              <button
                onClick={onClose}
                className="rounded-xl bg-[#fbbf24] border-b-4 border-[#d97706] px-5 py-2.5 text-xs font-extrabold text-[#14183a] active:translate-y-[2px] cursor-pointer"
              >
                Kembali ke 3D
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
