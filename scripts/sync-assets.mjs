import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcRoot = path.join(root, 'assets');
const outRoot = path.join(root, 'public', 'game-assets');

/**
 * Sprites actifs (ferme et village) normalisés en minuscules sans espaces
 * afin d'éviter toute erreur 404 dans la WebView sensible à la casse d'Android/Tauri.
 */
const MANIFEST = {
  // Tuiles de terrain et clôtures
  'tiles/meadow.png': 'Tiles/Tile.png',
  'tiles/fence.png': 'Wooden/Fence16x16.png',
  'tiles/water-dot-1.png': 'Water/Water Dots/Dot1.png',
  'tiles/water-dot-2.png': 'Water/Water Dots/Dot2.png',
  'tiles/water-dot-3.png': 'Water/Water Dots/Dot3.png',
  'tiles/water-dot-4.png': 'Water/Water Dots/Dot4.png',
  'tiles/water-dot-5.png': 'Water/Water Dots/Dot5.png',
  // Cultures de la ferme
  'farm/crops.png': 'Farm/Crops/crops 16x16.png',
  // Bâtiments de la ferme et étals
  'structures/cabin.png': 'Structures/Cabin/1.png',
  'structures/barn.png': 'Animals/Strcutures/1.png',
  'structures/coop.png': 'Animals/Strcutures/2.png',
  'structures/shop.png': 'Structures/Shops/1.png',
  'structures/shop-blue.png': 'Structures/Shops/2.png',
  'structures/shop-plum.png': 'Structures/Shops/3.png',
  'structures/well.png': 'Structures/Well/1.png',
  'structures/well-village.png': 'Structures/Well/2.png',
  // Maisons et moulin du village
  'village/house-wide-red.png': 'Village/Houses/2_1.png',
  'village/house-gable-blue.png': 'Village/Houses/1_2.png',
  'village/house-gable-plum.png': 'Village/Houses/1_3.png',
  'village/house-hip-blue.png': 'Village/Houses/4_2.png',
  'village/door.png': 'Village/Door Animation/Door1.png',
  'village/mill-tower.png': 'Farm/Mill/1.png',
  'village/mill-sails.png': 'Farm/Mill/2.png',
  'village/cart-red.png': 'Village/Cart/1.png',
  'village/lamp-both.png': 'Village/Objects/Light_both.png',
  'village/bench-front.png': 'Village/Objects/Seat_Front.png',
  'village/crate-produce.png': 'Village/Objects/bOX_3_4.png',
  'village/crate-wood.png': 'Village/Objects/bOX_1_1.png',
  'village/signpost.png': 'Wooden/1.png',
  'village/barrel.png': 'Wooden/6.png',
  // Fumée dédiée aux cheminées du village
  'village/smoke-1.png': 'Village/Smoke/Smoke1.png',
  'village/smoke-2.png': 'Village/Smoke/Smoke2.png',
  'village/smoke-3.png': 'Village/Smoke/Smoke3.png',
  'village/smoke-4.png': 'Village/Smoke/Smoke4.png',
  'village/smoke-5.png': 'Village/Smoke/Smoke5.png',
  'village/smoke-6.png': 'Village/Smoke/Smoke6.png',
  'village/smoke-7.png': 'Village/Smoke/Smoke7.png',
  'village/smoke-8.png': 'Village/Smoke/Smoke8.png',
  // Éléments naturels, feu de camp et pâturage
  'props/campfire.png': 'Canpfire/1.png',
  'props/fire-1.png': 'Canpfire/Fire/Fire1.png',
  'props/fire-2.png': 'Canpfire/Fire/Fire2.png',
  'props/fire-3.png': 'Canpfire/Fire/Fire3.png',
  'props/fire-4.png': 'Canpfire/Fire/Fire4.png',
  'props/fire-5.png': 'Canpfire/Fire/Fire5.png',
  'props/smoke-1.png': 'Town/Smoke/smoke1.png',
  'props/smoke-2.png': 'Town/Smoke/smoke2.png',
  'props/smoke-3.png': 'Town/Smoke/smoke3.png',
  'props/smoke-4.png': 'Town/Smoke/smoke4.png',
  'props/smoke-5.png': 'Town/Smoke/smoke5.png',
  'props/smoke-6.png': 'Town/Smoke/smoke6.png',
  'props/smoke-7.png': 'Town/Smoke/smoke7.png',
  'props/smoke-8.png': 'Town/Smoke/smoke8.png',
  'props/hay-wide.png': 'Animals/Hay Bale/2.PNG',
  'props/hay-square.png': 'Animals/Hay Bale/3.PNG',
  'props/trough.png': 'Animals/Water Trough/1.PNG',
  'props/tree-oak.png': 'Trees/Tree1.png',
  'props/tree-birch.png': 'Trees/7.png',
  'props/tree-pine.png': 'Trees/9.png',
  'props/bush.png': 'Trees/2.png',
  'props/stump.png': 'Trees/4.png',
  'props/rock-1.png': 'Rocks/1.png',
  'props/rock-2.png': 'Rocks/3.png',
  'props/rock-3.png': 'Rocks/13.png',
  'props/ore-gold.png': 'Caves/Ores/Gold.png',
  // Animaux de la ferme
  'animals/chicken.png': 'Animals/Chicken/chicken 33x26.png',
  'animals/cow.png': 'Animals/Cow/COW 33x26.png',
  'animals/cow-alt.png': 'Animals/Cow/COW_2 33x26.png',
  'animals/sheep.png': 'Animals/Sheep/Sheep 33x26.png',
};

// Les 8 planches complètes de PNJ (Mara à la ferme + 7 habitants au village)
for (let i = 1; i <= 8; i++) {
  MANIFEST[`npcs/npc-${i}.png`] = `NPCs/${i}.png`;
}

// Animations du personnage joueur dans les 3 directions (la gauche est inversée au rendu)
const PLAYER_ACTIONS = [
  ['idle', 'Idle'],
  ['walk', 'Walk'],
  ['run', 'Run'],
  ['hoe', 'Hoe'],
  ['axe', 'Axe'],
  ['pickaxe', 'pickaxe'],
  ['pickup', 'Pickup'],
];
const DIRS = [
  ['down', 'Down'],
  ['side', 'Side'],
  ['up', 'Up'],
];
for (const [slug, folder] of PLAYER_ACTIONS) {
  for (const [dSlug, dFile] of DIRS) {
    MANIFEST[`player/${slug}-${dSlug}.png`] = `Player Character/${folder}/${dFile}.png`;
  }
}

let copied = 0;
const missing = [];
for (const [destRel, srcRel] of Object.entries(MANIFEST)) {
  const src = path.join(srcRoot, srcRel);
  const dest = path.join(outRoot, destRel);
  if (!fs.existsSync(src)) {
    missing.push(srcRel);
    continue;
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const needCopy =
    !fs.existsSync(dest) ||
    fs.statSync(src).size !== fs.statSync(dest).size ||
    fs.statSync(src).mtimeMs > fs.statSync(dest).mtimeMs;
  if (needCopy) {
    fs.copyFileSync(src, dest);
    copied++;
  }
}

if (missing.length > 0) {
  console.error('Sprites sources introuvables :\n  ' + missing.join('\n  '));
  process.exit(1);
}

const total = Object.keys(MANIFEST).length;
if (copied > 0) {
  console.log(`[sync-assets] ${copied}/${total} sprites normalisés copiés dans public/game-assets/`);
}
