// Liste exhaustive des clés de sprites préchargées depuis public/game-assets/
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
  'structures/shop-blue',
  'structures/shop-plum',
  'structures/well',
  'structures/well-village',
  'village/house-wide-red',
  'village/house-gable-blue',
  'village/house-gable-plum',
  'village/house-hip-blue',
  'village/door',
  'village/mill-tower',
  'village/mill-sails',
  'village/cart-red',
  'village/lamp-both',
  'village/bench-front',
  'village/crate-produce',
  'village/crate-wood',
  'village/signpost',
  'village/barrel',
  'village/smoke-1',
  'village/smoke-2',
  'village/smoke-3',
  'village/smoke-4',
  'village/smoke-5',
  'village/smoke-6',
  'village/smoke-7',
  'village/smoke-8',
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
  'npcs/npc-1',
  'npcs/npc-2',
  'npcs/npc-3',
  'npcs/npc-4',
  'npcs/npc-5',
  'npcs/npc-6',
  'npcs/npc-7',
  'npcs/npc-8',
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

// Charge une image PNG de façon asynchrone
function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Échec du chargement du sprite : ${url}`));
    img.src = url;
  });
}

let cachedBank: Promise<SpriteBank> | null = null;

// Met en cache la banque d'images pour éviter tout rechargement en StrictMode
export function loadSpriteBank(): Promise<SpriteBank> {
  if (!cachedBank) {
    cachedBank = Promise.all(
      ASSET_KEYS.map(async (key) => [key, await loadImage(`./game-assets/${key}.png`)] as const),
    ).then((entries) => Object.fromEntries(entries) as SpriteBank);
  }
  return cachedBank;
}
