import type { AssetKey } from './assets';
import { TILE_SIZE } from './catalog';
import type { NpcDef, NpcEntity, NpcId, WorldProp } from './types';
import { buildRectSet, type GroundDeco, tileKey } from './world';

// Dimensions complètes de la carte du village (Cloverbrook Square)
export const VILLAGE_COLS = 24;
export const VILLAGE_ROWS = 28;
export const VILLAGE_WIDTH = VILLAGE_COLS * TILE_SIZE;
export const VILLAGE_HEIGHT = VILLAGE_ROWS * TILE_SIZE;

// Passage sud ramenant le joueur vers la ferme
export const VILLAGE_SOUTH_GATE_TILES = [
  { tx: 11, ty: 25 },
  { tx: 12, ty: 25 },
];
export const VILLAGE_ENTRY_SPAWN = { x: 11.9 * TILE_SIZE, y: 23.2 * TILE_SIZE };
export const VILLAGE_SIGNPOST_ANCHOR = { x: 13.9 * TILE_SIZE, y: 24.4 * TILE_SIZE };

// Repères principaux du village
export const VILLAGE_MILL_ANCHOR = { x: 12.2 * TILE_SIZE, y: 9.6 * TILE_SIZE };
export const VILLAGE_WELL_ANCHOR = { x: 12.0 * TILE_SIZE, y: 15.6 * TILE_SIZE };
export const VILLAGE_WELL_SOLID = [
  { tx: 11, ty: 13 }, { tx: 12, ty: 13 },
  { tx: 11, ty: 14 }, { tx: 12, ty: 14 },
];
export const VILLAGE_SHOP_BLUE_ANCHOR = { x: 4.3 * TILE_SIZE, y: 14.5 * TILE_SIZE };
export const VILLAGE_SHOP_BLUE_FRONT = { tx: 4, ty: 15 };
export const VILLAGE_SHOP_PLUM_ANCHOR = { x: 19.4 * TILE_SIZE, y: 14.5 * TILE_SIZE };
export const VILLAGE_CART_RED_ANCHOR = { x: 4.6 * TILE_SIZE, y: 18.2 * TILE_SIZE };
export const VILLAGE_POND_ORIGIN = { tx: 17, ty: 16 };
export const VILLAGE_POND_TILES = buildRectSet(17, 16, 19, 18);

export interface VillageHouseSpec {
  id: string;
  key: 'village/house-wide-red' | 'village/house-gable-blue' | 'village/house-gable-plum' | 'village/house-hip-blue';
  /** Point d'ancrage au sol centré horizontalement (en pixels monde). */
  x: number;
  y: number;
  /** Décalage mesuré pour coller village/door.png (29x19) contre la façade beige. */
  doorOffsetX: number;
  doorOffsetY: number;
  /** Centre supérieur de la cheminée pour la fumée animée. */
  chimneyOffsetX: number;
  chimneyOffsetY: number;
  /** Fenêtres illuminées en doré à la tombée du crépuscule. */
  glowWindows: Array<{ x: number; y: number; w: number; h: number }>;
  /** Phase de fumée décalée pour varier le mouvement entre les toits. */
  smokePhase: number;
}

