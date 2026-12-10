import type { CSSProperties } from 'react';
import { ANIMAL_SPECS, getCropSourceRect, isCropId } from '../game/catalog';
import type { AnimalKind, CropId, HudSnapshot, ItemId, NpcSpriteKey } from '../game/types';

/** Découpe le sprite mûr d'une culture directement depuis la planche farm/crops.png. */
export function CropSprite({ cropId, size = 32 }: { cropId: CropId; size?: number }) {
  const { sx, sy } = getCropSourceRect(cropId, 3);
  const scale = size / 16;
  const style: CSSProperties = {
    width: size,
    height: size,
    backgroundImage: 'url("./game-assets/farm/crops.png")',
    backgroundRepeat: 'no-repeat',
    backgroundSize: `${128 * scale}px ${160 * scale}px`,
    backgroundPosition: `${-sx * scale}px ${-sy * scale}px`,
  };
  return <span className="px-sprite" style={style} aria-hidden="true" />;
}

/** Portrait pixel-art cadré à l'échelle entière 2x sur la pose de face d'un PNJ (236x343). */
export function NpcPortrait({ spriteKey }: { spriteKey: NpcSpriteKey }) {
  const style: CSSProperties = {
    width: 54,
    height: 54,
    backgroundImage: `url("./game-assets/${spriteKey}.png")`,
    backgroundRepeat: 'no-repeat',
    backgroundSize: `${236 * 2}px ${343 * 2}px`,
    backgroundPosition: '-32px -21px',
  };
  return <span className="px-sprite" style={style} aria-hidden="true" />;
}

/** Aperçu pixel-art utilisé dans l'onglet Homestead du marché. */
export function UpgradeSprite({ kind }: { kind: AnimalKind | 'barn' }) {
  if (kind === 'barn') {
    return (
      <img
        src="./game-assets/structures/barn.png"
        alt=""
        className="px-img upgrade-barn-img"
        width={48}
        height={43}
        aria-hidden="true"
      />
    );
  }
  const spec = ANIMAL_SPECS[kind];
  const src = kind === 'cow' ? './game-assets/animals/cow-alt.png' : `./game-assets/animals/${kind}.png`;
  const cols = kind === 'chicken' ? 9 : kind === 'cow' ? 14 : 15;
  const rows = kind === 'chicken' ? 13 : 16;
  const scale = 1.6;
  const style: CSSProperties = {
    width: Math.round(spec.frameW * scale),
    height: Math.round(spec.frameH * scale),
    backgroundImage: `url("${src}")`,
    backgroundRepeat: 'no-repeat',
    backgroundSize: `${Math.round(cols * spec.frameW * scale)}px ${Math.round(rows * spec.frameH * scale)}px`,
    backgroundPosition: `0px ${Math.round(-spec.frameH * 2 * scale)}px`,
  };
  return <span className="px-sprite" style={style} aria-hidden="true" />;
}

