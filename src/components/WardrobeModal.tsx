import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Check, Coins, Lock, Shirt, X } from 'lucide-react';
import { AvatarConfig, PetId, PlayerProgress } from '../types/pai';
import { SKIN_TONES, WARDROBE_ITEMS } from '../data/wardrobeAndWorldData';
import { PETS_CATALOG } from '../data/enrichmentData';
import { buildAvatarGroup, disposeObject3D } from '../three/proceduralAssets';
import {
  AnimatedPetRefs,
  animatePetCompanion,
  buildPetCompanion,
} from '../three/companionAndEffects';
import { audioEngine } from '../utils/audioEngine';

interface WardrobeModalProps {
  progress: PlayerProgress;
  isFirstSetup?: boolean;
  onUpdateAvatar: (avatar: AvatarConfig) => void;
  onBuyAndEquip: (itemId: string, price: number, category: 'outfit' | 'headwear' | 'accessory') => void;
  onBuyAndEquipPet: (petId: PetId, price: number) => void;
  onCompleteSetup?: () => void;
  onClose: () => void;
}

export const WardrobeModal: React.FC<WardrobeModalProps> = ({
  progress,
  isFirstSetup = false,
  onUpdateAvatar,
  onBuyAndEquip,
  onBuyAndEquipPet,
  onCompleteSetup,
  onClose,
}) => {
  const [tab, setTab] = useState<'outfit' | 'headwear' | 'accessory' | 'pet'>('outfit');
  const [nameInput, setNameInput] = useState(progress.avatar.name);
  const previewMountRef = useRef<HTMLDivElement | null>(null);
  const previewAvatarRef = useRef<THREE.Group | null>(null);
  const previewPetRef = useRef<AnimatedPetRefs | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);

  useEffect(() => {
    const mount = previewMountRef.current;
    if (!mount) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      40,
      Math.max(1, mount.clientWidth) / Math.max(1, mount.clientHeight),
      0.1,
      50
    );
    camera.position.set(0, 1.35, 4.1);
    camera.lookAt(0, 1.05, 0);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x334155, 0.95));
    const dir = new THREE.DirectionalLight(0xfff4d6, 1.25);
    dir.position.set(3, 5, 4);
    scene.add(dir);

    const initial = buildAvatarGroup(progress.avatar).group;
    initial.position.x = progress.activePet !== 'none' ? -0.35 : 0;
    previewAvatarRef.current = initial;
    scene.add(initial);

    if (progress.activePet !== 'none') {
      const pet = buildPetCompanion(progress.activePet);
      if (pet) {
        pet.group.position.set(1.0, 0.25, 0.25);
        previewPetRef.current = pet;
        scene.add(pet.group);
      }
    }

    let rafId = 0;
    let t = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      t += 0.03;
      if (previewAvatarRef.current) {
        previewAvatarRef.current.rotation.y += 0.014;
      }
      if (previewPetRef.current) {
        animatePetCompanion(previewPetRef.current, t, true);
      }
      renderer.render(scene, camera);
    };
    animate();

    const resizeObserver = new ResizeObserver(() => {
      const w = Math.max(1, mount.clientWidth);
      const h = Math.max(1, mount.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(mount);

    return () => {
      resizeObserver.disconnect();
      cancelAnimationFrame(rafId);
      if (previewAvatarRef.current) {
        disposeObject3D(previewAvatarRef.current);
      }
      if (previewPetRef.current) {
        disposeObject3D(previewPetRef.current.group);
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    const currentRot = previewAvatarRef.current?.rotation.y ?? 0;
    if (previewAvatarRef.current) {
      scene.remove(previewAvatarRef.current);
      disposeObject3D(previewAvatarRef.current);
    }
    if (previewPetRef.current) {
      scene.remove(previewPetRef.current.group);
      disposeObject3D(previewPetRef.current.group);
      previewPetRef.current = null;
    }

    const nextGroup = buildAvatarGroup(progress.avatar).group;
    nextGroup.rotation.y = currentRot;
    nextGroup.position.x = progress.activePet !== 'none' ? -0.35 : 0;
    previewAvatarRef.current = nextGroup;
    scene.add(nextGroup);

    if (progress.activePet !== 'none') {
      const pet = buildPetCompanion(progress.activePet);
      if (pet) {
        pet.group.position.set(1.0, 0.25, 0.25);
        previewPetRef.current = pet;
        scene.add(pet.group);
      }
    }
  }, [progress.avatar, progress.activePet]);

  const items = WARDROBE_ITEMS.filter((i) => i.category === tab);

  const handleSaveName = () => {
    const trimmed = nameInput.trim().slice(0, 16) || 'Ahmad';
    setNameInput(trimmed);
    onUpdateAvatar({ ...progress.avatar, name: trimmed });
  };

  const handleFinishSetup = () => {
    const trimmed = nameInput.trim().slice(0, 16) || progress.avatar.name || 'Siswa';
    if (trimmed !== progress.avatar.name) {
      onUpdateAvatar({ ...progress.avatar, name: trimmed });
    }
    if (onCompleteSetup) {
      onCompleteSetup();
    } else {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b0e24]/85 p-2 sm:p-4">
      <div className="w-full max-w-4xl rounded-3xl border-2 border-[#3d4687] bg-[#1f2550] text-white shadow-2xl overflow-hidden flex flex-col max-h-[94dvh] sm:max-h-[92vh]">
        <div className="flex items-center justify-between gap-3 border-b border-[#3d4687] bg-[#14183a] px-4 sm:px-6 py-3 sm:py-4 shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <Shirt className="w-5 h-5 sm:w-6 sm:h-6 text-[#fbbf24] shrink-0" />
            <div className="min-w-0">
              <h2 className="text-base sm:text-xl font-extrabold font-display truncate">
                {isFirstSetup ? 'Pilih & Atur Karaktermu' : 'Lemari Avatar 3D'}
              </h2>
              {isFirstSetup && (
                <p className="text-[11px] sm:text-xs font-bold text-emerald-300 truncate">
                  Atur nama, busana, dan sahabat sebelum mulai belajar
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="flex items-center gap-1.5 rounded-xl bg-[#2a3166] border border-[#3d4687] px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-extrabold text-[#fbbf24] font-mono-num">
              <Coins className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>{progress.coins}</span>
            </div>
            <button
              onClick={isFirstSetup ? handleFinishSetup : onClose}
              className="rounded-xl bg-[#2a3166] border border-[#3d4687] p-2 text-slate-200 hover:bg-[#3d4687] cursor-pointer"
              aria-label="Tutup Lemari"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-col md:grid md:grid-cols-12 flex-1 min-h-0 overflow-y-auto md:overflow-hidden">
          {/* Left 3D Preview + Name + Skin */}
          <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-[#3d4687] bg-[#14183a] p-3.5 sm:p-5 flex flex-col gap-3 sm:gap-4 shrink-0 md:shrink md:overflow-y-auto">
            <div
              ref={previewMountRef}
              className="w-full h-40 sm:h-48 md:h-60 rounded-2xl border-2 border-[#3d4687] bg-gradient-to-b from-[#2e7df6]/30 to-[#1f2550]"
            />
            <div>
              <label className="block text-[11px] sm:text-xs font-extrabold text-slate-300 mb-1">
                Nama Karakter
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={16}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  onBlur={handleSaveName}
                  className="flex-1 min-w-0 rounded-xl border-2 border-[#3d4687] bg-[#1f2550] px-3 py-2 text-sm font-bold text-white focus:border-[#fbbf24] focus:outline-none"
                  placeholder="Namamu..."
                />
                <button
                  onClick={handleSaveName}
                  className="shrink-0 rounded-xl bg-[#22c55e] border-b-4 border-[#15803d] px-3.5 py-2 text-xs font-extrabold text-[#14183a] active:translate-y-[2px] cursor-pointer"
                >
                  Simpan
                </button>
              </div>
            </div>

            <div>
              <span className="block text-[11px] sm:text-xs font-extrabold text-slate-300 mb-1.5">
                Warna Kulit
              </span>
              <div className="flex items-center gap-2.5 flex-wrap">
                {SKIN_TONES.map((s) => (
                  <button
                    key={s.id}
                    title={s.name}
                    onClick={() => {
                      audioEngine.playTone(540, 0.08);
                      onUpdateAvatar({ ...progress.avatar, skin: s.color });
                    }}
                    className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full border-2 transition-transform cursor-pointer ${
                      progress.avatar.skin === s.color
                        ? 'border-[#fbbf24] scale-110'
                        : 'border-[#3d4687] hover:scale-105'
                    }`}
                    style={{ backgroundColor: s.color }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Right Wardrobe Shop & Equip */}
          <div className="md:col-span-7 flex flex-col md:min-h-0 md:overflow-hidden">
            <div className="grid grid-cols-2 sm:grid-cols-4 md:flex md:flex-wrap items-center gap-1.5 sm:gap-2 border-b border-[#3d4687] px-3.5 sm:px-5 py-2.5 sm:py-3 bg-[#14183a]/60 shrink-0">
              {(
                [
                  ['outfit', '👕 Busana'],
                  ['headwear', '🧕 Peci & Hijab'],
                  ['accessory', '🎒 Aksesoris'],
                  ['pet', '🐾 Sahabat 3D'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setTab(key)}
                  className={`px-2.5 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-xs font-extrabold transition-colors text-center whitespace-nowrap cursor-pointer ${
                    tab === key
                      ? 'bg-[#fbbf24] text-[#14183a] border-b-4 border-[#d97706]'
                      : 'bg-[#2a3166] text-slate-200 hover:bg-[#3d4687]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {tab !== 'pet' ? (
              <div className="p-3.5 sm:p-5 md:flex-1 md:overflow-y-auto grid grid-cols-2 gap-2.5 sm:gap-3 content-start">
                {items.map((item) => {
                  const owned = progress.ownedItems.includes(item.id) || item.price === 0;
                  const equipped = progress.avatar[item.category] === item.id;
                  const canAfford = progress.coins >= item.price;

                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        if (equipped) return;
                        if (owned) {
                          audioEngine.playTone(620, 0.08);
                          onUpdateAvatar({
                            ...progress.avatar,
                            [item.category]: item.id,
                          });
                        } else if (canAfford) {
                          audioEngine.playCoin();
                          onBuyAndEquip(item.id, item.price, item.category);
                        } else {
                          audioEngine.playWrong();
                        }
                      }}
                      className={`text-left rounded-2xl border-2 border-b-4 p-3 sm:p-4 transition-transform flex flex-col justify-between gap-2 sm:gap-2.5 active:translate-y-[2px] cursor-pointer ${
                        equipped
                          ? 'border-[#22c55e] bg-[#14532d]/45'
                          : 'border-[#3d4687] bg-[#2a3166] hover:border-[#fbbf24]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-5 h-5 rounded-md border border-white/30"
                            style={{ backgroundColor: item.primaryColor }}
                          />
                          <span
                            className="w-5 h-5 rounded-md border border-white/30"
                            style={{ backgroundColor: item.secondaryColor }}
                          />
                        </div>
                        {equipped ? (
                          <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#22c55e]">
                            <Check className="w-4 h-4" /> Dipakai
                          </span>
                        ) : owned ? (
                          <span className="text-xs font-bold text-sky-300">Pakai</span>
                        ) : (
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-extrabold font-mono-num ${
                              canAfford ? 'text-[#fbbf24]' : 'text-rose-400'
                            }`}
                          >
                            <Lock className="w-3 h-3" /> {item.price} 🪙
                          </span>
                        )}
                      </div>
                      <div className="font-extrabold text-xs sm:text-sm text-white leading-snug">{item.name}</div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="p-3.5 sm:p-5 md:flex-1 md:overflow-y-auto grid grid-cols-2 gap-2.5 sm:gap-3 content-start">
                {PETS_CATALOG.map((pet) => {
                  const owned = progress.ownedPets.includes(pet.id) || pet.price === 0;
                  const equipped = progress.activePet === pet.id;
                  const canAfford = progress.coins >= pet.price;

                  return (
                    <button
                      key={pet.id}
                      onClick={() => {
                        if (equipped) return;
                        if (owned) {
                          audioEngine.playTone(660, 0.09);
                          onBuyAndEquipPet(pet.id, 0);
                        } else if (canAfford) {
                          audioEngine.playCoin();
                          onBuyAndEquipPet(pet.id, pet.price);
                        } else {
                          audioEngine.playWrong();
                        }
                      }}
                      className={`text-left rounded-2xl border-2 border-b-4 p-3 sm:p-4 transition-transform flex flex-col justify-between gap-2 sm:gap-2.5 active:translate-y-[2px] cursor-pointer ${
                        equipped
                          ? 'border-[#22c55e] bg-[#14532d]/45'
                          : 'border-[#3d4687] bg-[#2a3166] hover:border-[#fbbf24]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-3xl leading-none">{pet.icon}</span>
                        {equipped ? (
                          <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#22c55e]">
                            <Check className="w-4 h-4" /> Mendampingi
                          </span>
                        ) : owned ? (
                          <span className="text-xs font-bold text-sky-300">Panggil</span>
                        ) : (
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-extrabold font-mono-num ${
                              canAfford ? 'text-[#fbbf24]' : 'text-rose-400'
                            }`}
                          >
                            <Lock className="w-3 h-3" /> {pet.price} 🪙
                          </span>
                        )}
                      </div>
                      <div>
                        <div className="font-extrabold text-xs sm:text-sm text-white leading-snug">{pet.name}</div>
                        <div className="text-[11px] font-bold text-sky-300 mt-0.5">
                          {pet.worldHint}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {isFirstSetup && (
          <div className="border-t border-[#3d4687] bg-[#14183a] px-4 sm:px-5 py-3 flex items-center justify-between gap-3 shrink-0">
            <span className="text-xs font-bold text-slate-300 hidden sm:inline">
              Karakter bisa diubah lagi kapan saja dari menu profil.
            </span>
            <button
              type="button"
              onClick={handleFinishSetup}
              className="w-full sm:w-auto sm:ml-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-[#22c55e] border-b-4 border-[#15803d] px-6 py-2.5 sm:py-3 text-sm font-extrabold text-[#14183a] hover:brightness-105 active:translate-y-[2px] cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Simpan &amp; Lanjut</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
