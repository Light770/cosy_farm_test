export type CropId = 'turnip' | 'carrot' | 'beet' | 'wheat' | 'sunflower' | 'pumpkin';

export type ItemId = CropId | 'egg' | 'milk' | 'wool' | 'wood' | 'stone' | 'gold' | 'mushroom';

export type AnimalKind = 'chicken' | 'cow' | 'sheep';

export type Facing = 'down' | 'side' | 'up';

export type PlayerAction = 'idle' | 'walk' | 'run' | 'hoe' | 'axe' | 'pickaxe' | 'pickup';

export type InteractionMode = 'auto' | 'till';

export type SheetKind = 'market' | 'bag' | 'sleep' | null;

export type UpgradeId = 'hen-clover' | 'sheep-mochi' | 'cow-maple' | 'red-barn';

export interface CropDef {
  id: CropId;
  name: string;
  seedPrice: number;
  sellPrice: number;
  growSeconds: number;
  /** Left block starts at col 0; right block starts at col 4. Stages read right-to-left (3 -> 0). */
  sheetBaseCol: number;
  sheetRow: number;
  accent: string;
}

export interface ItemDef {
  id: ItemId;
  name: string;
  sellPrice: number;
  category: 'crop' | 'animal' | 'gather';
  accent: string;
}

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  description: string;
  coins: number;
  wood: number;
  stone: number;
  previewKind: AnimalKind | 'barn';
}

export interface PlotState {
  x: number;
  y: number;
  cropId: CropId | null;
  /** Growth progress in seconds (0 .. crop.growSeconds). */
  growth: number;
  /** Dew boosts growth 2× and guarantees +1 stage on sleep. */
  dewed: boolean;
}

export type PropKind = 'oak' | 'birch' | 'pine' | 'stump' | 'rock1' | 'rock2' | 'rock3' | 'mushroom-red' | 'mushroom-brown';

export interface WorldProp {
  id: string;
  kind: PropKind;
  /** Tile anchor (bottom-center rests near tile center-bottom). */
  tx: number;
  ty: number;
  hp: number;
  maxHp: number;
  /** Decorative forest rim props cannot be chopped so edges stay framed. */
  border?: boolean;
  /** Set when a tree was cut down so it can regrow after sleep. */
  originalTree?: 'oak' | 'birch' | 'pine';
  shakeTimer: number;
  flashTimer: number;
}

export interface AnimalEntity {
  id: string;
  name: string;
  kind: AnimalKind;
  variant: 0 | 1;
  /** World pixel position (feet center). */
  x: number;
  y: number;
  facing: Facing;
  flipX: boolean;
  behavior: 'idle' | 'walk' | 'eat' | 'sit';
  behaviorTimer: number;
  animTime: number;
  targetX: number;
  targetY: number;
  produceReady: boolean;
  produceTimer: number;
  petCooldown: number;
  hopTimer: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  kind: 'pixel' | 'ring' | 'heart' | 'sparkle' | 'droplet';
}

export interface FloatingLabel {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface TapMarker {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface SavedState {
  version: 1;
  day: number;
  /** Normalized daylight 0 (sunrise) -> 1 (cozy night/twilight). Pauses softly at twilight. */
  dayProgress: number;
  coins: number;
  selectedSeed: CropId;
  seeds: Record<CropId, number>;
  inventory: Record<ItemId, number>;
  plots: PlotState[];
  props: Array<Pick<WorldProp, 'id' | 'kind' | 'tx' | 'ty' | 'hp' | 'maxHp' | 'border' | 'originalTree'>>;
  animals: Array<Pick<AnimalEntity, 'id' | 'name' | 'kind' | 'variant' | 'x' | 'y' | 'produceReady' | 'produceTimer'>>;
  upgrades: UpgradeId[];
  wellUsedToday: boolean;
  muted: boolean;
  totalHarvested: number;
}

export interface HudSnapshot {
  ready: boolean;
  day: number;
  phaseLabel: 'Morning' | 'Midday' | 'Golden Hour' | 'Twilight';
  coins: number;
  wood: number;
  stone: number;
  selectedSeed: CropId;
  seeds: Record<CropId, number>;
  inventory: Record<ItemId, number>;
  bagCount: number;
  sellableValue: number;
  mode: InteractionMode;
  zoom: 2 | 3;
  muted: boolean;
  activeSheet: SheetKind;
  upgrades: UpgradeId[];
  hint: string | null;
  totalHarvested: number;
  sleepTransition: number;
}

