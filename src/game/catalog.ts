import type { AnimalKind, CropDef, CropId, ItemDef, ItemId, UpgradeDef } from './types';

export const TILE_SIZE = 16;
export const WORLD_COLS = 18;
export const WORLD_ROWS = 27;
export const WORLD_WIDTH = WORLD_COLS * TILE_SIZE;
export const WORLD_HEIGHT = WORLD_ROWS * TILE_SIZE;

/** Dans les planches 59x49 du joueur et des PNJ, les pieds reposent exactement sur (29, 35). */
export const CHAR_FRAME_W = 59;
export const CHAR_FRAME_H = 49;
export const CHAR_ANCHOR_X = 29;
export const CHAR_ANCHOR_Y = 35;

/** Séquences vérifiées évitant la frame d'index 1 coupée sur Hoe/Down.png. */
export const PLAYER_ACTION_FRAMES = {
  idle: { down: [0, 1, 2, 3], side: [0, 1, 2, 3], up: [0, 1, 2, 3] },
  walk: { down: [0, 1, 2, 3], side: [0, 1, 2, 3], up: [0, 1, 2, 3] },
  run: { down: [0, 1, 2, 3, 4, 5], side: [0, 1, 2, 3, 4, 5], up: [0, 1, 2, 3, 4, 5] },
  hoe: { down: [0, 2, 3, 4, 5, 6], side: [0, 1, 2, 3, 4, 5], up: [0, 1, 2, 3, 4, 5] },
  axe: { down: [0, 1, 2, 3, 4, 5], side: [0, 1, 2, 3, 4, 5], up: [0, 1, 2, 3, 4, 5] },
  pickaxe: { down: [0, 1, 2, 3, 4, 5], side: [0, 1, 2, 3, 4, 5], up: [0, 1, 2, 3, 4, 5] },
  pickup: { down: [0, 1, 2], side: [0, 1, 2], up: [0, 1, 2] },
} as const;

export interface AnimalSheetSpec {
  frameW: number;
  /** Les planches des vaches font 462x432 (16 lignes de 27px), malgré le nom d'origine « 33x26 ». */
  frameH: number;
  anchorY: number;
  walkFrames: { side: number; down: number; up: number };
  eatFrames: { side: number; down: number; up: number };
  produceItem: 'egg' | 'milk' | 'wool';
  produceSeconds: number;
}

export const ANIMAL_SPECS: Record<AnimalKind, AnimalSheetSpec> = {
  chicken: {
    frameW: 33,
    frameH: 26,
    anchorY: 21,
    walkFrames: { side: 5, down: 6, up: 6 },
    eatFrames: { side: 9, down: 9, up: 9 },
    produceItem: 'egg',
    produceSeconds: 32,
  },
  cow: {
    frameW: 33,
    frameH: 27,
    anchorY: 24,
    walkFrames: { side: 6, down: 6, up: 6 },
    eatFrames: { side: 14, down: 14, up: 14 },
    produceItem: 'milk',
    produceSeconds: 46,
  },
  sheep: {
    frameW: 33,
    frameH: 26,
    anchorY: 22,
    walkFrames: { side: 6, down: 6, up: 6 },
    eatFrames: { side: 14, down: 14, up: 15 },
    produceItem: 'wool',
    produceSeconds: 52,
  },
};

export const CROPS: CropDef[] = [
  { id: 'turnip', name: 'Turnip', seedPrice: 10, sellPrice: 18, growSeconds: 14, sheetBaseCol: 0, sheetRow: 0, accent: '#f3ead3' },
  { id: 'carrot', name: 'Carrot', seedPrice: 15, sellPrice: 28, growSeconds: 20, sheetBaseCol: 0, sheetRow: 6, accent: '#e87f35' },
  { id: 'beet', name: 'Beet', seedPrice: 22, sellPrice: 42, growSeconds: 26, sheetBaseCol: 0, sheetRow: 5, accent: '#9a4d8f' },
  { id: 'wheat', name: 'Wheat', seedPrice: 28, sellPrice: 54, growSeconds: 30, sheetBaseCol: 0, sheetRow: 2, accent: '#e4b84d' },
  { id: 'sunflower', name: 'Sunflower', seedPrice: 38, sellPrice: 76, growSeconds: 38, sheetBaseCol: 4, sheetRow: 1, accent: '#f1be48' },
  { id: 'pumpkin', name: 'Pumpkin', seedPrice: 55, sellPrice: 112, growSeconds: 48, sheetBaseCol: 0, sheetRow: 1, accent: '#de6b2c' },
];