export function ItemIcon({ itemId, size = 28 }: { itemId: ItemId; size?: number }) {
  if (isCropId(itemId)) {
    return <CropSprite cropId={itemId} size={size} />;
  }
  if (itemId === 'gold') {
    return (
      <img
        src="./game-assets/props/ore-gold.png"
        alt=""
        className="px-img"
        style={{ width: size, height: size, objectFit: 'contain' }}
        aria-hidden="true"
      />
    );
  }
  if (itemId === 'mushroom') {
    const scale = size / 16;
    const style: CSSProperties = {
      width: size,
      height: size,
      backgroundImage: 'url("./game-assets/tiles/meadow.png")',
      backgroundRepeat: 'no-repeat',
      backgroundSize: `${240 * scale}px ${192 * scale}px`,
      backgroundPosition: `${-16 * scale}px ${-16 * scale}px`,
    };
    return <span className="px-sprite" style={style} aria-hidden="true" />;
  }
  if (itemId === 'egg') {
    return (
      <svg viewBox="0 0 16 16" width={size} height={size} className="px-svg" aria-hidden="true">
        <path d="M6 2h4v1h1v2h1v6h-1v2H9v1H7v-1H5v-2H4V5h1V3h1z" fill="#3a2518" />
        <path d="M6 3h4v2h1v6h-1v2H6v-2H5V5h1z" fill="#efe0bc" />
        <path d="M6 4h3v2h1v4H6z" fill="#fff8e8" />
      </svg>
    );
  }
  if (itemId === 'milk') {
    return (
      <svg viewBox="0 0 16 16" width={size} height={size} className="px-svg" aria-hidden="true">
        <path d="M5 2h6v2h-1v2h2v7h-1v1H5v-1H4V6h2V4H5z" fill="#3a2518" />
        <rect x="6" y="3" width="4" height="1" fill="#c96b47" />
        <path d="M6 5h4v2h1v6H5V7h1z" fill="#d9ebf3" />
        <rect x="6" y="7" width="3" height="5" fill="#ffffff" />
      </svg>
    );
  }
  if (itemId === 'wool') {
    return (
      <svg viewBox="0 0 16 16" width={size} height={size} className="px-svg" aria-hidden="true">
        <path d="M5 3h6v1h2v2h1v4h-1v2h-2v1H5v-1H3v-2H2V6h1V4h2z" fill="#3a2518" />
        <path d="M5 4h6v1h2v5h-2v2H5v-2H3V5h2z" fill="#dad5c9" />
        <path d="M5 5h5v2h2v3H5V8H4V6h1z" fill="#f9f7f2" />
      </svg>
    );
  }
  if (itemId === 'wood') {
    return <WoodGlyph size={size} />;
  }
  return <StoneGlyph size={size} />;
}

export function HeartGlyph({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 14 14" width={14} height={14} className="px-svg" aria-hidden="true">
      <path
        d="M4 2h2v1h2V2h2v1h2v3h-1v2H9v2H7v2H5v-2H3V8H2V6h0V3h2z"
        fill={filled ? '#e25c7c' : '#dfd0b3'}
        stroke="#472c1d"
        strokeWidth="1"
      />
    </svg>
  );
}

export function VillageGlyph() {
  return (
    <svg viewBox="0 0 20 20" width={20} height={20} className="px-svg" aria-hidden="true">
      <path d="M3 10l7-6 7 6v7H3z" fill="#f1dfbc" stroke="#3c2214" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M1.8 10.2L10 3.2l8.2 7" fill="none" stroke="#c85239" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="8" y="12" width="4" height="5" fill="#7d4a2a" stroke="#3c2214" strokeWidth="1" />
    </svg>
  );
}

export function FarmGlyph() {
  return (
    <svg viewBox="0 0 20 20" width={20} height={20} className="px-svg" aria-hidden="true">
      <path d="M10 16V9" stroke="#4c7c2c" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M10 10C6.5 10 4.5 7.8 4.8 5c2.8 0 5.2 2 5.2 5z" fill="#7ab843" stroke="#2f4d1a" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M10 11c3.5 0 5.5-2.2 5.2-5-2.8 0-5.2 2-5.2 5z" fill="#92cf54" stroke="#2f4d1a" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M4 16.5h12" stroke="#804b2b" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function CoinGlyph({ size = 16 }: { size?: number }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} className="px-svg" aria-hidden="true">
      <path d="M5 2h6v1h2v2h1v6h-1v2h-2v1H5v-1H3v-2H2V5h1V3h2z" fill="#4f310f" />
      <path d="M5 3h6v2h2v6h-2v2H5v-2H3V5h2z" fill="#e5a324" />
      <path d="M5 4h5v2h1v4h-1v1H5V9H4V6h1z" fill="#ffd859" />
      <rect x="7" y="5" width="2" height="6" fill="#c47e14" />
    </svg>
  );
}

