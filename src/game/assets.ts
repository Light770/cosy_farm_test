const ASSET_KEYS = [
  'tiles/meadow',
  'tiles/fence',
  'tiles/water-dot-1',
  'tiles/water-dot-2',
  'tiles/water-dot-3',
  'tiles/water-dot-4',
  'tiles/water-dot-5',
  'farm/crops',
  'structures/cabin',
  'structures/barn',
  'structures/coop',
  'structures/shop',
  'structures/well',
  'props/campfire',
  'props/fire-1',
  'props/fire-2',
  'props/fire-3',
  'props/fire-4',
  'props/fire-5',
  'props/smoke-1',
  'props/smoke-2',
  'props/smoke-3',
  'props/smoke-4',
  'props/smoke-5',
  'props/smoke-6',
  'props/smoke-7',
  'props/smoke-8',
  'props/hay-wide',
  'props/hay-square',
  'props/trough',
  'props/tree-oak',
  'props/tree-birch',
  'props/tree-pine',
  'props/bush',
  'props/stump',
  'props/rock-1',
  'props/rock-2',
  'props/rock-3',
  'props/ore-gold',
  'npcs/shopkeeper',
  'animals/chicken',
  'animals/cow',
  'animals/cow-alt',
  'animals/sheep',
  'player/idle-down',
  'player/idle-side',
  'player/idle-up',
  'player/walk-down',
  'player/walk-side',
  'player/walk-up',
  'player/run-down',
  'player/run-side',
  'player/run-up',
  'player/hoe-down',
  'player/hoe-side',
  'player/hoe-up',
  'player/axe-down',
  'player/axe-side',
  'player/axe-up',
  'player/pickaxe-down',
  'player/pickaxe-side',
  'player/pickaxe-up',
  'player/pickup-down',
  'player/pickup-side',
  'player/pickup-up',
] as const;

export type AssetKey = (typeof ASSET_KEYS)[number];
export type SpriteBank = Record<AssetKey, HTMLImageElement>;

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load sprite: ${url}`));
    img.src = url;
  });
}

let cachedBank: Promise<SpriteBank> | null = null;

export function loadSpriteBank(): Promise<SpriteBank> {
  if (!cachedBank) {
    cachedBank = Promise.all(
      ASSET_KEYS.map(async (key) => [key, await loadImage(`./game-assets/${key}.png`)] as const),
    ).then((entries) => Object.fromEntries(entries) as SpriteBank);
  }
  return cachedBank;
}

