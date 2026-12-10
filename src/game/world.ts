import {
  ANIMAL_SPECS,
  createEmptyInventory,
  createEmptySeeds,
  TILE_SIZE,
  WORLD_COLS,
  WORLD_ROWS,
} from './catalog';
import type { AnimalEntity, PlotState, SavedState, UpgradeId, WorldProp } from './types';

// Limites du potager défrichable et du pâturage clôturé
export const GARDEN_BOUNDS = { minX: 6, maxX: 11, minY: 14, maxY: 17 };
export const PASTURE_BOUNDS = { minX: 3, maxX: 14, minY: 19, maxY: 24 };
export const PASTURE_GATE_XS = [7, 8];

// Passage nord reliant la ferme au village de Cloverbrook
export const FARM_NORTH_GATE_TILES = [
  { tx: 8, ty: 4 },
  { tx: 9, ty: 4 },
];
export const FARM_SIGNPOST_ANCHOR = { x: 10.4 * TILE_SIZE, y: 6.2 * TILE_SIZE };
export const FARM_FROM_VILLAGE_SPAWN = { x: 8.9 * TILE_SIZE, y: 6.1 * TILE_SIZE };

// Repères et empreintes de collision des bâtiments de la ferme
export const CABIN_ANCHOR = { x: 5.5 * TILE_SIZE, y: 9.2 * TILE_SIZE };
export const CABIN_DOOR_TILE = { tx: 5, ty: 9 };
export const CABIN_SOLID = [
  { tx: 3, ty: 6 }, { tx: 4, ty: 6 }, { tx: 5, ty: 6 }, { tx: 6, ty: 6 }, { tx: 7, ty: 6 },
  { tx: 3, ty: 7 }, { tx: 4, ty: 7 }, { tx: 5, ty: 7 }, { tx: 6, ty: 7 }, { tx: 7, ty: 7 },
  { tx: 3, ty: 8 }, { tx: 4, ty: 8 }, { tx: 5, ty: 8 }, { tx: 6, ty: 8 }, { tx: 7, ty: 8 },
];

export const SHOP_ANCHOR = { x: 12.2 * TILE_SIZE, y: 9.4 * TILE_SIZE };
export const SHOP_FRONT_TILE = { tx: 12, ty: 10 };
export const SHOP_SOLID = [
  { tx: 11, ty: 7 }, { tx: 12, ty: 7 }, { tx: 13, ty: 7 },
  { tx: 11, ty: 8 }, { tx: 12, ty: 8 }, { tx: 13, ty: 8 },
];

export const WELL_ANCHOR = { x: 14.3 * TILE_SIZE, y: 12.5 * TILE_SIZE };
export const WELL_SOLID = [
  { tx: 13, ty: 11 }, { tx: 14, ty: 11 },
  { tx: 13, ty: 12 }, { tx: 14, ty: 12 },
];

export const CAMPFIRE_TILE = { tx: 10, ty: 12 };

export const COOP_ANCHOR = { x: 4.9 * TILE_SIZE, y: 21.1 * TILE_SIZE };
export const COOP_SOLID = [
  { tx: 4, ty: 20 }, { tx: 5, ty: 20 },
];

export const BARN_ANCHOR = { x: 11.7 * TILE_SIZE, y: 23.0 * TILE_SIZE };
export const BARN_SOLID = [
  { tx: 9, ty: 20 }, { tx: 10, ty: 20 }, { tx: 11, ty: 20 }, { tx: 12, ty: 20 }, { tx: 13, ty: 20 },
  { tx: 9, ty: 21 }, { tx: 10, ty: 21 }, { tx: 11, ty: 21 }, { tx: 12, ty: 21 }, { tx: 13, ty: 21 },
  { tx: 9, ty: 22 }, { tx: 10, ty: 22 }, { tx: 11, ty: 22 }, { tx: 12, ty: 22 }, { tx: 13, ty: 22 },
];