export function WoodGlyph({ size = 16 }: { size?: number }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} className="px-svg" aria-hidden="true">
      <path d="M2 6h10l2 2v3l-2 2H2l-1-1V7z" fill="#3a2214" />
      <rect x="2" y="7" width="9" height="5" fill="#9a5e35" />
      <rect x="2" y="8" width="9" height="2" fill="#ba7947" />
      <rect x="11" y="7" width="2" height="5" fill="#d9ad7c" />
    </svg>
  );
}

export function StoneGlyph({ size = 16 }: { size?: number }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} className="px-svg" aria-hidden="true">
      <path d="M4 4h5l3 2 2 4-1 3H3l-1-2 1-5z" fill="#2f353d" />
      <path d="M4 5h5l2 2 2 3-1 2H4l-1-1 1-4z" fill="#7f8996" />
      <path d="M5 6h4l2 2-3 1H4z" fill="#b4becb" />
    </svg>
  );
}

export function PhaseGlyph({ phase }: { phase: HudSnapshot['phaseLabel'] }) {
  if (phase === 'Twilight') {
    return (
      <svg viewBox="0 0 16 16" width={16} height={16} className="px-svg" aria-hidden="true">
        <path d="M9 2a6 6 0 1 0 5 9.3A4.8 4.8 0 0 1 9 2z" fill="#f7da7c" stroke="#4a3418" strokeWidth="1.2" />
      </svg>
    );
  }
  const color = phase === 'Golden Hour' ? '#f08b3e' : '#f7c948';
  return (
    <svg viewBox="0 0 16 16" width={16} height={16} className="px-svg" aria-hidden="true">
      <circle cx="8" cy="8" r="4" fill={color} stroke="#4f310f" strokeWidth="1.3" />
      <path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1" stroke={color} strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export function HoeGlyph() {
  return (
    <svg viewBox="0 0 20 20" width={20} height={20} className="px-svg" aria-hidden="true">
      <path d="M4 16L13 7" stroke="#6c3f21" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M10 4l6 6-2.5 1.8L9.5 6.8z" fill="#c7d1dc" stroke="#362419" strokeWidth="1.3" strokeLinejoin="round" />
    </svg>
  );
}

export function StallGlyph() {
  return (
    <svg viewBox="0 0 20 20" width={20} height={20} className="px-svg" aria-hidden="true">
      <path d="M2 8l2-5h12l2 5v2H2z" fill="#cf5436" stroke="#3c2214" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M6.5 3v7M10 3v7M13.5 3v7" stroke="#f7e6c4" strokeWidth="1.8" />
      <path d="M4 10v7h12v-7" fill="none" stroke="#6b4024" strokeWidth="1.8" />
      <rect x="3" y="13" width="14" height="4" rx="0.8" fill="#a8683a" stroke="#3c2214" strokeWidth="1.2" />
    </svg>
  );
}

export function BagGlyph() {
  return (
    <svg viewBox="0 0 20 20" width={20} height={20} className="px-svg" aria-hidden="true">
      <path d="M7 6a3 3 0 0 1 6 0" fill="none" stroke="#472c1d" strokeWidth="1.8" />
      <path d="M4 7h12l1 9a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 16z" fill="#b77542" stroke="#3c2214" strokeWidth="1.4" strokeLinejoin="round" />
      <rect x="8.2" y="10" width="3.6" height="2.8" rx="0.6" fill="#f3cd63" stroke="#3c2214" strokeWidth="1" />
    </svg>
  );
}

export function SoundGlyph({ muted }: { muted: boolean }) {
  return (
    <svg viewBox="0 0 20 20" width={18} height={18} aria-hidden="true">
      <path d="M3 8h3.5L11 4.5v11L6.5 12H3z" fill="currentColor" />
      {muted ? (
        <path d="M13.5 7.5l4 5M17.5 7.5l-4 5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      ) : (
        <path d="M13.8 7.2a4 4 0 0 1 0 5.6M16 5a7 7 0 0 1 0 10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      )}
    </svg>
  );
}

export function CloseGlyph() {
  return (
    <svg viewBox="0 0 20 20" width={18} height={18} aria-hidden="true">
      <path d="M5.5 5.5l9 9M14.5 5.5l-9 9" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}