// Quatre chaumières aux toits variés entourant le moulin et la grand-place
export const VILLAGE_HOUSES: VillageHouseSpec[] = [
  {
    id: 'house-toma',
    key: 'village/house-wide-red',
    x: 5.3 * TILE_SIZE,
    y: 10.2 * TILE_SIZE,
    doorOffsetX: 28,
    doorOffsetY: 64,
    chimneyOffsetX: 22,
    chimneyOffsetY: 9,
    glowWindows: [
      { x: 36, y: 48, w: 14, h: 8 },
      { x: 83, y: 69, w: 12, h: 7 },
    ],
    smokePhase: 0,
  },
  {
    id: 'house-clara',
    key: 'village/house-gable-plum',
    x: 18.7 * TILE_SIZE,
    y: 10.2 * TILE_SIZE,
    doorOffsetX: 28,
    doorOffsetY: 64,
    chimneyOffsetX: 22,
    chimneyOffsetY: 9,
    glowWindows: [{ x: 36, y: 47, w: 14, h: 8 }],
    smokePhase: 2.3,
  },
  {
    id: 'house-mabel',
    key: 'village/house-gable-blue',
    x: 5.6 * TILE_SIZE,
    y: 24.6 * TILE_SIZE,
    doorOffsetX: 28,
    doorOffsetY: 64,
    chimneyOffsetX: 22,
    chimneyOffsetY: 9,
    glowWindows: [{ x: 36, y: 47, w: 14, h: 8 }],
    smokePhase: 4.1,
  },
  {
    id: 'house-alder',
    key: 'village/house-hip-blue',
    x: 18.6 * TILE_SIZE,
    y: 25.0 * TILE_SIZE,
    doorOffsetX: 26,
    doorOffsetY: 53,
    chimneyOffsetX: 25,
    chimneyOffsetY: 1,
    glowWindows: [{ x: 35, y: 42, w: 11, h: 10 }],
    smokePhase: 5.7,
  },
];

// Lampadaires doubles en bois (émettent un halo chaleureux dès l'heure dorée)
export const VILLAGE_LAMPS = [
  { x: 8.2 * TILE_SIZE, y: 12.9 * TILE_SIZE, tx: 7, ty: 12 },
  { x: 15.8 * TILE_SIZE, y: 12.9 * TILE_SIZE, tx: 15, ty: 12 },
  { x: 9.7 * TILE_SIZE, y: 22.8 * TILE_SIZE, tx: 9, ty: 22 },
  { x: 14.3 * TILE_SIZE, y: 22.8 * TILE_SIZE, tx: 14, ty: 22 },
];

// Bancs de la grand-place
export const VILLAGE_BENCHES = [
  { x: 9.3 * TILE_SIZE, y: 17.6 * TILE_SIZE },
  { x: 14.7 * TILE_SIZE, y: 17.6 * TILE_SIZE },
];

// Caisses garnies et tonneaux d'eau de pluie donnant vie aux étals et façades
export const VILLAGE_PROPS: Array<{ key: AssetKey; x: number; y: number }> = [
  { key: 'village/crate-produce', x: 6.1 * TILE_SIZE, y: 14.5 * TILE_SIZE },
  { key: 'village/crate-wood', x: 2.8 * TILE_SIZE, y: 15.1 * TILE_SIZE },
  { key: 'village/crate-produce', x: 17.5 * TILE_SIZE, y: 14.5 * TILE_SIZE },
  { key: 'village/barrel', x: 21.1 * TILE_SIZE, y: 14.6 * TILE_SIZE },
  { key: 'village/barrel', x: 9.1 * TILE_SIZE, y: 9.9 * TILE_SIZE },
  { key: 'village/crate-wood', x: 15.2 * TILE_SIZE, y: 9.9 * TILE_SIZE },
  { key: 'village/barrel', x: 8.5 * TILE_SIZE, y: 24.3 * TILE_SIZE },
  { key: 'village/crate-produce', x: 15.8 * TILE_SIZE, y: 24.5 * TILE_SIZE },
];

export const VILLAGE_BUSHES = [
  { x: 2.3 * TILE_SIZE, y: 10.6 * TILE_SIZE },
  { x: 9.6 * TILE_SIZE, y: 8.1 * TILE_SIZE },
  { x: 14.9 * TILE_SIZE, y: 8.1 * TILE_SIZE },
  { x: 21.5 * TILE_SIZE, y: 10.8 * TILE_SIZE },
  { x: 2.5 * TILE_SIZE, y: 20.6 * TILE_SIZE },
  { x: 20.9 * TILE_SIZE, y: 19.3 * TILE_SIZE },
  { x: 8.7 * TILE_SIZE, y: 20.3 * TILE_SIZE },
];