export const POND_TILES = buildRectSet(2, 11, 4, 13);

// Réseau de sentiers en terre battue de la ferme (incluant la sortie nord vers le village)
export const DIRT_PATH_TILES = (() => {
  const set = new Set<string>();
  const add = (x: number, y: number) => set.add(`${x},${y}`);
  // Sentier vers le village entre le chalet et l'étal de Mara
  for (let y = 0; y <= 8; y++) {
    add(8, y);
    add(9, y);
  }
  // Esplanade devant le chalet et l'étal
  for (let x = 4; x <= 13; x++) {
    add(x, 9);
    add(x, 10);
  }
  // Allée centrale vers le feu de camp et l'entrée du potager
  for (let y = 10; y <= 13; y++) {
    add(7, y);
    add(8, y);
  }
  // Placette conviviale autour du feu de camp
  for (let x = 9; x <= 11; x++) {
    add(x, 11);
    add(x, 12);
  }
  add(12, 12);
  // Passage du potager vers la barrière du pâturage
  add(7, 18);
  add(8, 18);
  add(7, 19);
  add(8, 19);
  return set;
})();

export interface FencePiece {
  tx: number;
  ty: number;
  kind: 'top' | 'bottom' | 'left' | 'right';
}

export const PASTURE_FENCES: FencePiece[] = (() => {
  const list: FencePiece[] = [];
  const { minX, maxX, minY, maxY } = PASTURE_BOUNDS;
  for (let x = minX; x <= maxX; x++) {
    if (!PASTURE_GATE_XS.includes(x)) {
      list.push({ tx: x, ty: minY, kind: 'top' });
    }
    list.push({ tx: x, ty: maxY, kind: 'bottom' });
  }
  for (let y = minY + 1; y < maxY; y++) {
    list.push({ tx: minX, ty: y, kind: 'left' });
    list.push({ tx: maxX, ty: y, kind: 'right' });
  }
  return list;
})();

export const PASTURE_PROPS = [
  { key: 'props/hay-wide' as const, tx: 11.2, ty: 20.1, hideWhenBarn: true },
  { key: 'props/trough' as const, tx: 12.7, ty: 20.6, hideWhenBarn: true },
  { key: 'props/hay-square' as const, tx: 6.2, ty: 20.4, hideWhenBarn: false },
];

export const BUSH_DECOS = [
  { x: 2.3 * TILE_SIZE, y: 9.7 * TILE_SIZE },
  { x: 10.6 * TILE_SIZE, y: 8.3 * TILE_SIZE },
  { x: 14.9 * TILE_SIZE, y: 9.7 * TILE_SIZE },
  { x: 5.2 * TILE_SIZE, y: 13.7 * TILE_SIZE },
  { x: 12.7 * TILE_SIZE, y: 13.6 * TILE_SIZE },
  { x: 2.1 * TILE_SIZE, y: 19.3 * TILE_SIZE },
  { x: 15.6 * TILE_SIZE, y: 19.4 * TILE_SIZE },
];

export interface GroundDeco {
  tx: number;
  ty: number;
  /** Cellule source 16x16 dans tiles/meadow.png */
  sc: number;
  sr: number;
}

