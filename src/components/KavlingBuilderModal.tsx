import React, { useState } from 'react';
import { Coins, Hammer, RotateCw, Trash2, X } from 'lucide-react';
import { KavlingItemId, KavlingPlacedItem, PlayerProgress } from '../types/pai';
import { KAVLING_CATALOG } from '../data/enrichmentData';
import { audioEngine } from '../utils/audioEngine';

interface KavlingBuilderModalProps {
  progress: PlayerProgress;
  onBuyItem: (itemId: KavlingItemId, price: number) => boolean;
  onPlaceOrRotate: (slotIndex: number, itemId: KavlingItemId) => void;
  onRotateSlot: (slotIndex: number) => void;
  onRemoveSlot: (slotIndex: number) => void;
  onClose: () => void;
}

export const KavlingBuilderModal: React.FC<KavlingBuilderModalProps> = ({
  progress,
  onBuyItem,
  onPlaceOrRotate,
  onRotateSlot,
  onRemoveSlot,
  onClose,
}) => {
  const [cat, setCat] = useState<'all' | 'ibadah' | 'ilmu' | 'taman'>('all');
  const [selectedItemId, setSelectedItemId] = useState<KavlingItemId>(
    progress.kavlingOwned[0] || 'pohon_kurma'
  );
  const [selectedSlot, setSelectedSlot] = useState<number>(0);

  const filtered = KAVLING_CATALOG.filter((it) => cat === 'all' || it.category === cat);
  const getPlaced = (slot: number): KavlingPlacedItem | undefined =>
    progress.kavlingPlot.find((p) => p.slotIndex === slot);

  const activeSlotItem = getPlaced(selectedSlot);
  const activeCatalogMeta = activeSlotItem
    ? KAVLING_CATALOG.find((c) => c.id === activeSlotItem.itemId)
    : undefined;

  const selectedCatalog = KAVLING_CATALOG.find((c) => c.id === selectedItemId);
  const isOwnedSelected =
    selectedItemId && progress.kavlingOwned.includes(selectedItemId);

  const handleSlotClick = (slotIdx: number) => {
    setSelectedSlot(slotIdx);
    const existing = getPlaced(slotIdx);
    if (existing) {
      audioEngine.playTone(540, 0.08);
      return;
    }
    if (isOwnedSelected && selectedItemId) {
      audioEngine.playBuildPlace();
      onPlaceOrRotate(slotIdx, selectedItemId);
    } else if (selectedCatalog && progress.coins >= selectedCatalog.price) {
      if (onBuyItem(selectedCatalog.id, selectedCatalog.price)) {
        audioEngine.playBuildPlace();
        onPlaceOrRotate(slotIdx, selectedCatalog.id);
      }
    } else {
      audioEngine.playWrong();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b0e24]/85 p-3 sm:p-4">
      <div className="w-full max-w-4xl rounded-3xl border-2 border-[#3d4687] bg-[#1f2550] text-white shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="flex items-center justify-between gap-3 border-b border-[#3d4687] bg-[#14183a] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Hammer className="w-6 h-6 text-[#22c55e]" />
            <div>
              <h2 className="text-base sm:text-lg font-extrabold font-display">
                Kavling Karya Islami (4×4)
              </h2>
              <div className="text-[11px] font-bold text-slate-300">
                Terpasang {progress.kavlingPlot.length}/16 petak
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5 rounded-xl bg-[#2a3166] border border-[#3d4687] px-3 py-1.5 text-xs sm:text-sm font-extrabold text-[#fbbf24] font-mono-num">
              <Coins className="w-4 h-4" />
              <span>{progress.coins}</span>
            </div>
            <button
              onClick={onClose}
              className="rounded-xl bg-[#2a3166] border border-[#3d4687] p-2 text-slate-200 hover:bg-[#3d4687] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 flex-1 overflow-hidden">
          {/* Left: 4x4 Interactive Plot */}
          <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-[#3d4687] bg-[#14183a] p-4 sm:p-5 flex flex-col gap-3.5 overflow-y-auto">
            {progress.kavlingPlot.length <= 1 && (
              <div className="rounded-2xl border border-[#22c55e]/60 bg-[#14532d]/45 px-3 py-2 text-[11px] font-bold text-emerald-100 leading-snug">
                💡 Pilih karya di kanan, lalu ketuk petak lahan.
              </div>
            )}
            <div className="text-xs font-extrabold text-[#fbbf24]">
              Petak Lahan
            </div>

            <div className="grid grid-cols-4 gap-2 max-w-[300px] w-full mx-auto">
              {Array.from({ length: 16 }).map((_, idx) => {
                const placed = getPlaced(idx);
                const meta = placed
                  ? KAVLING_CATALOG.find((c) => c.id === placed.itemId)
                  : undefined;
                const isSel = selectedSlot === idx;
                return (
                  <button
                    key={idx}
                    onClick={() => handleSlotClick(idx)}
                    className={`aspect-square rounded-2xl border-2 flex flex-col items-center justify-center p-1 transition-transform active:scale-95 cursor-pointer ${
                      isSel
                        ? 'border-[#fbbf24] bg-[#2a3166]'
                        : placed
                        ? 'border-[#22c55e]/70 bg-[#14532d]/40 hover:border-[#fbbf24]'
                        : 'border-[#3d4687] bg-[#1f2550] hover:border-[#38bdf8]'
                    }`}
                  >
                    {meta ? (
                      <>
                        <span className="text-2xl leading-none">{meta.icon}</span>
                        <span className="text-[9px] font-bold text-slate-200 mt-1 truncate max-w-full">
                          {placed ? `${placed.rotation * 90}°` : ''}
                        </span>
                      </>
                    ) : (
                      <span className="text-xs font-bold text-slate-500">+{idx + 1}</span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Selected Slot Inspector */}
            <div className="rounded-2xl border border-[#3d4687] bg-[#1f2550] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
                <span className="text-sky-300">Petak #{selectedSlot + 1}</span>
                <span className="text-white">
                  {activeCatalogMeta ? `${activeCatalogMeta.icon} ${activeCatalogMeta.name}` : 'Masih Kosong'}
                </span>
              </div>

              {activeSlotItem ? (
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      audioEngine.playBuildPlace();
                      onRotateSlot(selectedSlot);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2e7df6] border-b-4 border-[#1d4ed8] py-2 text-xs font-extrabold text-white active:translate-y-[2px] cursor-pointer"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    Putar 90°
                  </button>
                  <button
                    onClick={() => {
                      audioEngine.playTone(320, 0.08);
                      onRemoveSlot(selectedSlot);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#ef4444] border-b-4 border-[#b91c1c] py-2 text-xs font-extrabold text-white active:translate-y-[2px] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Bongkar
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => handleSlotClick(selectedSlot)}
                  className="w-full rounded-xl bg-[#22c55e] border-b-4 border-[#15803d] py-2 text-xs font-extrabold text-[#14183a] active:translate-y-[2px] cursor-pointer"
                >
                  {isOwnedSelected
                    ? `Pasang di Petak #${selectedSlot + 1}`
                    : `Beli ${selectedCatalog?.price || 0} 🪙 & Pasang`}
                </button>
              )}
            </div>
          </div>

          {/* Right: 12 Buildable Catalog */}
          <div className="md:col-span-7 flex flex-col overflow-hidden">
            <div className="flex items-center gap-1.5 border-b border-[#3d4687] px-4 py-3 bg-[#14183a]/50 overflow-x-auto">
              {(
                [
                  ['all', '🏗️ Semua'],
                  ['ibadah', '🕌 Ibadah'],
                  ['ilmu', '📚 Ilmu'],
                  ['taman', '🌴 Taman'],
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

            <div className="p-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filtered.map((item) => {
                const owned = progress.kavlingOwned.includes(item.id);
                const isSel = selectedItemId === item.id;
                const canBuy = progress.coins >= item.price;

                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setSelectedItemId(item.id);
                      if (!owned && canBuy) {
                        if (onBuyItem(item.id, item.price)) {
                          audioEngine.playCoin();
                        }
                      } else {
                        audioEngine.playTone(580, 0.07);
                      }
                    }}
                    className={`text-left rounded-2xl border-2 border-b-4 p-3.5 flex flex-col justify-between gap-2 transition-transform active:translate-y-[2px] cursor-pointer ${
                      isSel
                        ? 'border-[#fbbf24] bg-[#2a3166]'
                        : owned
                        ? 'border-[#22c55e]/60 bg-[#14532d]/30 hover:border-[#fbbf24]'
                        : 'border-[#3d4687] bg-[#2a3166] hover:border-[#fbbf24]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-2xl leading-none">{item.icon}</span>
                      {owned ? (
                        <span className="rounded-lg bg-[#22c55e] px-2 py-0.5 text-[10px] font-extrabold text-[#14183a]">
                          ✓ Dimiliki
                        </span>
                      ) : (
                        <span
                          className={`text-xs font-extrabold font-mono-num ${
                            canBuy ? 'text-[#fbbf24]' : 'text-rose-400'
                          }`}
                        >
                          {item.price} 🪙
                        </span>
                      )}
                    </div>
                    <div className="text-sm font-extrabold text-white">{item.name}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