// Allées et place centrale en terre battue reliées à la route de la ferme
export const VILLAGE_PATH_TILES = (() => {
  const set = new Set<string>();
  const add = (x: number, y: number) => set.add(`${x},${y}`);
  // Avenue d'arrivée depuis la ferme au sud
  for (let y = 18; y < VILLAGE_ROWS; y++) {
    add(11, y);
    add(12, y);
  }
  // Grand-place centrale autour du puits
  for (let y = 12; y <= 18; y++) {
    for (let x = 7; x <= 16; x++) {
      add(x, y);
    }
  }
  // Ruelle nord devant le moulin et les deux maisons hautes
  for (let y = 10; y <= 11; y++) {
    for (let x = 4; x <= 19; x++) {
      add(x, y);
    }
  }
  // Accès au marché ouest et à l'étal fleuri est
  for (let y = 14; y <= 16; y++) {
    add(5, y);
    add(6, y);
    add(17, y - 1);
  }
  // Petites traverses vers les portes sud (Mabel et Alder)
  for (let x = 5; x <= 10; x++) add(x, 24);
  for (let x = 13; x <= 18; x++) add(x, 24);
  for (let y = 19; y <= 24; y++) {
    add(9, y);
    add(10, y);
    add(14, y);
  }
  // Bordure devant le chariot rouge
  for (let y = 16; y <= 19; y++) add(6, y);
  return set;
})();

// Fleurs, galets et nénuphars posés sur la carte statique du village
export const VILLAGE_GROUND_DECOS: GroundDeco[] = [
  { tx: 9, ty: 6, sc: 2, sr: 0 },
  { tx: 15, ty: 6, sc: 1, sr: 0 },
  { tx: 3, ty: 12, sc: 3, sr: 0 },
  { tx: 5, ty: 12, sc: 1, sr: 0 },
  { tx: 20, ty: 11, sc: 4, sr: 0 },
  { tx: 20, ty: 16, sc: 5, sr: 5 },
  { tx: 16, ty: 19, sc: 2, sr: 0 },
  { tx: 17, ty: 19, sc: 1, sr: 0 },
  { tx: 20, ty: 18, sc: 3, sr: 0 },
  { tx: 3, ty: 19, sc: 2, sr: 0 },
  { tx: 4, ty: 20, sc: 5, sr: 5 },
  { tx: 7, ty: 20, sc: 3, sr: 0 },
  { tx: 13, ty: 20, sc: 4, sr: 0 },
  { tx: 15, ty: 21, sc: 2, sr: 0 },
  { tx: 8, ty: 25, sc: 1, sr: 0 },
  { tx: 15, ty: 25, sc: 3, sr: 0 },
  // Galets discrets sur les allées passantes
  { tx: 11, ty: 11, sc: 4, sr: 1 },
  { tx: 9, ty: 14, sc: 4, sr: 2 },
  { tx: 14, ty: 15, sc: 4, sr: 1 },
  { tx: 12, ty: 21, sc: 4, sr: 2 },
  { tx: 6, ty: 11, sc: 4, sr: 1 },
  // Nénuphars et roseau de la mare du village
  { tx: 17, ty: 17, sc: 5, sr: 2 },
  { tx: 19, ty: 16, sc: 5, sr: 4 },
  { tx: 18, ty: 18, sc: 5, sr: 3 },
];