export const GROUND_DECOS: GroundDeco[] = [
  { tx: 7, ty: 5, sc: 2, sr: 0 },
  { tx: 10, ty: 7, sc: 1, sr: 0 },
  { tx: 2, ty: 8, sc: 1, sr: 0 },
  { tx: 6, ty: 12, sc: 2, sr: 0 },
  { tx: 5, ty: 11, sc: 5, sr: 5 },
  { tx: 12, ty: 13, sc: 4, sr: 0 },
  { tx: 5, ty: 16, sc: 3, sr: 0 },
  { tx: 5, ty: 17, sc: 1, sr: 0 },
  { tx: 12, ty: 15, sc: 2, sr: 0 },
  { tx: 12, ty: 17, sc: 5, sr: 5 },
  { tx: 4, ty: 18, sc: 4, sr: 0 },
  { tx: 10, ty: 18, sc: 3, sr: 0 },
  { tx: 11, ty: 18, sc: 1, sr: 0 },
  { tx: 6, ty: 22, sc: 2, sr: 0 },
  { tx: 9, ty: 23, sc: 4, sr: 0 },
  { tx: 12, ty: 22, sc: 3, sr: 0 },
  // Nénuphars et roseau au bord de la mare
  { tx: 2, ty: 12, sc: 5, sr: 2 },
  { tx: 4, ty: 11, sc: 5, sr: 4 },
  { tx: 3, ty: 13, sc: 5, sr: 3 },
  // Petits galets près de la zone rocheuse et du chemin
  { tx: 14, ty: 13, sc: 4, sr: 1 },
  { tx: 13, ty: 16, sc: 4, sr: 2 },
  { tx: 6, ty: 10, sc: 4, sr: 1 },
  { tx: 8, ty: 6, sc: 4, sr: 2 },
];

export function buildRectSet(x0: number, y0: number, x1: number, y1: number): Set<string> {
  const s = new Set<string>();
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      s.add(`${x},${y}`);
    }
  }
  return s;
}

export function tileKey(tx: number, ty: number): string {
  return `${tx},${ty}`;
}

export function isInsideGarden(tx: number, ty: number): boolean {
  return (
    tx >= GARDEN_BOUNDS.minX &&
    tx <= GARDEN_BOUNDS.maxX &&
    ty >= GARDEN_BOUNDS.minY &&
    ty <= GARDEN_BOUNDS.maxY
  );
}

/** Génère la couronne d'arbres décoratifs qui encadre la ferme en laissant le chemin nord ouvert. */
export function createBorderTrees(): WorldProp[] {
  const layout: Array<{ kind: 'oak' | 'birch' | 'pine'; tx: number; ty: number }> = [
    // Lisière nord (ouverte aux colonnes 8..9 pour mener au village)
    { kind: 'pine', tx: 1, ty: 3 },
    { kind: 'oak', tx: 3, ty: 4 },
    { kind: 'birch', tx: 5, ty: 3 },
    { kind: 'pine', tx: 6, ty: 4 },
    { kind: 'birch', tx: 11, ty: 4 },
    { kind: 'pine', tx: 13, ty: 3 },
    { kind: 'oak', tx: 15, ty: 4 },
    { kind: 'pine', tx: 16, ty: 3 },
    // Lisière ouest
    { kind: 'oak', tx: 0, ty: 6 },
    { kind: 'pine', tx: 1, ty: 8 },
    { kind: 'birch', tx: 0, ty: 11 },
    { kind: 'pine', tx: 0, ty: 14 },
    { kind: 'oak', tx: 0, ty: 18 },
    { kind: 'birch', tx: 1, ty: 21 },
    { kind: 'pine', tx: 0, ty: 24 },
    // Lisière est
    { kind: 'birch', tx: 16, ty: 6 },
    { kind: 'oak', tx: 17, ty: 9 },
    { kind: 'pine', tx: 17, ty: 12 },
    { kind: 'birch', tx: 17, ty: 15 },
    { kind: 'oak', tx: 17, ty: 18 },
    { kind: 'pine', tx: 16, ty: 21 },
    { kind: 'oak', tx: 17, ty: 24 },
    // Lisière sud
    { kind: 'pine', tx: 2, ty: 26 },
    { kind: 'oak', tx: 5, ty: 26 },
    { kind: 'birch', tx: 8, ty: 26 },
    { kind: 'oak', tx: 11, ty: 26 },
    { kind: 'pine', tx: 14, ty: 26 },
    { kind: 'birch', tx: 16, ty: 26 },
  ];
  return layout.map((item, i) => ({
    id: `border-${i}`,
    kind: item.kind,
    tx: item.tx,
    ty: item.ty,
    hp: 99,
    maxHp: 99,
    border: true,
    shakeTimer: 0,
    flashTimer: 0,
  }));
}

