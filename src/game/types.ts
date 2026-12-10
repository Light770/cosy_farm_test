export type ZoneId = 'homestead' | 'village';

export type CropId = 'turnip' | 'carrot' | 'beet' | 'wheat' | 'sunflower' | 'pumpkin';

export type ItemId = CropId | 'egg' | 'milk' | 'wool' | 'wood' | 'stone' | 'gold' | 'mushroom';

export type AnimalKind = 'chicken' | 'cow' | 'sheep';

export type Facing = 'down' | 'side' | 'up';

export type PlayerAction = 'idle' | 'walk' | 'run' | 'hoe' | 'axe' | 'pickaxe' | 'pickup';

export type InteractionMode = 'auto' | 'till';

export type SheetKind = 'market' | 'bag' | 'sleep' | 'npc' | null;

export type UpgradeId = 'hen-clover' | 'sheep-mochi' | 'cow-maple' | 'red-barn';

export type NpcId = 'toma' | 'soren' | 'clara' | 'bram' | 'rowan' | 'alder' | 'mabel';

export type NpcSpriteKey =
  | 'npcs/npc-1'
  | 'npcs/npc-2'
  | 'npcs/npc-3'
  | 'npcs/npc-4'
  | 'npcs/npc-5'
  | 'npcs/npc-6'
  | 'npcs/npc-7'
  | 'npcs/npc-8';

export type DayPhase = 'Morning' | 'Midday' | 'Golden Hour' | 'Twilight';

export interface CropDef {
  id: CropId;
  name: string;
  seedPrice: number;
  sellPrice: number;
  growSeconds: number;
  /** Bloc gauche à partir de la colonne 0, bloc droit à partir de la colonne 4. Les stades se lisent de droite à gauche (3 -> 0). */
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
  /** Avancement de la pousse en secondes (de 0 à crop.growSeconds). */
  growth: number;
  /** La rosée double la vitesse de croissance et accélère fortement la nuit. */
  dewed: boolean;
}

export type PropKind =
  | 'oak'
  | 'birch'
  | 'pine'
  | 'stump'
  | 'rock1'
  | 'rock2'
  | 'rock3'
  | 'mushroom-red'
  | 'mushroom-brown';

export interface WorldProp {
  id: string;
  kind: PropKind;
  /** Coordonnée de tuile d'ancrage (le bas centré repose près du bas de la tuile). */
  tx: number;
  ty: number;
  hp: number;
  maxHp: number;
  /** Les arbres de bordure ne peuvent pas être coupés pour conserver le cadre forestier. */
  border?: boolean;
  /** Essence d'origine mémorisée sur une souche pour la repousse du lendemain. */
  originalTree?: 'oak' | 'birch' | 'pine';
  shakeTimer: number;
  flashTimer: number;
}

export interface AnimalEntity {
  id: string;
  name: string;
  kind: AnimalKind;
  variant: 0 | 1;
  /** Position en pixels monde (centre des pattes). */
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

export interface NpcDef {
  id: NpcId;
  name: string;
  role: string;
  spriteKey: NpcSpriteKey;
  /** Indique si la frame 0 d'attente de profil contient un artefact (cas de NPCs/3.png). */
  skipFirstSideIdle?: boolean;
  /** Permet d'ouvrir directement le marché coopératif depuis la carte de dialogue. */
  opensMarket?: boolean;
  favoriteItem: ItemId;
  accent: string;
  spawnTx: number;
  spawnTy: number;
  /** Zone de promenade calme en coordonnées de tuiles. */
  wander: { minTx: number; maxTx: number; minTy: number; maxTy: number };
  greetings: Record<DayPhase, string>;
  lines: string[];
  giftThanks: string;
  favoriteThanks: string;
}

export interface NpcEntity {
  id: NpcId;
  /** Position en pixels monde (centre des pieds). */
  x: number;
  y: number;
  facing: Facing;
  flipX: boolean;
  behavior: 'idle' | 'walk';
  behaviorTimer: number;
  animTime: number;
  targetX: number;
  targetY: number;
  hopTimer: number;
}

export interface ActiveNpcDialogue {
  id: NpcId;
  name: string;
  role: string;
  spriteKey: NpcSpriteKey;
  accent: string;
  hearts: number;
  favoriteName: string;
  text: string;
  opensMarket: boolean;
  giftedToday: boolean;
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
  /** Progression lumineuse de 0 (aube) à 1 (crépuscule paisible). */
  dayProgress: number;
  zone?: ZoneId;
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
  /** Niveau d'amitié (0 à 5 cœurs) conservé pour chaque PNJ du village. */
  npcHearts?: Partial<Record<NpcId, number>>;
  npcTalkedToday?: NpcId[];
  npcGiftedToday?: NpcId[];
}

export interface HudSnapshot {
  ready: boolean;
  zone: ZoneId;
  zoneTitle: string;
  day: number;
  phaseLabel: DayPhase;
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
  activeNpc: ActiveNpcDialogue | null;
  unmetTodayCount: number;
  upgrades: UpgradeId[];
  hint: string | null;
  totalHarvested: number;
  sleepTransition: number;
}
