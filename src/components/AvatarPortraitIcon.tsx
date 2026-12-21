import React from 'react';
import { AvatarConfig } from '../types/pai';
import { WARDROBE_ITEMS } from '../data/wardrobeAndWorldData';

export const AvatarPortraitIcon: React.FC<{
  avatar: AvatarConfig;
  size?: number;
}> = ({ avatar, size = 34 }) => {
  const outfit = WARDROBE_ITEMS.find((i) => i.id === avatar.outfit);
  const headwear = WARDROBE_ITEMS.find((i) => i.id === avatar.headwear);
  const outfitColor = outfit?.primaryColor || '#22c55e';
  const accentColor = outfit?.secondaryColor || '#0f766e';
  const hatColor = headwear?.primaryColor || '#111827';
  const hatAccent = headwear?.secondaryColor || '#fbbf24';
  const isHijab = avatar.headwear.startsWith('hijab');
  const isSorban = avatar.headwear === 'sorban_kecil';
  const hasHat = avatar.headwear !== 'no_hat';
  const hasGlasses = avatar.accessory === 'kacamata_pintar';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      className="rounded-xl shrink-0 shadow-sm border border-white/25 bg-[#2a3166]"
      aria-hidden="true"
    >
      {/* Shoulders / Outfit */}
      <path d="M6 40 C6 30, 34 30, 34 40 Z" fill={outfitColor} />
      <path d="M16 32 L20 38 L24 32 Z" fill={accentColor} />

      {/* Hijab drape if wearing hijab */}
      {isHijab && (
        <path
          d="M8 20 C8 8, 32 8, 32 20 L33 36 L7 36 Z"
          fill={hatColor}
        />
      )}

      {/* Face */}
      <rect x="12" y="13" width="16" height="16" rx="6" fill={avatar.skin} />

      {/* Hair if no hat */}
      {!hasHat && (
        <path
          d="M11 17 C11 10, 29 10, 29 17 C25 14, 15 14, 11 17 Z"
          fill={avatar.hairColor || '#1f2937'}
        />
      )}

      {/* Peci / Kopiah / Sorban */}
      {hasHat && !isHijab && (
        <g>
          <rect x="11" y="8" width="18" height="8" rx="3" fill={hatColor} />
          {isSorban && (
            <rect x="10" y="12" width="20" height="3.5" rx="1.5" fill={hatAccent} />
          )}
        </g>
      )}

      {/* Eyes */}
      <circle cx="16.5" cy="21" r="1.5" fill="#14183a" />
      <circle cx="23.5" cy="21" r="1.5" fill="#14183a" />

      {/* Glasses */}
      {hasGlasses && (
        <g stroke="#38bdf8" strokeWidth="1.4" fill="none">
          <rect x="13.5" y="18.8" width="5.5" height="4.2" rx="1.2" />
          <rect x="21" y="18.8" width="5.5" height="4.2" rx="1.2" />
          <line x1="19" y1="20.8" x2="21" y2="20.8" />
        </g>
      )}

      {/* Friendly Smile */}
      <path
        d="M17 24.5 Q20 27 23 24.5"
        stroke="#7c2d12"
        strokeWidth="1.5"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
};