export const INITIAL_HARVESTABLE_PROPS: Array<Pick<WorldProp, 'id' | 'kind' | 'tx' | 'ty' | 'maxHp'>> = [
  { id: 'tree-w1', kind: 'oak', tx: 3, ty: 15, maxHp: 3 },
  { id: 'tree-w2', kind: 'birch', tx: 2, ty: 17, maxHp: 3 },
  { id: 'tree-e1', kind: 'pine', tx: 15, ty: 14, maxHp: 3 },
  { id: 'tree-e2', kind: 'oak', tx: 15, ty: 17, maxHp: 3 },
  { id: 'rock-e1', kind: 'rock1', tx: 13, ty: 14, maxHp: 3 },
  { id: 'rock-e2', kind: 'rock2', tx: 14, ty: 16, maxHp: 3 },
  { id: 'rock-e3', kind: 'rock3', tx: 13, ty: 18, maxHp: 3 },
  { id: 'mush-1', kind: 'mushroom-red', tx: 4, ty: 16, maxHp: 1 },
  { id: 'mush-2', kind: 'mushroom-brown', tx: 14, ty: 8, maxHp: 1 },
];

export function createAnimal(
  id: string,
  name: string,
  kind: AnimalEntity['kind'],
  variant: 0 | 1,
  tx: number,
  ty: number,
  produceReady: boolean,
): AnimalEntity {
  const x = (tx + 0.5) * TILE_SIZE;
  const y = (ty + 0.5) * TILE_SIZE;
  return {
    id,
    name,
    kind,
    variant,
    x,
    y,
    facing: 'down',
    flipX: false,
    behavior: 'idle',
    behaviorTimer: 1 + Math.random() * 2,
    animTime: Math.random() * 4,
    targetX: x,
    targetY: y,
    produceReady,
    produceTimer: produceReady ? 0 : ANIMAL_SPECS[kind].produceSeconds * 0.6,
    petCooldown: 0,
    hopTimer: 0,
  };
}

/** Crée une nouvelle partie prête à jouer avec des navets mûrs et des animaux actifs. */
export function createInitialSave(): SavedState {
  const seeds = createEmptySeeds();
  seeds.turnip = 5;
  seeds.carrot = 3;

  const plots: PlotState[] = [
    // Navets mûrs récoltables dès la première touche
    { x: 6, y: 14, cropId: 'turnip', growth: 14, dewed: false },
    { x: 7, y: 14, cropId: 'turnip', growth: 14, dewed: false },
    { x: 8, y: 14, cropId: 'turnip', growth: 14, dewed: false },
    // Carottes en cours de croissance
    { x: 9, y: 14, cropId: 'carrot', growth: 13, dewed: true },
    { x: 10, y: 14, cropId: 'carrot', growth: 10, dewed: true },
    { x: 11, y: 14, cropId: 'carrot', growth: 7, dewed: false },
    // Jeunes pousses de tournesol
    { x: 6, y: 15, cropId: 'sunflower', growth: 12, dewed: true },
    { x: 7, y: 15, cropId: 'sunflower', growth: 4, dewed: false },
    // Parcelles labourées vides prêtes à être semées
    { x: 8, y: 15, cropId: null, growth: 0, dewed: false },
    { x: 9, y: 15, cropId: null, growth: 0, dewed: false },
    { x: 10, y: 15, cropId: null, growth: 0, dewed: false },
    { x: 11, y: 15, cropId: null, growth: 0, dewed: false },
  ];

  const pip = createAnimal('animal-pip', 'Pip', 'chicken', 0, 5.5, 22, true);
  const buttercup = createAnimal('animal-buttercup', 'Buttercup', 'cow', 0, 10, 22, true);

  return {
    version: 1,
    day: 1,
    dayProgress: 0.14,
    zone: 'homestead',
    coins: 40,
    selectedSeed: 'turnip',
    seeds,
    inventory: createEmptyInventory(),
    plots,
    props: INITIAL_HARVESTABLE_PROPS.map((p) => ({ ...p, hp: p.maxHp })),
    animals: [pip, buttercup].map((a) => ({
      id: a.id,
      name: a.name,
      kind: a.kind,
      variant: a.variant,
      x: a.x,
      y: a.y,
      produceReady: a.produceReady,
      produceTimer: a.produceTimer,
    })),
    upgrades: [],
    wellUsedToday: false,
    muted: false,
    totalHarvested: 0,
    npcHearts: {},
    npcTalkedToday: [],
    npcGiftedToday: [],
  };
}

