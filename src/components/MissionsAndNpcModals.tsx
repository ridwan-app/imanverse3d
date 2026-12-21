import React, { useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Compass,
  Flag,
  Gamepad2,
  MessageCircle,
  Settings,
  Volume2,
  X,
} from 'lucide-react';
import {
  ArenaModeId,
  MoodPresetId,
  NpcDefinition,
  PlayerProgress,
  WorldId,
  ZoneId,
} from '../types/pai';
import { MISSIONS, WORLD_ZONES, WORLDS, ZONES } from '../data/wardrobeAndWorldData';
import { MOOD_PRESETS, STORY_CHAPTERS } from '../data/enrichmentData';
import { audioEngine, speakIndonesian } from '../utils/audioEngine';

/* ---------- ZONE SELECTOR MODAL (3 SUB-ZONES PER EXPLORATION WORLD) ---------- */
export const ZoneSelectorModal: React.FC<{
  worldId: WorldId;
  activeZoneId: ZoneId;
  onSelectZone: (z: ZoneId) => void;
  onClose: () => void;
}> = ({ worldId, activeZoneId, onSelectZone, onClose }) => {
  const zoneIds = WORLD_ZONES[worldId] || [];
  const world = WORLDS[worldId];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b0e24]/85 p-4">
      <div className="w-full max-w-2xl rounded-3xl border-2 border-[#3d4687] bg-[#1f2550] text-white shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between border-b border-[#3d4687] bg-[#14183a] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">{world.ikon}</span>
            <h2 className="text-lg font-extrabold font-display">
              Wilayah · {world.nama}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl bg-[#2a3166] border border-[#3d4687] p-2 text-slate-200 hover:bg-[#3d4687] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {zoneIds.map((zId) => {
            const z = ZONES[zId];
            const active = zId === activeZoneId;
            return (
              <button
                key={zId}
                onClick={() => {
                  audioEngine.playPortal();
                  onSelectZone(zId);
                  onClose();
                }}
                className={`text-left rounded-2xl border-2 border-b-4 p-4 flex flex-col justify-between gap-2 transition-transform active:translate-y-[2px] cursor-pointer ${
                  active
                    ? 'border-[#22c55e] bg-[#14532d]/45'
                    : 'border-[#3d4687] bg-[#2a3166] hover:border-[#fbbf24]'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-3xl leading-none">{z.ikon}</span>
                    {active && (
                      <span className="rounded-lg bg-[#22c55e] px-2 py-0.5 text-[10px] font-extrabold text-[#14183a]">
                        Aktif
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-extrabold text-white font-display">
                    {z.nama}
                  </h3>
                  <p className="text-xs text-slate-300 leading-snug">{z.deskripsi}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ---------- WORLD MAP MODAL ---------- */
export const WorldMapModal: React.FC<{
  currentWorld: WorldId;
  activeZoneByWorld?: Partial<Record<WorldId, ZoneId>>;
  onSelectWorld: (w: WorldId, zoneId?: ZoneId) => void;
  onClose: () => void;
}> = ({ currentWorld, activeZoneByWorld, onSelectWorld, onClose }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b0e24]/85 p-4">
      <div className="w-full max-w-3xl rounded-3xl border-2 border-[#3d4687] bg-[#1f2550] text-white shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between border-b border-[#3d4687] bg-[#14183a] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Compass className="w-6 h-6 text-[#fbbf24]" />
            <h2 className="text-lg font-extrabold font-display">Peta 5 Dunia 3D</h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl bg-[#2a3166] border border-[#3d4687] p-2 text-slate-200 hover:bg-[#3d4687] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {(Object.keys(WORLDS) as WorldId[]).map((wId) => {
            const w = WORLDS[wId];
            const active = wId === currentWorld;
            const zones = WORLD_ZONES[wId];
            return (
              <div
                key={wId}
                className={`rounded-2xl border-2 border-b-4 p-4 flex flex-col justify-between gap-3 ${
                  active
                    ? 'border-[#22c55e] bg-[#14532d]/45'
                    : 'border-[#3d4687] bg-[#2a3166]'
                }`}
              >
                <button
                  onClick={() => {
                    audioEngine.playPortal();
                    onSelectWorld(wId);
                    onClose();
                  }}
                  className="text-left space-y-2 cursor-pointer group"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-3xl leading-none">{w.ikon}</span>
                    {active && (
                      <span className="text-[11px] font-extrabold text-[#22c55e]">
                        ● Aktif
                      </span>
                    )}
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-white font-display group-hover:text-[#fbbf24]">
                      {w.nama}
                    </h3>
                    <div
                      className="text-xs font-bold mt-0.5"
                      style={{ color: w.accentColor }}
                    >
                      {w.subjudul}
                    </div>
                  </div>
                </button>

                {zones && zones.length > 0 && (
                  <div className="pt-2 border-t border-[#3d4687]/70 flex flex-wrap gap-1.5">
                    {zones.map((zId) => {
                      const z = ZONES[zId];
                      const isSel = active && activeZoneByWorld?.[wId] === zId;
                      return (
                        <button
                          key={zId}
                          onClick={() => {
                            audioEngine.playPortal();
                            onSelectWorld(wId, zId);
                            onClose();
                          }}
                          className={`rounded-lg border px-2 py-1 text-[10px] font-extrabold cursor-pointer ${
                            isSel
                              ? 'border-[#22c55e] bg-[#22c55e] text-[#14183a]'
                              : 'border-[#3d4687] bg-[#14183a] text-slate-200 hover:border-[#fbbf24]'
                          }`}
                        >
                          {z.ikon} {z.nama}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ---------- MISSIONS MODAL (HARIAN + CERITA 5 DUNIA) ---------- */
export const MissionsModal: React.FC<{
  progress: PlayerProgress;
  onClaim: (missionId: string, coins: number, xp: number) => void;
  onClaimStory: (storyId: string, coins: number, xp: number) => void;
  onGoToWorld?: (worldId: WorldId) => void;
  onClose: () => void;
}> = ({ progress, onClaim, onClaimStory, onGoToWorld, onClose }) => {
  const [tab, setTab] = useState<'harian' | 'cerita'>('harian');

  const stats = {
    buildingsDone: Object.values(progress.completedBuildings).filter((s) => s >= 60).length,
    booksCount: progress.collectedBooks.length,
    npcsCount: progress.helpedNpcs.length,
    arenaBestMax: Math.max(...Object.values(progress.arenaBest)),
    materiCount: Object.keys(progress.openedMateri).length,
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b0e24]/85 p-4">
      <div className="w-full max-w-2xl rounded-3xl border-2 border-[#3d4687] bg-[#1f2550] text-white shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#3d4687] bg-[#14183a] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Flag className="w-6 h-6 text-[#fbbf24]" />
            <h2 className="text-lg font-extrabold font-display">Papan Misi &amp; Kisah</h2>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex rounded-xl bg-[#2a3166] p-1">
              <button
                onClick={() => setTab('harian')}
                className={`px-3 py-1 rounded-lg text-xs font-extrabold cursor-pointer ${
                  tab === 'harian'
                    ? 'bg-[#fbbf24] text-[#14183a]'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                🎯 Harian
              </button>
              <button
                onClick={() => setTab('cerita')}
                className={`px-3 py-1 rounded-lg text-xs font-extrabold cursor-pointer ${
                  tab === 'cerita'
                    ? 'bg-[#fbbf24] text-[#14183a]'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                📖 Cerita 5 Dunia
              </button>
            </div>
            <button
              onClick={onClose}
              className="rounded-xl bg-[#2a3166] border border-[#3d4687] p-2 text-slate-200 hover:bg-[#3d4687] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 overflow-y-auto space-y-3">
          {tab === 'harian'
            ? MISSIONS.map((m) => {
                const cur = m.check(stats);
                const done = cur >= m.target;
                const claimed = progress.claimedMissions.includes(m.id);
                const pct = Math.min(100, Math.round((cur / m.target) * 100));

                return (
                  <div
                    key={m.id}
                    className="rounded-2xl border-2 border-[#3d4687] bg-[#2a3166] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 flex-1">
                      <div className="w-11 h-11 rounded-xl bg-[#14183a] border border-[#3d4687] flex items-center justify-center text-2xl shrink-0">
                        {m.ikon}
                      </div>
                      <div className="space-y-1.5 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-extrabold text-sm text-white">{m.judul}</h3>
                          <span className="text-xs font-extrabold font-mono-num text-[#fbbf24]">
                            {cur}/{m.target}
                          </span>
                        </div>
                        <div className="text-xs text-slate-300">{m.deskripsi}</div>
                        <div className="h-2.5 rounded-full bg-[#14183a] overflow-hidden">
                          <div
                            className="h-full bg-[#22c55e] transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {claimed ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#22c55e]">
                          <CheckCircle2 className="w-4 h-4" /> Selesai
                        </span>
                      ) : done ? (
                        <button
                          onClick={() => {
                            audioEngine.playVictory();
                            onClaim(m.id, m.koin, m.xp);
                          }}
                          className="rounded-xl bg-[#fbbf24] border-b-4 border-[#d97706] px-4 py-2 text-xs font-extrabold text-[#14183a] hover:brightness-105 active:translate-y-[2px] whitespace-nowrap cursor-pointer"
                        >
                          Klaim +{m.koin} 🪙
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#fbbf24] font-mono-num">
                          <Coins className="w-3.5 h-3.5" /> {m.koin} · {m.xp} XP
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            : STORY_CHAPTERS.map((ch, idx) => {
                const prevClaimed =
                  idx === 0 ||
                  progress.claimedStoryIds.includes(STORY_CHAPTERS[idx - 1].id);
                const cur = ch.check(progress);
                const done = cur >= ch.target;
                const claimed = progress.claimedStoryIds.includes(ch.id);
                const pct = Math.min(100, Math.round((cur / ch.target) * 100));
                const w = WORLDS[ch.worldId];

                return (
                  <div
                    key={ch.id}
                    className={`rounded-2xl border-2 p-4 space-y-3 ${
                      claimed
                        ? 'border-[#22c55e]/60 bg-[#14532d]/30'
                        : prevClaimed
                        ? 'border-[#fbbf24]/70 bg-[#2a3166]'
                        : 'border-[#3d4687] bg-[#14183a]/70 opacity-80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="w-11 h-11 rounded-xl bg-[#14183a] border border-[#3d4687] flex items-center justify-center text-2xl shrink-0">
                          {ch.icon}
                        </div>
                        <div>
                          <div className="text-[11px] font-extrabold text-sky-300">
                            {w.ikon} {w.nama} · Pembimbing: {ch.npcName}
                          </div>
                          <h3 className="text-sm font-extrabold text-white font-display">
                            {ch.title}
                          </h3>
                        </div>
                      </div>
                      <button
                        onClick={() => speakIndonesian(`${ch.title}. ${ch.storyText}`)}
                        title="Dengarkan Kisah"
                        className="rounded-xl bg-[#14183a] border border-[#3d4687] hover:border-[#fbbf24] p-2 text-[#fbbf24] cursor-pointer shrink-0"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>

                    <p className="text-xs text-slate-200 leading-relaxed">{ch.storyText}</p>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-extrabold">
                        <span className="text-[#fbbf24]">{ch.objectiveLabel}</span>
                        <span className="font-mono-num text-white">
                          {cur}/{ch.target}
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-[#14183a] overflow-hidden">
                        <div
                          className="h-full bg-[#22c55e] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      {onGoToWorld && (
                        <button
                          onClick={() => {
                            audioEngine.playPortal();
                            onGoToWorld(ch.worldId);
                            onClose();
                          }}
                          className="rounded-xl bg-[#14183a] border border-[#3d4687] hover:border-[#fbbf24] px-3 py-1.5 text-xs font-extrabold text-sky-300 cursor-pointer"
                        >
                          {w.ikon} Menuju {w.nama} →
                        </button>
                      )}

                      {claimed ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#22c55e]">
                          <CheckCircle2 className="w-4 h-4" /> Bab Tuntas
                        </span>
                      ) : done && prevClaimed ? (
                        <button
                          onClick={() => {
                            audioEngine.playVictory();
                            onClaimStory(ch.id, ch.rewardCoins, ch.rewardXp);
                          }}
                          className="rounded-xl bg-[#fbbf24] border-b-4 border-[#d97706] px-4 py-2 text-xs font-extrabold text-[#14183a] active:translate-y-[2px] cursor-pointer"
                        >
                          Klaim Hadiah +{ch.rewardCoins} 🪙 · +{ch.rewardXp} XP
                        </button>
                      ) : (
                        <span className="text-xs font-extrabold text-[#fbbf24] font-mono-num">
                          🎁 {ch.rewardCoins} 🪙 · {ch.rewardXp} XP
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
        </div>
      </div>
    </div>
  );
};

/* ---------- NPC DIALOGUE MODAL ---------- */
export const NpcDialogModal: React.FC<{
  npc: NpcDefinition;
  alreadyHelped: boolean;
  onSuccess: (npc: NpcDefinition) => void;
  onClose: () => void;
}> = ({ npc, alreadyHelped, onSuccess, onClose }) => {
  const [selected, setSelected] = useState<number | null>(null);
  const [solved, setSolved] = useState(alreadyHelped);

  const handleChoose = (idx: number) => {
    setSelected(idx);
    if (idx === npc.jawab) {
      audioEngine.playCorrect();
      if (!solved) {
        setSolved(true);
        onSuccess(npc);
      }
    } else {
      audioEngine.playWrong();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b0e24]/85 p-4">
      <div className="w-full max-w-lg rounded-3xl border-2 border-[#3d4687] bg-[#1f2550] text-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#3d4687] bg-[#14183a] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <MessageCircle className="w-5 h-5 text-[#fbbf24]" />
            <div>
              <h2 className="text-base font-extrabold text-white font-display">{npc.nama}</h2>
              <div className="text-xs font-bold text-sky-300">{npc.peran}</div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl bg-[#2a3166] border border-[#3d4687] p-2 text-slate-200 hover:bg-[#3d4687] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="rounded-2xl border border-[#3d4687] bg-[#14183a] p-4 space-y-1.5">
            <p className="text-sm font-extrabold text-[#fbbf24]">“{npc.salam}”</p>
            <p className="text-xs text-slate-200 leading-relaxed">{npc.cerita}</p>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-extrabold text-white">{npc.pertanyaan}</p>
            {npc.opsi.map((opt, idx) => {
              const isRight = idx === npc.jawab;
              const picked = selected === idx;
              return (
                <button
                  key={idx}
                  onClick={() => handleChoose(idx)}
                  className={`w-full text-left rounded-2xl border-2 border-b-4 px-4 py-3 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                    picked && isRight
                      ? 'border-[#22c55e] bg-[#14532d]/60 text-emerald-200'
                      : picked && !isRight
                      ? 'border-[#ef4444] bg-[#7f1d1d]/60 text-rose-200'
                      : 'border-[#3d4687] bg-[#2a3166] hover:border-[#fbbf24] text-white'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {selected === npc.jawab && (
            <div className="rounded-2xl border-2 border-[#22c55e] bg-[#14532d]/50 p-3.5 text-xs text-emerald-200 space-y-1">
              <div className="font-extrabold">
                Alhamdulillah! {alreadyHelped ? 'Terima kasih!' : `+${npc.hadiahKoin} 🪙 & +${npc.hadiahXp} XP`}
              </div>
              <p>{npc.hikmah}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ---------- ARENA SELECTOR MODAL ---------- */
export const ArenaSelectorModal: React.FC<{
  arenaBest: Record<ArenaModeId, number>;
  onStartArena: (mode: ArenaModeId) => void;
  onClose: () => void;
}> = ({ arenaBest, onStartArena, onClose }) => {
  const arenas: { id: ArenaModeId; icon: string; title: string; tag: string; color: string }[] = [
    { id: 'jembatan', icon: '🌉', title: 'Titian Hikmah 3D', tag: 'Injak ubin & seberangi jembatan langit', color: '#fbbf24' },
    { id: 'menara', icon: '🗼', title: 'Menara Jatuh Bangun', tag: '4 lantai · Salah runtuh, benar terbang!', color: '#38bdf8' },
    { id: 'lari', icon: '🏃', title: 'Hijrah Dash 3D', tag: 'Lari 4 lajur, lompat rintangan & kejaran', color: '#22c55e' },
    { id: 'pasar', icon: '🛒', title: 'Pasar Muamalah', tag: 'Kasir keypad hitung jujur & zakat', color: '#f97316' },
    { id: 'detektif', icon: '🔍', title: 'Detektif Jejak Amanah', tag: 'Cari 4 petunjuk kota & tebak pelaku', color: '#a855f7' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b0e24]/85 p-4">
      <div className="w-full max-w-2xl rounded-3xl border-2 border-[#3d4687] bg-[#1f2550] text-white shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between border-b border-[#3d4687] bg-[#14183a] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Gamepad2 className="w-6 h-6 text-[#22c55e]" />
            <h2 className="text-lg font-extrabold font-display">5 Mini-Game Arena</h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl bg-[#2a3166] border border-[#3d4687] p-2 text-slate-200 hover:bg-[#3d4687] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {arenas.map((a) => (
            <button
              key={a.id}
              onClick={() => onStartArena(a.id)}
              className="text-left rounded-2xl border-2 border-[#3d4687] border-b-4 bg-[#2a3166] hover:border-[#fbbf24] p-4 flex items-center justify-between gap-3 transition-transform active:translate-y-[2px] cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-[#14183a] border border-[#3d4687] flex items-center justify-center text-2xl shrink-0">
                  {a.icon}
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-white font-display">{a.title}</h3>
                  <div className="text-xs font-bold mt-0.5" style={{ color: a.color }}>
                    {a.tag}
                  </div>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-[11px] font-bold text-slate-400">Rekor</div>
                <div className="text-lg font-extrabold text-[#fbbf24] font-mono-num">
                  {arenaBest[a.id] ?? 0}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ---------- SETTINGS MODAL ---------- */
export const SettingsModal: React.FC<{
  progress: PlayerProgress;
  onToggleSetting: (
    key: 'musicEnabled' | 'sfxEnabled' | 'ttsEnabled' | 'virtualControlsEnabled'
  ) => void;
  onChangeMood: (mood: MoodPresetId) => void;
  onResetProgress: () => void;
  onClose: () => void;
}> = ({ progress, onToggleSetting, onChangeMood, onResetProgress, onClose }) => {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b0e24]/85 p-4">
      <div className="w-full max-w-md rounded-3xl border-2 border-[#3d4687] bg-[#1f2550] text-white shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-[#3d4687] bg-[#14183a] px-5 py-4">
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-[#fbbf24]" />
            <h2 className="text-base font-extrabold font-display">Pengaturan</h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl bg-[#2a3166] border border-[#3d4687] p-2 text-slate-200 hover:bg-[#3d4687] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3 overflow-y-auto">
          <div className="rounded-2xl border-2 border-[#3d4687] bg-[#14183a] p-3.5 space-y-2.5">
            <div className="text-xs font-extrabold text-[#fbbf24]">
              🌤️ Suasana Cahaya Dunia 3D
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(['siang', 'senja', 'malam'] as MoodPresetId[]).map((mId) => {
                const spec = MOOD_PRESETS[mId];
                const active = progress.moodPreset === mId;
                return (
                  <button
                    key={mId}
                    onClick={() => {
                      audioEngine.playTone(580, 0.08);
                      onChangeMood(mId);
                    }}
                    className={`rounded-xl border-2 p-2.5 text-center transition-transform active:scale-95 cursor-pointer ${
                      active
                        ? 'border-[#22c55e] bg-[#14532d]/50 text-white'
                        : 'border-[#3d4687] bg-[#2a3166] text-slate-200 hover:border-[#fbbf24]'
                    }`}
                  >
                    <div className="text-xl leading-none">{spec.icon}</div>
                    <div className="text-[11px] font-extrabold mt-1 leading-tight">
                      {spec.label}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {(
            [
              ['virtualControlsEnabled', '🕹️ Joystick & Lompat'],
              ['musicEnabled', '🎵 Musik Latar'],
              ['sfxEnabled', '🔊 Efek Suara'],
              ['ttsEnabled', '🗣️ Suara Baca Soal'],
            ] as const
          ).map(([key, title]) => {
            const on = progress[key];
            return (
              <button
                key={key}
                onClick={() => onToggleSetting(key)}
                className="w-full flex items-center justify-between gap-3 rounded-2xl border-2 border-[#3d4687] bg-[#2a3166] px-4 py-3 text-left hover:border-[#fbbf24] cursor-pointer"
              >
                <div className="min-w-0 text-sm font-extrabold text-white flex items-center gap-2">
                  {key === 'virtualControlsEnabled' ? (
                    <Gamepad2 className="w-4 h-4 text-[#22c55e] shrink-0" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-sky-400 shrink-0" />
                  )}
                  <span className="truncate">{title}</span>
                </div>
                <span
                  className={`shrink-0 px-3 py-1 rounded-xl text-xs font-extrabold ${
                    on ? 'bg-[#22c55e] text-[#14183a]' : 'bg-[#14183a] text-slate-400'
                  }`}
                >
                  {on ? 'AKTIF' : 'MATI'}
                </span>
              </button>
            );
          })}

          <div className="pt-3 border-t border-[#3d4687]">
            {!confirmReset ? (
              <button
                onClick={() => setConfirmReset(true)}
                className="w-full rounded-2xl border-2 border-[#ef4444]/60 bg-[#7f1d1d]/40 py-2.5 text-xs font-extrabold text-rose-200 hover:bg-[#7f1d1d]/70 cursor-pointer"
              >
                Reset Semua Progres
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                    onClose();
                  }}
                  className="flex-1 rounded-2xl bg-[#ef4444] border-b-4 border-[#b91c1c] py-2.5 text-xs font-extrabold text-white cursor-pointer"
                >
                  Ya, Reset
                </button>
                <button
                  onClick={() => setConfirmReset(false)}
                  className="flex-1 rounded-2xl bg-[#2a3166] border border-[#3d4687] py-2.5 text-xs font-extrabold text-slate-200 cursor-pointer"
                >
                  Batal
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