export const CROP_BY_ID: Record<CropId, CropDef> = Object.fromEntries(
  CROPS.map((crop) => [crop.id, crop]),
) as Record<CropId, CropDef>;

export const ITEMS: ItemDef[] = [
  ...CROPS.map((c) => ({
    id: c.id as ItemId,
    name: c.name,
    sellPrice: c.sellPrice,
    category: 'crop' as const,
    accent: c.accent,
  })),
  { id: 'egg', name: 'Warm Egg', sellPrice: 24, category: 'animal', accent: '#f8eed6' },
  { id: 'milk', name: 'Fresh Milk', sellPrice: 38, category: 'animal', accent: '#eef5f8' },
  { id: 'wool', name: 'Soft Wool', sellPrice: 48, category: 'animal', accent: '#e7e4dc' },
  { id: 'mushroom', name: 'Meadow Cap', sellPrice: 20, category: 'gather', accent: '#d2563d' },
  { id: 'wood', name: 'Oak Wood', sellPrice: 6, category: 'gather', accent: '#a86b3e' },
  { id: 'stone', name: 'Field Stone', sellPrice: 8, category: 'gather', accent: '#8e96a1' },
  { id: 'gold', name: 'Gold Nugget', sellPrice: 45, category: 'gather', accent: '#f2c144' },
];

export const ITEM_BY_ID: Record<ItemId, ItemDef> = Object.fromEntries(
  ITEMS.map((item) => [item.id, item]),
) as Record<ItemId, ItemDef>;

export const UPGRADES: UpgradeDef[] = [
  {
    id: 'hen-clover',
    name: 'Adopt Clover',
    description: 'A second lively hen lays warm eggs by the coop.',
    coins: 45,
    wood: 4,
    stone: 0,
    previewKind: 'chicken',
  },
  {
    id: 'sheep-mochi',
    name: 'Adopt Mochi',
    description: 'A fluffy pasture sheep that yields soft wool.',
    coins: 75,
    wood: 6,
    stone: 2,
    previewKind: 'sheep',
  },
  {
    id: 'cow-maple',
    name: 'Adopt Maple',
    description: 'A chestnut companion cow for twice the milk.',
    coins: 95,
    wood: 6,
    stone: 4,
    previewKind: 'cow',
  },
  {
    id: 'red-barn',
    name: 'Raise the Red Barn',
    description: 'Build a weathered timber barn in the sunny east pasture.',
    coins: 120,
    wood: 10,
    stone: 8,
    previewKind: 'barn',
  },
];

export function isCropId(id: ItemId): id is CropId {
  return id in CROP_BY_ID;
}

export function createEmptySeeds(): Record<CropId, number> {
  return { turnip: 0, carrot: 0, beet: 0, wheat: 0, sunflower: 0, pumpkin: 0 };
}

export function createEmptyInventory(): Record<ItemId, number> {
  return {
    turnip: 0,
    carrot: 0,
    beet: 0,
    wheat: 0,
    sunflower: 0,
    pumpkin: 0,
    egg: 0,
    milk: 0,
    wool: 0,
    mushroom: 0,
    wood: 0,
    stone: 0,
    gold: 0,
  };
}

/** Renvoie le rectangle source d'une culture dans farm/crops.png (128x160). */
export function getCropSourceRect(cropId: CropId, stage: 0 | 1 | 2 | 3) {
  const def = CROP_BY_ID[cropId];
  // Les stades sont dessinés de droite à gauche : col+3 correspond à la pousse, col+0 au plant mûr.
  const col = def.sheetBaseCol + (3 - stage);
  return { sx: col * 16, sy: def.sheetRow * 16, sw: 16, sh: 16 };
}