/** Construit l'ensemble des tuiles bloquantes statiques de la ferme. */
export function buildStaticSolidSet(upgrades: UpgradeId[]): Set<string> {
  const s = new Set<string>();
  // Bordures boisées (avec ouverture nord sur colonnes 8 et 9 vers le village)
  for (let x = 0; x < WORLD_COLS; x++) {
    for (let y = 0; y <= 4; y++) {
      if ((x === 8 || x === 9) && y === 4) continue;
      s.add(tileKey(x, y));
    }
    for (let y = WORLD_ROWS - 2; y < WORLD_ROWS; y++) s.add(tileKey(x, y));
  }
  for (let y = 0; y < WORLD_ROWS; y++) {
    s.add(tileKey(0, y));
    s.add(tileKey(1, y));
    s.add(tileKey(WORLD_COLS - 2, y));
    s.add(tileKey(WORLD_COLS - 1, y));
  }
  s.add(tileKey(10, 5));
  for (const pt of CABIN_SOLID) s.add(tileKey(pt.tx, pt.ty));
  for (const pt of SHOP_SOLID) s.add(tileKey(pt.tx, pt.ty));
  for (const pt of WELL_SOLID) s.add(tileKey(pt.tx, pt.ty));
  for (const pt of COOP_SOLID) s.add(tileKey(pt.tx, pt.ty));
  s.add(tileKey(CAMPFIRE_TILE.tx, CAMPFIRE_TILE.ty));
  for (const key of POND_TILES) s.add(key);
  for (const f of PASTURE_FENCES) s.add(tileKey(f.tx, f.ty));
  if (upgrades.includes('red-barn')) {
    for (const pt of BARN_SOLID) s.add(tileKey(pt.tx, pt.ty));
  } else {
    s.add(tileKey(11, 20));
    s.add(tileKey(12, 20));
    s.add(tileKey(13, 20));
  }
  return s;
}

/** Détermine si une case de la ferme peut être labourée à la houe. */
export function canTillTile(tx: number, ty: number, staticSolids: Set<string>, props: WorldProp[]): boolean {
  if (tx < 2 || ty < 6 || tx >= WORLD_COLS - 2 || ty >= PASTURE_BOUNDS.minY) return false;
  const key = tileKey(tx, ty);
  if (staticSolids.has(key) || DIRT_PATH_TILES.has(key)) return false;
  if (props.some((p) => p.tx === tx && p.ty === ty)) return false;
  return true;
}

/** Retourne l'aire de déplacement libre des animaux dans le pâturage. */
export function getAnimalWanderBounds(hasBarn: boolean) {
  return {
    minX: (PASTURE_BOUNDS.minX + 1.1) * TILE_SIZE,
    maxX: (hasBarn ? 8.3 : PASTURE_BOUNDS.maxX - 0.7) * TILE_SIZE,
    minY: (PASTURE_BOUNDS.minY + 2.2) * TILE_SIZE,
    maxY: (PASTURE_BOUNDS.maxY - 0.5) * TILE_SIZE,
  };
}