/** Génère la ceinture boisée entourant Cloverbrook tout en gardant la sortie sud dégagée. */
export function createVillageBorderTrees(): WorldProp[] {
  const layout: Array<{ kind: 'oak' | 'birch' | 'pine'; tx: number; ty: number }> = [
    // Couronne nord
    { kind: 'pine', tx: 1, ty: 3 },
    { kind: 'oak', tx: 3, ty: 4 },
    { kind: 'birch', tx: 6, ty: 3 },
    { kind: 'pine', tx: 8, ty: 4 },
    { kind: 'birch', tx: 15, ty: 4 },
    { kind: 'oak', tx: 17, ty: 3 },
    { kind: 'pine', tx: 20, ty: 4 },
    { kind: 'oak', tx: 22, ty: 3 },
    // Lisière ouest
    { kind: 'oak', tx: 0, ty: 6 },
    { kind: 'pine', tx: 1, ty: 9 },
    { kind: 'birch', tx: 0, ty: 12 },
    { kind: 'oak', tx: 0, ty: 15 },
    { kind: 'pine', tx: 1, ty: 18 },
    { kind: 'birch', tx: 0, ty: 21 },
    { kind: 'pine', tx: 1, ty: 24 },
    // Lisière est
    { kind: 'birch', tx: 23, ty: 6 },
    { kind: 'oak', tx: 22, ty: 9 },
    { kind: 'pine', tx: 23, ty: 12 },
    { kind: 'birch', tx: 23, ty: 15 },
    { kind: 'oak', tx: 22, ty: 19 },
    { kind: 'pine', tx: 23, ty: 22 },
    { kind: 'oak', tx: 22, ty: 25 },
    // Couronne sud (ouverte sur colonnes 11 et 12 vers la ferme)
    { kind: 'pine', tx: 2, ty: 27 },
    { kind: 'oak', tx: 5, ty: 27 },
    { kind: 'birch', tx: 8, ty: 27 },
    { kind: 'pine', tx: 15, ty: 27 },
    { kind: 'oak', tx: 18, ty: 27 },
    { kind: 'birch', tx: 21, ty: 27 },
  ];
  return layout.map((item, i) => ({
    id: `v-border-${i}`,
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

/** Construit la grille des tuiles infranchissables du village. */
export function buildVillageSolidSet(): Set<string> {
  const s = new Set<string>();
  const addRect = (x0: number, y0: number, x1: number, y1: number) => {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) s.add(tileKey(x, y));
    }
  };

  // Pourtour boisé (en gardant la route sud 11..12 accessible jusqu'à la ligne 25)
  addRect(0, 0, VILLAGE_COLS - 1, 5);
  addRect(0, 26, VILLAGE_COLS - 1, VILLAGE_ROWS - 1);
  addRect(0, 0, 1, VILLAGE_ROWS - 1);
  addRect(VILLAGE_COLS - 2, 0, VILLAGE_COLS - 1, VILLAGE_ROWS - 1);

  // Chaumières et moulin à vent
  addRect(2, 7, 8, 9);
  addRect(10, 6, 13, 9);
  addRect(16, 7, 20, 9);
  addRect(3, 21, 7, 23);
  addRect(16, 22, 20, 23);

  // Étals, chariot de récolte et puits central
  addRect(3, 12, 5, 13);
  addRect(18, 12, 20, 13);
  addRect(3, 16, 5, 17);
  for (const pt of VILLAGE_WELL_SOLID) s.add(tileKey(pt.tx, pt.ty));

  // Bancs, lampadaires et panneau indicateur
  addRect(8, 17, 10, 17);
  addRect(14, 17, 15, 17);
  for (const lamp of VILLAGE_LAMPS) s.add(tileKey(lamp.tx, lamp.ty));
  s.add(tileKey(13, 24));
  s.add(tileKey(6, 13));
  s.add(tileKey(17, 13));

  // Mare aux nénuphars
  for (const key of VILLAGE_POND_TILES) s.add(key);

  return s;
}

// Les 7 PNJ villageois (Mara occupant déjà npcs/npc-2 à l'étal de la ferme)
export const VILLAGE_NPCS: NpcDef[] = [
  {
    id: 'toma',
    name: 'Toma',
    role: 'Carpenter',
    spriteKey: 'npcs/npc-1',
    favoriteItem: 'wood',
    accent: '#c9823c',
    spawnTx: 6.2,
    spawnTy: 11.1,
    wander: { minTx: 4.2, maxTx: 8.8, minTy: 10.6, maxTy: 11.7 },
    greetings: {
      Morning: 'Smell that fresh cedar? Best hour in the valley for squaring a beam.',
      Midday: 'Shade under the eaves feels earned after planing oak all morning.',
      'Golden Hour': 'Warm light shows every ripple in hand-cut timber.',
      Twilight: 'Tools wiped and racked. Nothing beats a quiet lantern walk.',
    },
    lines: [
      'If you ever need your pasture barn raised, send timber through Mara—I keep spare hinges ready.',
      'Every cottage door in Cloverbrook swells half a millimeter before rain.',
      'Your old cabin roof still holds true. Whoever set those rafters loved the meadow.',
    ],
    giftThanks: 'Hey, much obliged! I will put that right to good use.',
    favoriteThanks: 'Straight-grained oak! You really know how to make a carpenter grin.',
  },
  {
    id: 'soren',
    name: 'Soren',
    role: 'Botanist',
    spriteKey: 'npcs/npc-3',
    skipFirstSideIdle: true,
    favoriteItem: 'sunflower',
    accent: '#4f91be',
    spawnTx: 15.6,
    spawnTy: 14.3,
    wander: { minTx: 14.2, maxTx: 16.6, minTy: 13.4, maxTy: 15.8 },
    greetings: {
      Morning: 'Morning dew lingered extra long on the clover petals today.',
      Midday: 'Sunflowers turn slower than folks think, yet they never miss the noon arc.',
      'Golden Hour': 'Notice how purple beets look twice as velvety in amber light?',
      Twilight: 'Once the fireflies wake up, I stop writing notes and just watch.',
    },
    lines: [
      'A splash from your stone well wakes every planted bed at once—saves tired boots.',
      'Root crops bounce back swiftly overnight whenever the soil goes to bed damp.',
      'I pressed three daisies from your south road inside my almanac.',
    ],
    giftThanks: 'Oh, lovely! Mind if I sketch this before putting it away?',
    favoriteThanks: 'A bright sunflower! It lights up my whole flower stall.',
  },
  {
    id: 'clara',
    name: 'Clara',
    role: 'Miller & Baker',
    spriteKey: 'npcs/npc-4',
    favoriteItem: 'wheat',
    accent: '#e2a63b',
    spawnTx: 13.5,
    spawnTy: 10.9,
    wander: { minTx: 10.5, maxTx: 16.8, minTy: 10.4, maxTy: 11.6 },
    greetings: {
      Morning: 'First loaves just came off the hearth—the windmill caught a brisk dawn breeze.',
      Midday: 'Slow, steady sails grind the sweetest flour. Never rush a good dough.',
      'Golden Hour': 'The valley smells like toasted crusts and woodsmoke right around now.',
      Twilight: 'Coals are banked for tomorrow’s starter. Rest easy tonight, neighbor.',
    },
    lines: [
      'Hear that soft wooden creak up high? It means the wind shifted off the hills.',
      'Golden wheat and plump pumpkins keep half the square hovering near my windowsill.',
      'Drop by whenever you want—there is always flour dusted on my doorstep.',
    ],
    giftThanks: 'How thoughtful of you! That belongs straight in the pantry.',
    favoriteThanks: 'Fresh homestead wheat! Tomorrow’s sourdough is going to sing.',
  },
  {
    id: 'bram',
    name: 'Bram',
    role: 'Cart Peddler',
    spriteKey: 'npcs/npc-5',
    opensMarket: true,
    favoriteItem: 'carrot',
    accent: '#d68a2e',
    spawnTx: 6.6,
    spawnTy: 15.4,
    wander: { minTx: 6.1, maxTx: 7.4, minTy: 14.2, maxTy: 16.6 },
    greetings: {
      Morning: 'Canvas tied tight, crates stacked straight—Cloverbrook Co-op is open!',
      Midday: 'Mara keeps the farm lane stocked while I wheel spare seed pouches up here.',
      'Golden Hour': 'Packing down slow so evening wanderers never miss a bargain.',
      Twilight: 'Lantern’s still lit if you want to settle a late trade.',
    },
    lines: [
      'I share the exact same ledger as Mara, so you can buy seeds or offload harvest right here.',
      'These red awning stripes have survived four breezy autumns without fading.',
      'Keep your oak wood and field stone tucked safe—sell harvest first if you plan to expand.',
    ],
    giftThanks: 'Well look at that—finest quality in the whole square!',
    favoriteThanks: 'Crisp carrots! Best road snack a peddler could ask for.',
  },
  {
    id: 'rowan',
    name: 'Rowan',
    role: 'Herbalist',
    spriteKey: 'npcs/npc-6',
    favoriteItem: 'mushroom',
    accent: '#b9483b',
    spawnTx: 14.9,
    spawnTy: 20.4,
    wander: { minTx: 14.1, maxTx: 16.1, minTy: 19.2, maxTy: 22.1 },
    greetings: {
      Morning: 'Checked the birch shade already—tiny caps love cool damp moss.',
      Midday: 'The dragonflies skim just above those lily pads when the square grows quiet.',
      'Golden Hour': 'Good hour to steep peppermint and listen to the frogs tune up.',
      Twilight: 'Every rock by your meadow glints softly when moonlight finds gold veins.',
    },
    lines: [
      'Wild meadow caps always find their way back overnight near your trees.',
      'Sit still near a pond for ten breaths and you notice twice as many little ripples.',
      'I trade dried thyme with Clara whenever she bakes her Sunday rosemary loaf.',
    ],
    giftThanks: 'Warm thanks, friend. Nature treats gentle hands kindly.',
    favoriteThanks: 'A spotless meadow cap! I was just brewing a savory broth.',
  },
  {
    id: 'alder',
    name: 'Alder',
    role: 'Retired Mayor',
    spriteKey: 'npcs/npc-7',
    favoriteItem: 'pumpkin',
    accent: '#6f7c8a',
    spawnTx: 11.4,
    spawnTy: 16.4,
    wander: { minTx: 8.6, maxTx: 14.8, minTy: 16.0, maxTy: 16.7 },
    greetings: {
      Morning: 'Ah, nothing starts the clock nicer than seeing smoke curl over your chimney.',
      Midday: 'Forty years in this square and I still count the sparrows on the well roof.',
      'Golden Hour': 'Take a bench whenever your shoulders ask for one. The crops will wait.',
      Twilight: 'Fine lamps we hung, aren’t they? Keeps the whole town feeling stitched together.',
    },
    lines: [
      'Cloverbrook has no deadlines and no rushing bells—just seasons, soil, and good neighbors.',
      'Your grandfather used to brag about turnips the size of teapots.',
      'Tap anyone with a little speech bubble when you pass through—folks brighten right up.',
    ],
    giftThanks: 'Why, thank you kindly! You have real Cloverbrook manners.',
    favoriteThanks: 'A prize pumpkin! Almost brings a tear to an old mayor’s eye.',
  },
  {
    id: 'mabel',
    name: 'Mabel',
    role: 'Knitter',
    spriteKey: 'npcs/npc-8',
    favoriteItem: 'wool',
    accent: '#5882b8',
    spawnTx: 9.2,
    spawnTy: 22.8,
    wander: { minTx: 8.2, maxTx: 10.6, minTy: 21.1, maxTy: 24.0 },
    greetings: {
      Morning: 'Welcome up the lane, dear! Pip and Buttercup treating you sweetly?',
      Midday: 'I dropped a stitch waving at the wind earlier—just gives the scarf character.',
      'Golden Hour': 'Evenings turn crisp sooner than you expect; kettle’s always nearly boiled.',
      Twilight: 'Head home softly down the south road whenever you’re ready for your pillow.',
    },
    lines: [
      'Animals warm up so much faster when you stop for a quick pat between chores.',
      'Once you welcome a sheep like Mochi, I’ll trade stories for every fluffy tuft.',
      'My little blue house was the very first roof you see leaving the meadow—easy landmark!',
    ],
    giftThanks: 'Oh, bless you! What a sweet surprise on an ordinary day.',
    favoriteThanks: 'Cloud-soft wool! This is turning into the coziest shawl in town.',
  },
];

export const NPC_BY_ID: Record<NpcId, NpcDef> = Object.fromEntries(
  VILLAGE_NPCS.map((npc) => [npc.id, npc]),
) as Record<NpcId, NpcDef>;

/** Initialise les entités mobiles des 7 habitants du village. */
export function createVillageNpcEntities(): NpcEntity[] {
  return VILLAGE_NPCS.map((def, i) => {
    const x = def.spawnTx * TILE_SIZE;
    const y = def.spawnTy * TILE_SIZE;
    return {
      id: def.id,
      x,
      y,
      facing: 'down',
      flipX: false,
      behavior: i % 2 === 0 ? 'idle' : 'walk',
      behaviorTimer: 1.2 + (i * 0.65),
      animTime: i * 0.9,
      targetX: x,
      targetY: y,
      hopTimer: 0,
    };
  });
}
