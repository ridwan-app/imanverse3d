import React, { useState } from 'react';
import { BookMarked, Lock, Volume2, X } from 'lucide-react';
import { PlayerProgress } from '../types/pai';
import { HIKMAH_CARDS, HikmahCardDef } from '../data/enrichmentData';
import { speakIndonesian } from '../utils/audioEngine';

interface HikmahAlbumModalProps {
  progress: PlayerProgress;
  onClose: () => void;
}

export const HikmahAlbumModal: React.FC<HikmahAlbumModalProps> = ({
  progress,
  onClose,
}) => {
  const [cat, setCat] = useState<'all' | HikmahCardDef['category']>('all');

  const unlockedCount = HIKMAH_CARDS.filter((c) => c.isUnlocked(progress)).length;
  const pct = Math.round((unlockedCount / HIKMAH_CARDS.length) * 100);
  const filtered = HIKMAH_CARDS.filter((c) => cat === 'all' || c.category === cat);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b0e24]/85 p-3 sm:p-4">
      <div className="w-full max-w-4xl rounded-3xl border-2 border-[#3d4687] bg-[#1f2550] text-white shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between gap-3 border-b border-[#3d4687] bg-[#14183a] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <BookMarked className="w-6 h-6 text-[#fbbf24]" />
            <div>
              <h2 className="text-base sm:text-lg font-extrabold font-display">
                Ensiklopedia & Album Kartu Hikmah
              </h2>
              <div className="text-xs font-bold text-[#22c55e] font-mono-num">
                {unlockedCount} / {HIKMAH_CARDS.length} Kartu
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl bg-[#2a3166] border border-[#3d4687] p-2 text-slate-200 hover:bg-[#3d4687] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 pt-3 pb-2 bg-[#14183a]/60 border-b border-[#3d4687] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {(
              [
                ['all', '📚 Semua'],
                ['akhlak', '💎 Akhlak'],
                ['sirah', '🐪 Sirah'],
                ['kauniyah', '🪐 Kauniyah'],
                ['nusantara', '⛵ Nusantara'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                onClick={() => setCat(k)}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap cursor-pointer ${
                  cat === k
                    ? 'bg-[#fbbf24] text-[#14183a] border-b-4 border-[#d97706]'
                    : 'bg-[#2a3166] text-slate-200 hover:bg-[#3d4687]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div className="w-full sm:w-44 h-2.5 rounded-full bg-[#14183a] overflow-hidden shrink-0">
            <div
              className="h-full bg-[#22c55e] transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filtered.map((card) => {
            const unlocked = card.isUnlocked(progress);
            return (
              <div
                key={card.id}
                className={`rounded-2xl border-2 p-4 flex flex-col justify-between gap-3 ${
                  unlocked
                    ? 'border-[#fbbf24]/80 bg-[#2a3166]'
                    : 'border-[#3d4687] bg-[#14183a]/80 opacity-85'
                }`}
              >
                <div className="space-y-2">
                  <span className="text-3xl leading-none block">
                    {unlocked ? card.icon : '🔒'}
                  </span>

                  <h3 className="text-sm font-extrabold text-white font-display">
                    {card.title}
                  </h3>

                  {unlocked ? (
                    <>
                      <div className="font-arabic text-lg text-[#fbbf24] text-right leading-relaxed bg-[#14183a]/70 rounded-xl px-3 py-1.5">
                        {card.arab}
                      </div>
                      <p className="text-xs text-slate-100 leading-relaxed">
                        {card.summary}
                      </p>
                      <p className="text-[11px] text-emerald-300 leading-snug">
                        💡 {card.fact}
                      </p>
                    </>
                  ) : (
                    <div className="rounded-xl border border-[#3d4687] bg-[#1f2550] p-3 text-xs text-slate-300 flex items-start gap-2">
                      <Lock className="w-4 h-4 text-[#fbbf24] shrink-0 mt-0.5" />
                      <span>{card.unlockHint}</span>
                    </div>
                  )}
                </div>

                {unlocked && (
                  <button
                    onClick={() =>
                      speakIndonesian(`${card.title}. ${card.summary} ${card.fact}`)
                    }
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#14183a] border border-[#3d4687] hover:border-[#fbbf24] py-2 text-xs font-extrabold text-[#fbbf24] cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Dengar Audio Hikmah
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
