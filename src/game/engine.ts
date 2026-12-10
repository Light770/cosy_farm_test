import { loadSpriteBank, type SpriteBank } from './assets';
import { CozyAudio } from './audio';
import {
  ANIMAL_SPECS,
  CROP_BY_ID,
  CROPS,
  ITEM_BY_ID,
  ITEMS,
  TILE_SIZE,
  UPGRADES,
  WORLD_COLS,
  WORLD_HEIGHT,
  WORLD_ROWS,
  WORLD_WIDTH,
} from './catalog';
import { findPath, findPathAdjacentTo, type GridPoint } from './pathfinding';
import { HomesteadRenderer } from './renderer';
import { clearSave, loadSave, persistSave } from './storage';
import type {
  ActiveNpcDialogue,
  AnimalEntity,
  CropId,
  DayPhase,
  Facing,
  FloatingLabel,
  HudSnapshot,
  InteractionMode,
  ItemId,
  NpcEntity,
  NpcId,
  Particle,
  PlayerAction,
  PlotState,
  SavedState,
  SheetKind,
  TapMarker,
  UpgradeId,
  WorldProp,
  ZoneId,
} from './types';
import {
  buildVillageSolidSet,
  createVillageBorderTrees,
  createVillageNpcEntities,
  NPC_BY_ID,
  VILLAGE_COLS,
  VILLAGE_ENTRY_SPAWN,
  VILLAGE_HEIGHT,
  VILLAGE_HOUSES,
  VILLAGE_MILL_ANCHOR,
  VILLAGE_NPCS,
  VILLAGE_ROWS,
  VILLAGE_SHOP_BLUE_ANCHOR,
  VILLAGE_SHOP_BLUE_FRONT,
  VILLAGE_SIGNPOST_ANCHOR,
  VILLAGE_SOUTH_GATE_TILES,
  VILLAGE_WELL_ANCHOR,
  VILLAGE_WELL_SOLID,
  VILLAGE_WIDTH,
} from './village';
import {
  BARN_ANCHOR,
  buildStaticSolidSet,
  CABIN_ANCHOR,
  CABIN_DOOR_TILE,
  CAMPFIRE_TILE,
  canTillTile,
  createAnimal,
  createBorderTrees,
  createInitialSave,
  FARM_FROM_VILLAGE_SPAWN,
  FARM_NORTH_GATE_TILES,
  FARM_SIGNPOST_ANCHOR,
  getAnimalWanderBounds,
  INITIAL_HARVESTABLE_PROPS,
  isInsideGarden,
  SHOP_ANCHOR,
  SHOP_FRONT_TILE,
  tileKey,
  WELL_ANCHOR,
  WELL_SOLID,
} from './world';

type PendingIntent =
  | { type: 'walk'; tx: number; ty: number }
  | { type: 'plot'; tx: number; ty: number }
  | { type: 'prop'; propId: string }
  | { type: 'animal'; animalId: string }
  | { type: 'npc'; npcId: NpcId }
  | { type: 'travel'; target: ZoneId }
  | { type: 'cabin' }
  | { type: 'shop' }
  | { type: 'well' }
  | { type: 'village-well' }
  | { type: 'campfire' };

const PLAYER_SPEED = 72; // Vitesse de déplacement en pixels monde par seconde
const DAY_DURATION_SECONDS = 210; // Cycle calme d'environ 3 min 30 entre aube et crépuscule
const SAVE_DEBOUNCE_MS = 900;
const MAX_HEARTS = 5;

const HOUSE_LABELS: Record<string, string> = {
  'house-toma': "Toma's workshop",
  'house-clara': "Clara's bakehouse",
  'house-mabel': "Mabel's cottage",
  'house-alder': "Alder's cottage",
};

export class HomesteadEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private renderer: HomesteadRenderer | null = null;
  private sprites: SpriteBank | null = null;
  private audio = new CozyAudio();
  private onSnapshot: (snap: HudSnapshot) => void;

  private rafId = 0;
  private lastTs = 0;
  private time = 0;
  private viewW = 390;
  private viewH = 844;
  private dpr = 1;
  private zoom: 2 | 3 = 2;
  private camX = 8.9 * TILE_SIZE;
  private camY = 14.4 * TILE_SIZE;
  private camPanOffsetX = 0;
  private camPanOffsetY = 0;

  private ready = false;
  private zone: ZoneId = 'homestead';
  private day = 1;
  private dayProgress = 0.14;
  private coins = 40;
  private selectedSeed: CropId = 'turnip';
  private seeds: Record<CropId, number>;
  private inventory: Record<ItemId, number>;
  private plots = new Map<string, PlotState>();
  private borderProps = createBorderTrees();
  private props: WorldProp[] = [];
  private animals: AnimalEntity[] = [];
  private upgrades: UpgradeId[] = [];
  private staticSolids = new Set<string>();
  private wellUsedToday = false;
  private totalHarvested = 0;

  // Données et entités persistantes du village de Cloverbrook
  private villageBorderProps = createVillageBorderTrees();
  private villageSolids = buildVillageSolidSet();
  private villageNpcs: NpcEntity[] = createVillageNpcEntities();
  private npcHearts: Partial<Record<NpcId, number>> = {};
  private npcTalkedToday = new Set<NpcId>();
  private npcGiftedToday = new Set<NpcId>();
  private npcLineCursor: Partial<Record<NpcId, number>> = {};
  private activeNpcId: NpcId | null = null;
  private activeNpcText = '';

  private mode: InteractionMode = 'auto';
  private activeSheet: SheetKind = null;
  private hint: string | null = 'Tap ripe turnips to harvest, or head north to the village';
  private hintTimer = 6.5;

  private playerX = 8.0 * TILE_SIZE;
  private playerY = 12.2 * TILE_SIZE;
  private facing: Facing = 'down';
  private flipX = false;
  private action: PlayerAction = 'idle';
  private animTime = 0;
  private actionDuration = 0;
  private actionEffectFired = false;
  private actionCallback: (() => void) | null = null;
  private path: GridPoint[] = [];
  private intent: PendingIntent | null = null;
  private stepTimer = 0;

  // Transition par fondu partagée entre le sommeil et le voyage ferme <-> village
  private fadeMode: 'none' | 'sleep-out' | 'travel-out' | 'in' = 'none';
  private screenFade = 0;
  private pendingZone: ZoneId | null = null;

  private particles: Particle[] = [];
  private labels: FloatingLabel[] = [];
  private tapMarkers: TapMarker[] = [];

  private keysHeld = new Set<string>();
  private pointerState: {
    id: number;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    dragged: boolean;
  } | null = null;

  private saveTimer: number | null = null;
  private hudDirty = true;
  private lastHudPush = 0;
  private destroyed = false;

  constructor(canvas: HTMLCanvasElement, onSnapshot: (snap: HudSnapshot) => void) {
    this.canvas = canvas;
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) {
      throw new Error("Impossible d'initialiser le contexte 2D du canvas");
    }
    this.ctx = context;
    this.onSnapshot = onSnapshot;

    const initial = loadSave() ?? createInitialSave();
    this.seeds = { ...initial.seeds };
    this.inventory = { ...initial.inventory };
    this.applySavedState(initial);

    this.resize();
    this.snapCameraImmediate();
    this.bindEvents();
    this.pushSnapshot(true);
    void this.boot();
  }

  private async boot() {
    this.sprites = await loadSpriteBank();
    if (this.destroyed) return;
    this.renderer = new HomesteadRenderer(this.sprites);
    this.ready = true;
    this.pushSnapshot(true);
    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame(this.frame);
  }

  private currentMapDims() {
    if (this.zone === 'village') {
      return { cols: VILLAGE_COLS, rows: VILLAGE_ROWS, width: VILLAGE_WIDTH, height: VILLAGE_HEIGHT };
    }
    return { cols: WORLD_COLS, rows: WORLD_ROWS, width: WORLD_WIDTH, height: WORLD_HEIGHT };
  }

  private applySavedState(saved: SavedState) {
    this.day = saved.day;
    this.dayProgress = saved.dayProgress;
    this.zone = saved.zone === 'village' ? 'village' : 'homestead';
    this.coins = saved.coins;
    this.selectedSeed = saved.selectedSeed;
    this.seeds = { ...createInitialSave().seeds, ...saved.seeds };
    this.inventory = { ...createInitialSave().inventory, ...saved.inventory };
    this.plots.clear();
    for (const p of saved.plots) {
      this.plots.set(tileKey(p.x, p.y), { ...p });
    }
    this.props = saved.props.map((p) => ({ ...p, shakeTimer: 0, flashTimer: 0 }));
    this.animals = saved.animals.map((a) => ({
      ...a,
      facing: 'down',
      flipX: false,
      behavior: 'idle',
      behaviorTimer: 0.8 + Math.random() * 2,
      animTime: Math.random() * 4,
      targetX: a.x,
      targetY: a.y,
      petCooldown: 0,
      hopTimer: 0,
    }));
    this.upgrades = [...saved.upgrades];
    this.staticSolids = buildStaticSolidSet(this.upgrades);
    this.wellUsedToday = saved.wellUsedToday;
    this.totalHarvested = saved.totalHarvested ?? 0;
    this.npcHearts = { ...(saved.npcHearts ?? {}) };
    this.npcTalkedToday = new Set(saved.npcTalkedToday ?? []);
    this.npcGiftedToday = new Set(saved.npcGiftedToday ?? []);
    this.villageNpcs = createVillageNpcEntities();
    this.audio.setMuted(Boolean(saved.muted));

    if (this.zone === 'village') {
      this.playerX = VILLAGE_ENTRY_SPAWN.x;
      this.playerY = VILLAGE_ENTRY_SPAWN.y;
      this.facing = 'up';
    }
  }

  private scheduleSave() {
    if (this.saveTimer !== null) return;
    this.saveTimer = window.setTimeout(() => {
      this.saveTimer = null;
      this.saveNow();
    }, SAVE_DEBOUNCE_MS);
  }

  private saveNow() {
    const payload: SavedState = {
      version: 1,
      day: this.day,
      dayProgress: this.dayProgress,
      zone: this.zone,
      coins: this.coins,
      selectedSeed: this.selectedSeed,
      seeds: { ...this.seeds },
      inventory: { ...this.inventory },
      plots: Array.from(this.plots.values()).map((p) => ({ ...p })),
      props: this.props.map(({ id, kind, tx, ty, hp, maxHp, border, originalTree }) => ({
        id,
        kind,
        tx,
        ty,
        hp,
        maxHp,
        border,
        originalTree,
      })),
      animals: this.animals.map(({ id, name, kind, variant, x, y, produceReady, produceTimer }) => ({
        id,
        name,
        kind,
        variant,
        x: Math.round(x),
        y: Math.round(y),
        produceReady,
        produceTimer,
      })),
      upgrades: [...this.upgrades],
      wellUsedToday: this.wellUsedToday,
      muted: this.audio.isMuted(),
      totalHarvested: this.totalHarvested,
      npcHearts: { ...this.npcHearts },
      npcTalkedToday: Array.from(this.npcTalkedToday),
      npcGiftedToday: Array.from(this.npcGiftedToday),
    };
    persistSave(payload);
  }

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.rafId);
    if (this.saveTimer !== null) {
      clearTimeout(this.saveTimer);
      this.saveNow();
    }
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerup', this.handlePointerUp);
    this.canvas.removeEventListener('pointercancel', this.handlePointerUp);
  }

  private bindEvents() {
    window.addEventListener('resize', this.resize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerup', this.handlePointerUp);
    this.canvas.addEventListener('pointercancel', this.handlePointerUp);
  }

  private resize = () => {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    this.viewW = Math.max(240, rect ? rect.width : window.innerWidth);
    this.viewH = Math.max(320, rect ? rect.height : window.innerHeight);
    this.dpr = Math.min(3, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.viewW * this.dpr);
    this.canvas.height = Math.round(this.viewH * this.dpr);
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    if (this.activeSheet !== null || this.fadeMode !== 'none') return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
      this.keysHeld.add(e.code);
      this.path = [];
      this.intent = null;
      this.camPanOffsetX = 0;
      this.camPanOffsetY = 0;
      e.preventDefault();
    } else if (e.code === 'Space' || e.code === 'Enter') {
      const tx = Math.floor(this.playerX / TILE_SIZE) + (this.facing === 'side' ? (this.flipX ? -1 : 1) : 0);
      const ty = Math.floor(this.playerY / TILE_SIZE) + (this.facing === 'down' ? 1 : this.facing === 'up' ? -1 : 0);
      this.audio.unlock();
      this.dispatchWorldTap((tx + 0.5) * TILE_SIZE, (ty + 0.5) * TILE_SIZE);
      e.preventDefault();
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keysHeld.delete(e.code);
  };

  private screenToWorld(clientX: number, clientY: number) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      wx: (sx - this.viewW / 2) / this.zoom + this.camX,
      wy: (sy - this.viewH / 2) / this.zoom + this.camY,
    };
  }

  private handlePointerDown = (e: PointerEvent) => {
    if (this.activeSheet !== null || this.fadeMode !== 'none') return;
    this.audio.unlock();
    this.canvas.setPointerCapture(e.pointerId);
    this.pointerState = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      dragged: false,
    };
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (!this.pointerState || this.pointerState.id !== e.pointerId) return;
    const dxTotal = e.clientX - this.pointerState.startX;
    const dyTotal = e.clientY - this.pointerState.startY;
    if (!this.pointerState.dragged && Math.hypot(dxTotal, dyTotal) > 9) {
      this.pointerState.dragged = true;
    }
    if (this.pointerState.dragged) {
      const dx = (e.clientX - this.pointerState.lastX) / this.zoom;
      const dy = (e.clientY - this.pointerState.lastY) / this.zoom;
      this.camPanOffsetX -= dx;
      this.camPanOffsetY -= dy;
      this.clampCameraOffsets();
    }
    this.pointerState.lastX = e.clientX;
    this.pointerState.lastY = e.clientY;
  };

  private handlePointerUp = (e: PointerEvent) => {
    if (!this.pointerState || this.pointerState.id !== e.pointerId) return;
    const wasDrag = this.pointerState.dragged;
    this.pointerState = null;
    if (!wasDrag && e.type === 'pointerup') {
      const { wx, wy } = this.screenToWorld(e.clientX, e.clientY);
      this.dispatchWorldTap(wx, wy);
    }
  };

  private clampCameraOffsets() {
    const { width, height } = this.currentMapDims();
    const maxPanX = Math.max(0, (width - this.viewW / this.zoom) / 2);
    const maxPanY = Math.max(0, (height - this.viewH / this.zoom) / 2);
    this.camPanOffsetX = clamp(this.camPanOffsetX, -maxPanX - 18, maxPanX + 18);
    this.camPanOffsetY = clamp(this.camPanOffsetY, -maxPanY - 18, maxPanY + 18);
  }

  private computeDesiredCamera() {
    const { width, height } = this.currentMapDims();
    const halfViewW = this.viewW / (2 * this.zoom);
    const halfViewH = this.viewH / (2 * this.zoom);
    const followWeight = this.zone === 'village' ? 0.82 : 0.55;
    const baseTargetX = this.zoom === 2 ? lerp(width / 2, this.playerX, followWeight) : this.playerX;
    const baseTargetY = this.zoom === 2 ? lerp(height / 2, this.playerY, followWeight) : this.playerY;
    const desiredX =
      halfViewW >= width / 2 ? width / 2 : clamp(baseTargetX + this.camPanOffsetX, halfViewW, width - halfViewW);
    const desiredY =
      halfViewH >= height / 2 ? height / 2 : clamp(baseTargetY + this.camPanOffsetY, halfViewH, height - halfViewH);
    return { desiredX, desiredY };
  }

  private snapCameraImmediate() {
    const { desiredX, desiredY } = this.computeDesiredCamera();
    this.camX = desiredX;
    this.camY = desiredY;
  }

  private playerTile(): GridPoint {
    const { cols, rows } = this.currentMapDims();
    return {
      tx: clamp(Math.floor(this.playerX / TILE_SIZE), 0, cols - 1),
      ty: clamp(Math.floor(this.playerY / TILE_SIZE), 0, rows - 1),
    };
  }

  private isTileBlocked = (tx: number, ty: number): boolean => {
    if (this.zone === 'village') {
      return this.villageSolids.has(tileKey(tx, ty));
    }
    if (this.staticSolids.has(tileKey(tx, ty))) return true;
    for (const p of this.props) {
      if (p.tx === tx && p.ty === ty && p.kind !== 'mushroom-red' && p.kind !== 'mushroom-brown') {
        return true;
      }
    }
    return false;
  };

  private dispatchWorldTap(wx: number, wy: number) {
    const { width, height } = this.currentMapDims();
    if (wx < 0 || wy < 0 || wx >= width || wy >= height) return;

    // Recentrage progressif dès qu'un déplacement ou une interaction est demandé
    this.camPanOffsetX *= 0.25;
    this.camPanOffsetY *= 0.25;

    if (this.zone === 'village') {
      this.dispatchVillageTap(wx, wy);
    } else {
      this.dispatchHomesteadTap(wx, wy);
    }
  }

  private dispatchVillageTap(wx: number, wy: number) {
    const tx = Math.floor(wx / TILE_SIZE);
    const ty = Math.floor(wy / TILE_SIZE);
    const start = this.playerTile();

    // 1. Zone de détection généreuse sur les 7 PNJ villageois
    let nearestNpc: NpcEntity | null = null;
    let bestDist = 18;
    for (const npc of this.villageNpcs) {
      const d = Math.hypot(wx - npc.x, wy - (npc.y - 10));
      if (d < bestDist) {
        bestDist = d;
        nearestNpc = npc;
      }
    }
    if (nearestNpc) {
      this.spawnTapMarker(nearestNpc.x, nearestNpc.y - 2, '#ffe194');
      this.audio.tap();
      this.intent = { type: 'npc', npcId: nearestNpc.id };
      const targetTile = { tx: Math.floor(nearestNpc.x / TILE_SIZE), ty: Math.floor(nearestNpc.y / TILE_SIZE) };
      this.path =
        findPathAdjacentTo(start, [targetTile], this.isTileBlocked, VILLAGE_COLS, VILLAGE_ROWS) ??
        findPath(start, targetTile, this.isTileBlocked, VILLAGE_COLS, VILLAGE_ROWS);
      return;
    }

    // 2. Sortie sud ou panneau indiquant le retour vers la ferme
    const hitSouthSign = Math.hypot(wx - VILLAGE_SIGNPOST_ANCHOR.x, wy - (VILLAGE_SIGNPOST_ANCHOR.y - 12)) <= 18;
    const hitSouthGate = ty >= 24 && tx >= 10 && tx <= 13;
    if (hitSouthSign || hitSouthGate) {
      this.spawnTapMarker(12.0 * TILE_SIZE, 25.2 * TILE_SIZE, '#d7f4a4');
      this.audio.tap();
      this.intent = { type: 'travel', target: 'homestead' };
      this.path = findPath(start, VILLAGE_SOUTH_GATE_TILES[0], this.isTileBlocked, VILLAGE_COLS, VILLAGE_ROWS);
      return;
    }

    // 3. Étal bleu coopératif de Bram
    if (
      Math.abs(wx - VILLAGE_SHOP_BLUE_ANCHOR.x) <= 27 &&
      wy >= VILLAGE_SHOP_BLUE_ANCHOR.y - 52 &&
      wy <= VILLAGE_SHOP_BLUE_ANCHOR.y + 4
    ) {
      this.spawnTapMarker(VILLAGE_SHOP_BLUE_ANCHOR.x, VILLAGE_SHOP_BLUE_ANCHOR.y, '#ffe194');
      this.audio.tap();
      this.intent = { type: 'shop' };
      this.path = findPath(start, VILLAGE_SHOP_BLUE_FRONT, this.isTileBlocked, VILLAGE_COLS, VILLAGE_ROWS);
      return;
    }

    // 4. Puits central (petit souhait paisible)
    if (
      Math.abs(wx - VILLAGE_WELL_ANCHOR.x) <= 23 &&
      wy >= VILLAGE_WELL_ANCHOR.y - 48 &&
      wy <= VILLAGE_WELL_ANCHOR.y + 4
    ) {
      this.spawnTapMarker(VILLAGE_WELL_ANCHOR.x, VILLAGE_WELL_ANCHOR.y - 4, '#9ee4ff');
      this.audio.tap();
      const adj = findPathAdjacentTo(start, VILLAGE_WELL_SOLID, this.isTileBlocked, VILLAGE_COLS, VILLAGE_ROWS);
      if (adj !== null) {
        this.intent = { type: 'village-well' };
        this.path = adj;
      }
      return;
    }

    // 5. Indice léger en touchant une chaumière ou le grand moulin
    if (
      Math.abs(wx - VILLAGE_MILL_ANCHOR.x) <= 34 &&
      wy >= VILLAGE_MILL_ANCHOR.y - 120 &&
      wy <= VILLAGE_MILL_ANCHOR.y
    ) {
      this.spawnLabel(VILLAGE_MILL_ANCHOR.x, VILLAGE_MILL_ANCHOR.y - 68, 'Cloverbrook Mill', '#fff5d4');
      this.audio.tap();
      return;
    }

    for (const house of VILLAGE_HOUSES) {
      if (Math.abs(wx - house.x) <= 40 && wy >= house.y - 84 && wy <= house.y) {
        this.spawnLabel(house.x, house.y - 56, HOUSE_LABELS[house.id] ?? 'Cottage', '#fff5d4');
        this.audio.tap();
        return;
      }
    }

    // 6. Déplacement libre sur la place et les allées du village
    if (!this.isTileBlocked(tx, ty)) {
      this.spawnTapMarker(wx, wy, '#fff8de');
      this.audio.tap();
      this.intent = { type: 'walk', tx, ty };
      this.path = findPath(start, { tx, ty }, this.isTileBlocked, VILLAGE_COLS, VILLAGE_ROWS);
    }
  }

  private dispatchHomesteadTap(wx: number, wy: number) {
    const tx = Math.floor(wx / TILE_SIZE);
    const ty = Math.floor(wy / TILE_SIZE);
    const start = this.playerTile();

    // 1. Sortie nord ou panneau vers le village
    const hitNorthSign = Math.hypot(wx - FARM_SIGNPOST_ANCHOR.x, wy - (FARM_SIGNPOST_ANCHOR.y - 12)) <= 18;
    const hitNorthGate = ty <= 5 && tx >= 7 && tx <= 10;
    if (hitNorthSign || hitNorthGate) {
      this.spawnTapMarker(9.0 * TILE_SIZE, 4.7 * TILE_SIZE, '#d7f4a4');
      this.audio.tap();
      this.intent = { type: 'travel', target: 'village' };
      this.path = findPath(start, FARM_NORTH_GATE_TILES[0], this.isTileBlocked);
      return;
    }

    // 2. Sélection tolérante des animaux en mouvement
    let nearestAnimal: AnimalEntity | null = null;
    let bestDist = 17;
    for (const animal of this.animals) {
      const d = Math.hypot(wx - animal.x, wy - (animal.y - 9));
      if (d < bestDist) {
        bestDist = d;
        nearestAnimal = animal;
      }
    }
    if (nearestAnimal) {
      this.spawnTapMarker(nearestAnimal.x, nearestAnimal.y - 3, '#ff9fb8');
      this.audio.tap();
      this.intent = { type: 'animal', animalId: nearestAnimal.id };
      const targetTile = { tx: Math.floor(nearestAnimal.x / TILE_SIZE), ty: Math.floor(nearestAnimal.y / TILE_SIZE) };
      this.path = findPathAdjacentTo(start, [targetTile], this.isTileBlocked) ?? [];
      return;
    }

    // 3. Chalet (dormir jusqu'à l'aube)
    if (Math.abs(wx - CABIN_ANCHOR.x) <= 38 && wy >= CABIN_ANCHOR.y - 84 && wy <= CABIN_ANCHOR.y + 4) {
      this.spawnTapMarker(CABIN_ANCHOR.x - 10, CABIN_ANCHOR.y - 4, '#ffe194');
      this.audio.tap();
      this.intent = { type: 'cabin' };
      this.path = findPath(start, CABIN_DOOR_TILE, this.isTileBlocked);
      return;
    }

    // 4. Étal de marché / Mara
    if (Math.abs(wx - SHOP_ANCHOR.x) <= 27 && wy >= SHOP_ANCHOR.y - 52 && wy <= SHOP_ANCHOR.y + 4) {
      this.spawnTapMarker(SHOP_ANCHOR.x, SHOP_ANCHOR.y - 2, '#ffe194');
      this.audio.tap();
      this.intent = { type: 'shop' };
      this.path = findPath(start, SHOP_FRONT_TILE, this.isTileBlocked);
      return;
    }

    // 5. Puits en pierre (brume matinale sur tout le potager)
    if (Math.abs(wx - WELL_ANCHOR.x) <= 23 && wy >= WELL_ANCHOR.y - 48 && wy <= WELL_ANCHOR.y + 2) {
      this.spawnTapMarker(WELL_ANCHOR.x, WELL_ANCHOR.y - 4, '#9ee4ff');
      this.audio.tap();
      const adj = findPathAdjacentTo(start, WELL_SOLID, this.isTileBlocked);
      if (adj !== null) {
        this.intent = { type: 'well' };
        this.path = adj;
      }
      return;
    }

    // 6. Feu de camp
    const fireCx = (CAMPFIRE_TILE.tx + 0.5) * TILE_SIZE;
    const fireCy = (CAMPFIRE_TILE.ty + 0.5) * TILE_SIZE;
    if (Math.hypot(wx - fireCx, wy - fireCy) <= 13) {
      this.spawnTapMarker(fireCx, fireCy + 2, '#ffb668');
      this.audio.tap();
      const adj = findPathAdjacentTo(start, [CAMPFIRE_TILE], this.isTileBlocked);
      if (adj !== null) {
        this.intent = { type: 'campfire' };
        this.path = adj;
      }
      return;
    }

    // 7. Arbres, rochers et champignons sauvages
    const prop = this.findTappedProp(wx, wy, tx, ty);
    if (prop) {
      this.spawnTapMarker((prop.tx + 0.5) * TILE_SIZE, (prop.ty + 0.65) * TILE_SIZE, '#f8e6a0');
      this.audio.tap();
      if (prop.kind === 'stump') {
        this.showHint('Tree stumps sprout fresh overnight');
      } else {
        const adj = findPathAdjacentTo(start, [{ tx: prop.tx, ty: prop.ty }], this.isTileBlocked);
        if (adj !== null) {
          this.intent = { type: 'prop', propId: prop.id };
          this.path = adj;
        }
      }
      return;
    }

    // 8. Parcelle labourée existante ou herbe cultivable
    const existingPlot = this.plots.get(tileKey(tx, ty));
    const wantsTill =
      (this.mode === 'till' || isInsideGarden(tx, ty)) &&
      canTillTile(tx, ty, this.staticSolids, this.props);

    if (existingPlot || wantsTill) {
      this.spawnTapMarker((tx + 0.5) * TILE_SIZE, (ty + 0.5) * TILE_SIZE, '#e7f8b0');
      this.audio.tap();
      const adj = findPathAdjacentTo(start, [{ tx, ty }], this.isTileBlocked);
      if (adj !== null) {
        this.intent = { type: 'plot', tx, ty };
        this.path = adj;
      }
      return;
    }

    // 9. Marche libre jusqu'à la tuile touchée
    if (!this.isTileBlocked(tx, ty)) {
      this.spawnTapMarker(wx, wy, '#fff8de');
      this.audio.tap();
      this.intent = { type: 'walk', tx, ty };
      this.path = findPath(start, { tx, ty }, this.isTileBlocked);
    }
  }

  private findTappedProp(wx: number, wy: number, tx: number, ty: number): WorldProp | null {
    for (const p of this.props) {
      if (p.tx === tx && p.ty === ty) return p;
    }
    for (const p of this.props) {
      const fx = (p.tx + 0.5) * TILE_SIZE;
      const fy = (p.ty + 0.5) * TILE_SIZE;
      const isTree = p.kind === 'oak' || p.kind === 'birch' || p.kind === 'pine';
      if (isTree && Math.abs(wx - fx) <= 14 && wy >= fy - 38 && wy <= fy + 6) {
        return p;
      }
      if ((p.kind === 'rock1' || p.kind === 'rock2' || p.kind === 'rock3') && Math.hypot(wx - fx, wy - fy) <= 13) {
        return p;
      }
    }
    return null;
  }

  private faceToward(worldX: number, worldY: number) {
    const dx = worldX - this.playerX;
    const dy = worldY - this.playerY;
    if (Math.abs(dx) > Math.abs(dy)) {
      this.facing = 'side';
      this.flipX = dx < 0;
    } else if (dy !== 0) {
      this.facing = dy > 0 ? 'down' : 'up';
    }
  }

  private turnNpcTowardPlayer(npc: NpcEntity) {
    const dx = this.playerX - npc.x;
    const dy = this.playerY - npc.y;
    if (Math.abs(dx) > Math.abs(dy)) {
      npc.facing = 'side';
      npc.flipX = dx < 0;
    } else {
      npc.facing = dy >= 0 ? 'down' : 'up';
    }
  }

  private triggerAction(action: PlayerAction, duration: number, onEffect: () => void) {
    this.action = action;
    this.animTime = 0;
    this.actionDuration = duration;
    this.actionEffectFired = false;
    this.actionCallback = onEffect;
  }

  private executeIntent() {
    const intent = this.intent;
    if (!intent) return;

    if (intent.type === 'walk') {
      this.intent = null;
      return;
    }

    if (intent.type === 'travel') {
      this.intent = null;
      this.travelTo(intent.target);
      return;
    }

    if (intent.type === 'npc') {
      const npc = this.villageNpcs.find((n) => n.id === intent.npcId);
      if (!npc) {
        this.intent = null;
        return;
      }
      if (Math.hypot(npc.x - this.playerX, npc.y - this.playerY) > 30) {
        const adj = findPathAdjacentTo(
          this.playerTile(),
          [{ tx: Math.floor(npc.x / TILE_SIZE), ty: Math.floor(npc.y / TILE_SIZE) }],
          this.isTileBlocked,
          VILLAGE_COLS,
          VILLAGE_ROWS,
        );
        if (adj && adj.length > 0) {
          this.path = adj;
          return;
        }
      }
      this.intent = null;
      this.greetNpc(npc);
      return;
    }

    if (intent.type === 'cabin') {
      this.intent = null;
      this.faceToward(CABIN_ANCHOR.x, CABIN_ANCHOR.y - 16);
      this.openSheet('sleep');
      return;
    }

    if (intent.type === 'shop') {
      this.intent = null;
      const anchor = this.zone === 'village' ? VILLAGE_SHOP_BLUE_ANCHOR : SHOP_ANCHOR;
      this.faceToward(anchor.x, anchor.y - 16);
      this.openSheet('market');
      return;
    }

    if (intent.type === 'well') {
      this.intent = null;
      this.faceToward(WELL_ANCHOR.x, WELL_ANCHOR.y - 12);
      this.triggerAction('pickup', 0.3, () => this.useWell());
      return;
    }

    if (intent.type === 'village-well') {
      this.intent = null;
      this.faceToward(VILLAGE_WELL_ANCHOR.x, VILLAGE_WELL_ANCHOR.y - 12);
      this.triggerAction('pickup', 0.26, () => {
        this.audio.wellBlessing();
        this.spawnBurst(VILLAGE_WELL_ANCHOR.x, VILLAGE_WELL_ANCHOR.y - 22, 10, '#9ee4ff', 'droplet', 28, 34);
        this.spawnLabel(VILLAGE_WELL_ANCHOR.x, VILLAGE_WELL_ANCHOR.y - 34, 'Made a quiet wish', '#d4f5ff');
      });
      return;
    }

    if (intent.type === 'campfire') {
      this.intent = null;
      const fx = (CAMPFIRE_TILE.tx + 0.5) * TILE_SIZE;
      const fy = (CAMPFIRE_TILE.ty + 0.35) * TILE_SIZE;
      this.faceToward(fx, fy);
      this.audio.dew();
      this.spawnBurst(fx, fy, 10, '#ffcb6b', 'sparkle', 26, -12);
      this.spawnLabel(fx, fy - 10, 'Cozy & warm', '#ffe49e');
      return;
    }

    if (intent.type === 'animal') {
      const animal = this.animals.find((a) => a.id === intent.animalId);
      if (!animal) {
        this.intent = null;
        return;
      }
      if (Math.hypot(animal.x - this.playerX, animal.y - this.playerY) > 28) {
        const adj = findPathAdjacentTo(
          this.playerTile(),
          [{ tx: Math.floor(animal.x / TILE_SIZE), ty: Math.floor(animal.y / TILE_SIZE) }],
          this.isTileBlocked,
        );
        if (adj && adj.length > 0) {
          this.path = adj;
          return;
        }
      }
      this.intent = null;
      this.faceToward(animal.x, animal.y);
      this.triggerAction('pickup', 0.26, () => this.petAnimal(animal));
      return;
    }

    if (intent.type === 'prop') {
      const prop = this.props.find((p) => p.id === intent.propId);
      if (!prop || prop.kind === 'stump') {
        this.intent = null;
        return;
      }
      const px = (prop.tx + 0.5) * TILE_SIZE;
      const py = (prop.ty + 0.5) * TILE_SIZE;
      this.faceToward(px, py);

      if (prop.kind === 'mushroom-red' || prop.kind === 'mushroom-brown') {
        this.intent = null;
        this.triggerAction('pickup', 0.25, () => {
          this.props = this.props.filter((item) => item.id !== prop.id);
          this.inventory.mushroom += 1;
          this.audio.harvest();
          this.spawnBurst(px, py, 8, '#f6d88c', 'sparkle', 26, -8);
          this.spawnLabel(px, py - 8, '+1 Meadow Cap', '#fff2c2');
          this.markDirtyAndSave();
        });
        return;
      }

      const isTree = prop.kind === 'oak' || prop.kind === 'birch' || prop.kind === 'pine';
      const swingAction: PlayerAction = isTree ? 'axe' : 'pickaxe';
      this.triggerAction(swingAction, 0.36, () => this.hitProp(prop, isTree));
      return;
    }

    if (intent.type === 'plot') {
      this.executePlotIntent(intent.tx, intent.ty);
    }
  }

  private executePlotIntent(tx: number, ty: number) {
    this.intent = null;
    const px = (tx + 0.5) * TILE_SIZE;
    const py = (ty + 0.5) * TILE_SIZE;
    this.faceToward(px, py);

    const key = tileKey(tx, ty);
    const plot = this.plots.get(key);

    if (!plot) {
      if (!canTillTile(tx, ty, this.staticSolids, this.props)) return;
      this.triggerAction('hoe', 0.34, () => {
        this.plots.set(key, { x: tx, y: ty, cropId: null, growth: 0, dewed: false });
        this.audio.till();
        this.spawnBurst(px, py, 7, '#8c5332', 'pixel', 24, 52);
        this.markDirtyAndSave();
      });
      return;
    }

    if (!plot.cropId) {
      const seedToUse = this.pickAvailableSeed();
      if (!seedToUse) {
        this.showHint("Out of seeds — visit Mara's stall to restock");
        return;
      }
      this.triggerAction('pickup', 0.24, () => {
        if (plot.cropId || this.seeds[seedToUse] <= 0) return;
        this.seeds[seedToUse] -= 1;
        plot.cropId = seedToUse;
        plot.growth = 0;
        plot.dewed = false;
        this.audio.plant();
        this.spawnBurst(px, py, 6, '#b7e673', 'pixel', 20, 32);
        this.spawnLabel(px, py - 8, CROP_BY_ID[seedToUse].name, '#e7f9be');
        this.markDirtyAndSave();
      });
      return;
    }

    const def = CROP_BY_ID[plot.cropId];
    if (plot.growth >= def.growSeconds) {
      this.triggerAction('pickup', 0.26, () => {
        if (!plot.cropId) return;
        const harvestedId = plot.cropId;
        const crop = CROP_BY_ID[harvestedId];
        this.inventory[harvestedId] += 1;
        this.totalHarvested += 1;
        plot.cropId = null;
        plot.growth = 0;
        plot.dewed = false;
        this.audio.harvest();
        this.spawnBurst(px, py - 3, 10, crop.accent, 'sparkle', 34, 18);
        this.spawnLabel(px, py - 10, `+1 ${crop.name}`, '#fff5be');
        if (this.totalHarvested === 1) {
          this.showHint('Tap tilled soil to plant, or visit Mara or the village');
        }
        this.markDirtyAndSave();
      });
    } else if (!plot.dewed) {
      this.triggerAction('pickup', 0.24, () => {
        if (!plot.cropId) return;
        plot.dewed = true;
        plot.growth = Math.min(def.growSeconds, plot.growth + def.growSeconds * 0.22);
        this.audio.dew();
        this.spawnBurst(px, py - 2, 8, '#6ccaf4', 'droplet', 24, 46);
        this.spawnLabel(px, py - 9, 'Dewed 2×', '#b8ecff');
        this.markDirtyAndSave();
      });
    } else {
      const remaining = Math.max(1, Math.ceil((def.growSeconds - plot.growth) / 2));
      this.spawnLabel(px, py - 9, `${def.name} · ${remaining}s`, '#e8f5e0');
    }
  }

  private greetNpc(npc: NpcEntity) {
    this.faceToward(npc.x, npc.y);
    this.turnNpcTowardPlayer(npc);
    npc.behavior = 'idle';
    npc.behaviorTimer = 4.5;
    npc.hopTimer = 0.28;

    const def = NPC_BY_ID[npc.id];
    const firstToday = !this.npcTalkedToday.has(npc.id);
    if (firstToday) {
      this.npcTalkedToday.add(npc.id);
      const prev = this.npcHearts[npc.id] ?? 0;
      if (prev < MAX_HEARTS) {
        this.npcHearts[npc.id] = prev + 1;
      }
      this.spawnBurst(npc.x, npc.y - 18, 4, '#ff7396', 'heart', 18, -14);
      this.audio.greet();
    } else {
      this.audio.tap();
    }

    this.activeNpcId = npc.id;
    this.activeNpcText = this.pickOpeningLine(def.id);
    this.activeSheet = 'npc';
    this.keysHeld.clear();
    this.markDirtyAndSave();
  }

  // Adapte l'accueil d'un habitant aux progrès réalisés à la ferme ou au moment de la journée
  private pickOpeningLine(id: NpcId): string {
    const def = NPC_BY_ID[id];
    if (id === 'toma' && this.upgrades.includes('red-barn')) {
      return 'That red barn looks right at home in your east pasture. Proud of how those beams came together!';
    }
    if (id === 'mabel' && this.upgrades.includes('sheep-mochi')) {
      return 'I spotted little Mochi trotting past your fence! Tell that sweet puffball Mabel says hello.';
    }
    if (id === 'alder' && this.totalHarvested >= 5) {
      return `${this.totalHarvested} crisp harvests already by Day ${this.day}! You brought real sparkle back to the meadow.`;
    }
    return def.greetings[this.phaseLabel()];
  }

  private pickAvailableSeed(): CropId | null {
    if (this.seeds[this.selectedSeed] > 0) return this.selectedSeed;
    for (const crop of CROPS) {
      if (this.seeds[crop.id] > 0) {
        this.selectedSeed = crop.id;
        return crop.id;
      }
    }
    return null;
  }

  private hitProp(prop: WorldProp, isTree: boolean) {
    const px = (prop.tx + 0.5) * TILE_SIZE;
    const py = (prop.ty + 0.45) * TILE_SIZE;
    prop.hp -= 1;
    prop.shakeTimer = 0.22;
    prop.flashTimer = 0.09;

    if (isTree) {
      this.audio.chop();
      this.spawnBurst(px, py - 6, 6, '#b77944', 'pixel', 32, 68);
      this.spawnBurst(px, py - 18, 4, '#8ac04e', 'pixel', 26, 28);
    } else {
      this.audio.mine();
      this.spawnBurst(px, py, 7, '#a7b0bb', 'pixel', 34, 72);
    }

    if (prop.hp <= 0) {
      this.intent = null;
      if (isTree) {
        const prevKind = prop.kind as 'oak' | 'birch' | 'pine';
        prop.originalTree = prevKind;
        prop.kind = 'stump';
        prop.hp = 1;
        this.inventory.wood += 3;
        this.audio.treeFall();
        this.spawnBurst(px, py - 12, 12, '#8ac04e', 'pixel', 40, 34);
        this.spawnLabel(px, py - 14, '+3 Wood', '#f7dfb8');
      } else {
        this.props = this.props.filter((item) => item.id !== prop.id);
        const foundGold = Math.random() < 0.34;
        this.inventory.stone += 3;
        if (foundGold) {
          this.inventory.gold += 1;
          this.spawnBurst(px, py - 2, 10, '#f7ce4e', 'sparkle', 34, 16);
          this.spawnLabel(px, py - 14, '+3 Stone · +1 Gold', '#ffe57f');
        } else {
          this.spawnLabel(px, py - 12, '+3 Stone', '#e2e9f2');
        }
        this.audio.harvest();
      }
      this.markDirtyAndSave();
    }
  }

  private petAnimal(animal: AnimalEntity) {
    animal.hopTimer = 0.28;
    animal.behavior = 'idle';
    animal.behaviorTimer = 2.0;
    this.audio.animal(animal.kind);

    const spec = ANIMAL_SPECS[animal.kind];
    this.spawnBurst(animal.x, animal.y - 16, 4, '#ff7396', 'heart', 18, -14);

    if (animal.produceReady) {
      animal.produceReady = false;
      animal.produceTimer = spec.produceSeconds;
      this.inventory[spec.produceItem] += 1;
      this.audio.harvest();
      this.spawnLabel(animal.x, animal.y - 24, `+1 ${ITEM_BY_ID[spec.produceItem].name}`, '#fff5be');
      this.markDirtyAndSave();
    } else if (animal.petCooldown <= 0) {
      animal.petCooldown = 3;
      animal.produceTimer = Math.max(0, animal.produceTimer - 8);
      this.spawnLabel(animal.x, animal.y - 22, `${animal.name} ♡`, '#ffd3df');
    }
  }

  private useWell() {
    const cx = WELL_ANCHOR.x;
    const cy = WELL_ANCHOR.y - 20;
    const planted = Array.from(this.plots.values()).filter((p) => p.cropId !== null && !p.dewed);

    if (this.wellUsedToday) {
      this.audio.dew();
      this.spawnBurst(cx, cy, 8, '#7ad5fb', 'droplet', 24, 42);
      this.showHint('Cool well water — dew blessing refills at dawn');
      return;
    }

    if (planted.length === 0) {
      this.audio.dew();
      this.spawnBurst(cx, cy, 8, '#7ad5fb', 'droplet', 24, 42);
      this.showHint('Plant seeds first to mist the whole garden at once');
      return;
    }

    this.wellUsedToday = true;
    this.audio.wellBlessing();
    this.spawnBurst(cx, cy, 14, '#8de0ff', 'droplet', 38, 36);
    for (const plot of planted) {
      const def = CROP_BY_ID[plot.cropId!];
      plot.dewed = true;
      plot.growth = Math.min(def.growSeconds, plot.growth + def.growSeconds * 0.25);
      this.spawnBurst(
        (plot.x + 0.5) * TILE_SIZE,
        (plot.y + 0.5) * TILE_SIZE,
        5,
        '#79d4fa',
        'droplet',
        18,
        36,
      );
    }
    this.spawnLabel(cx, cy - 10, `Misted ${planted.length} crops!`, '#c4f0ff');
    this.markDirtyAndSave();
  }

  // --- Commandes publiques appelées par le HUD React et les fenêtres modales ---

  travelTo(target: ZoneId) {
    if (target === this.zone || this.fadeMode !== 'none') return;
    this.audio.unlock();
    this.audio.tap();
    this.activeSheet = null;
    this.activeNpcId = null;
    this.path = [];
    this.intent = null;
    this.keysHeld.clear();
    this.mode = 'auto';
    this.pendingZone = target;
    this.fadeMode = 'travel-out';
    this.pushSnapshot(true);
  }

  private commitZoneTravel(target: ZoneId) {
    this.zone = target;
    this.particles = [];
    this.labels = [];
    this.tapMarkers = [];
    this.camPanOffsetX = 0;
    this.camPanOffsetY = 0;
    this.action = 'idle';
    this.animTime = 0;

    if (target === 'village') {
      this.playerX = VILLAGE_ENTRY_SPAWN.x;
      this.playerY = VILLAGE_ENTRY_SPAWN.y;
      this.facing = 'up';
      const unmet = VILLAGE_NPCS.length - this.npcTalkedToday.size;
      this.showHint(
        unmet > 0
          ? `Welcome to Cloverbrook Square · ${unmet} neighbors to greet`
          : 'Cloverbrook Square — tap any villager to chat',
      );
    } else {
      this.playerX = FARM_FROM_VILLAGE_SPAWN.x;
      this.playerY = FARM_FROM_VILLAGE_SPAWN.y;
      this.facing = 'down';
      this.showHint('Back home at Cloverpatch');
    }

    this.snapCameraImmediate();
    this.markDirtyAndSave();
  }

  cycleNpcDialogue() {
    if (!this.activeNpcId) return;
    const def = NPC_BY_ID[this.activeNpcId];
    const cursor = this.npcLineCursor[this.activeNpcId] ?? 0;
    this.activeNpcText = def.lines[cursor % def.lines.length];
    this.npcLineCursor[this.activeNpcId] = (cursor + 1) % def.lines.length;
    this.audio.tap();
    this.pushSnapshot(true);
  }

  giftActiveNpc(itemId: ItemId) {
    if (!this.activeNpcId) return;
    if (this.npcGiftedToday.has(this.activeNpcId)) return;
    if (this.inventory[itemId] <= 0) return;

    const def = NPC_BY_ID[this.activeNpcId];
    const isFav = def.favoriteItem === itemId;
    this.inventory[itemId] -= 1;
    this.npcGiftedToday.add(def.id);
    const gain = isFav ? 2 : 1;
    this.npcHearts[def.id] = Math.min(MAX_HEARTS, (this.npcHearts[def.id] ?? 0) + gain);
    this.activeNpcText = isFav ? def.favoriteThanks : def.giftThanks;

    const entity = this.villageNpcs.find((n) => n.id === def.id);
    if (entity) {
      entity.hopTimer = 0.28;
      this.spawnBurst(entity.x, entity.y - 18, isFav ? 8 : 5, isFav ? '#ffe073' : '#ff7396', 'heart', 24, -14);
      this.spawnLabel(entity.x, entity.y - 26, `+${gain} ♡`, isFav ? '#ffe57f' : '#ffd3df');
    }
    this.audio.harvest();
    this.markDirtyAndSave();
  }

  selectSeed(cropId: CropId) {
    this.audio.unlock();
    this.selectedSeed = cropId;
    this.mode = 'auto';
    this.audio.tap();
    this.markDirtyAndSave();
  }

  toggleMode() {
    if (this.zone !== 'homestead') return;
    this.audio.unlock();
    this.mode = this.mode === 'auto' ? 'till' : 'auto';
    this.audio.tap();
    this.showHint(
      this.mode === 'till'
        ? 'Till mode: tap any open grass to break new soil'
        : 'Smart tap mode restored',
    );
    this.pushSnapshot(true);
  }

  toggleZoom() {
    this.audio.unlock();
    this.zoom = this.zoom === 2 ? 3 : 2;
    this.camPanOffsetX = 0;
    this.camPanOffsetY = 0;
    this.audio.tap();
    this.pushSnapshot(true);
  }

  toggleMute() {
    const next = !this.audio.isMuted();
    this.audio.setMuted(next);
    if (!next) {
      this.audio.unlock();
      this.audio.tap();
    }
    this.markDirtyAndSave();
  }

  openSheet(sheet: SheetKind) {
    this.audio.unlock();
    this.activeSheet = sheet;
    if (sheet !== 'npc') {
      this.activeNpcId = null;
    }
    this.keysHeld.clear();
    if (sheet !== null) {
      this.audio.tap();
    }
    this.pushSnapshot(true);
  }

  buySeed(cropId: CropId, qty = 1) {
    const crop = CROP_BY_ID[cropId];
    const total = crop.seedPrice * qty;
    if (this.coins < total) {
      this.showHint(`Need ${total}g for ${qty}× ${crop.name} seeds`);
      return;
    }
    this.coins -= total;
    this.seeds[cropId] += qty;
    this.selectedSeed = cropId;
    this.audio.coin();
    this.markDirtyAndSave();
  }

  sellItem(itemId: ItemId, qty: number) {
    const owned = this.inventory[itemId];
    const amount = Math.min(owned, qty);
    if (amount <= 0) return;
    const earned = amount * ITEM_BY_ID[itemId].sellPrice;
    this.inventory[itemId] -= amount;
    this.coins += earned;
    this.audio.coin();
    const anchor = this.zone === 'village' ? VILLAGE_SHOP_BLUE_ANCHOR : SHOP_ANCHOR;
    this.spawnLabel(anchor.x, anchor.y - 34, `+${earned}g`, '#ffe57f');
    this.markDirtyAndSave();
  }

  sellAllHarvest() {
    let earned = 0;
    for (const item of ITEMS) {
      // Préserve le bois et la pierre par défaut pour ne pas bloquer la construction
      if (item.id === 'wood' || item.id === 'stone') continue;
      const count = this.inventory[item.id];
      if (count > 0) {
        earned += count * item.sellPrice;
        this.inventory[item.id] = 0;
      }
    }
    if (earned <= 0) return;
    this.coins += earned;
    this.audio.coin();
    const anchor = this.zone === 'village' ? VILLAGE_SHOP_BLUE_ANCHOR : SHOP_ANCHOR;
    this.spawnBurst(anchor.x, anchor.y - 24, 12, '#ffe073', 'sparkle', 34, -6);
    this.spawnLabel(anchor.x, anchor.y - 36, `+${earned}g!`, '#ffe57f');
    this.markDirtyAndSave();
  }

  buyUpgrade(id: UpgradeId) {
    if (this.upgrades.includes(id)) return;
    const def = UPGRADES.find((u) => u.id === id);
    if (!def) return;
    if (this.coins < def.coins || this.inventory.wood < def.wood || this.inventory.stone < def.stone) {
      return;
    }
    this.coins -= def.coins;
    this.inventory.wood -= def.wood;
    this.inventory.stone -= def.stone;
    this.upgrades.push(id);

    if (id === 'hen-clover') {
      const hen = createAnimal('animal-clover', 'Clover', 'chicken', 0, 6.4, 21.8, true);
      this.animals.push(hen);
      if (this.zone === 'homestead') this.spawnBurst(hen.x, hen.y - 8, 12, '#fff099', 'sparkle', 34, -8);
      this.showHint('Clover moved in beside the coop!');
    } else if (id === 'sheep-mochi') {
      const sheep = createAnimal('animal-mochi', 'Mochi', 'sheep', 0, 7.6, 22.8, true);
      this.animals.push(sheep);
      if (this.zone === 'homestead') this.spawnBurst(sheep.x, sheep.y - 10, 12, '#fff099', 'sparkle', 36, -8);
      this.showHint('Mochi is grazing in the meadow pasture!');
    } else if (id === 'cow-maple') {
      const cow = createAnimal('animal-maple', 'Maple', 'cow', 1, 6.2, 23.1, true);
      this.animals.push(cow);
      if (this.zone === 'homestead') this.spawnBurst(cow.x, cow.y - 10, 12, '#fff099', 'sparkle', 36, -8);
      this.showHint('Maple joined Buttercup in the pasture!');
    } else if (id === 'red-barn') {
      this.staticSolids = buildStaticSolidSet(this.upgrades);
      const bounds = getAnimalWanderBounds(true);
      for (const animal of this.animals) {
        if (animal.x > bounds.maxX) {
          animal.x = bounds.maxX - 8;
          animal.targetX = animal.x;
        }
      }
      if (this.zone === 'homestead') {
        this.spawnBurst(BARN_ANCHOR.x, BARN_ANCHOR.y - 38, 22, '#ffe393', 'sparkle', 56, -6);
      }
      this.showHint('The Red Barn stands proud in your pasture!');
    }

    this.audio.build();
    this.activeSheet = null;
    this.markDirtyAndSave();
  }

  restUntilDawn() {
    if (this.fadeMode !== 'none') return;
    this.activeSheet = null;
    this.activeNpcId = null;
    this.path = [];
    this.intent = null;
    this.fadeMode = 'sleep-out';
    this.audio.sleep();
    this.pushSnapshot(true);
  }

  private advanceToMorning() {
    this.day += 1;
    this.dayProgress = 0.08;
    this.wellUsedToday = false;
    this.npcTalkedToday.clear();
    this.npcGiftedToday.clear();

    // Accélération nocturne des pousses (nettement renforcée si arrosées à la rosée)
    for (const plot of this.plots.values()) {
      if (!plot.cropId) continue;
      const def = CROP_BY_ID[plot.cropId];
      const boost = plot.dewed ? def.growSeconds * 0.72 : def.growSeconds * 0.42;
      plot.growth = Math.min(def.growSeconds, plot.growth + boost);
      plot.dewed = false;
    }

    // Repousse des souches, rochers et champignons sauvages
    const byId = new Map(this.props.map((p) => [p.id, p]));
    for (const seed of INITIAL_HARVESTABLE_PROPS) {
      const current = byId.get(seed.id);
      if (!current) {
        this.props.push({ ...seed, hp: seed.maxHp, shakeTimer: 0, flashTimer: 0 });
      } else if (current.kind === 'stump' && current.originalTree) {
        current.kind = current.originalTree;
        current.hp = seed.maxHp;
        current.originalTree = undefined;
      }
    }

    // Réapprovisionnement matinal des productions animales
    for (const animal of this.animals) {
      animal.produceReady = true;
      animal.produceTimer = 0;
    }

    // Réveil sur le perron du chalet côté ferme
    this.zone = 'homestead';
    this.playerX = (CABIN_DOOR_TILE.tx + 0.5) * TILE_SIZE;
    this.playerY = (CABIN_DOOR_TILE.ty + 0.7) * TILE_SIZE;
    this.facing = 'down';
    this.camPanOffsetX = 0;
    this.camPanOffsetY = 0;
    this.snapCameraImmediate();
    this.audio.dawn();
    this.showHint(`Good morning — Day ${this.day} dawned clear`);
    this.markDirtyAndSave();
  }

  resetHomestead() {
    clearSave();
    const fresh = createInitialSave();
    this.applySavedState(fresh);
    this.zone = 'homestead';
    this.playerX = 8.0 * TILE_SIZE;
    this.playerY = 12.2 * TILE_SIZE;
    this.facing = 'down';
    this.path = [];
    this.intent = null;
    this.activeSheet = null;
    this.activeNpcId = null;
    this.mode = 'auto';
    this.camPanOffsetX = 0;
    this.camPanOffsetY = 0;
    this.snapCameraImmediate();
    this.showHint('Fresh meadow ready to plant');
    this.markDirtyAndSave();
  }

  private showHint(text: string) {
    this.hint = text;
    this.hintTimer = 4.2;
    this.hudDirty = true;
  }

  private spawnTapMarker(x: number, y: number, color: string) {
    this.tapMarkers.push({ x, y, life: 0.36, maxLife: 0.36, color });
  }

  private spawnBurst(
    x: number,
    y: number,
    count: number,
    color: string,
    kind: Particle['kind'],
    speed: number,
    gravity: number,
  ) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.6;
      const mag = speed * (0.45 + Math.random() * 0.65);
      this.particles.push({
        x: x + (Math.random() - 0.5) * 4,
        y: y + (Math.random() - 0.5) * 3,
        vx: Math.cos(angle) * mag,
        vy: Math.sin(angle) * mag - (kind === 'heart' ? 14 : 18),
        size: kind === 'pixel' ? 2 : 3,
        color,
        alpha: 1,
        life: 0.45 + Math.random() * 0.32,
        maxLife: 0.77,
        gravity,
        kind,
      });
    }
  }

  private spawnLabel(x: number, y: number, text: string, color: string) {
    this.labels.push({ x, y, vy: -15, text, color, life: 1.25, maxLife: 1.25 });
  }

  private frame = (ts: number) => {
    if (this.destroyed) return;
    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;
    this.update(dt);
    if (this.renderer) {
      this.renderer.render(this.ctx, this.dpr, {
        zone: this.zone,
        time: this.time,
        dayProgress: this.dayProgress,
        camX: this.camX,
        camY: this.camY,
        zoom: this.zoom,
        viewW: this.viewW,
        viewH: this.viewH,
        plots: this.plots,
        borderProps: this.borderProps,
        props: this.props,
        animals: this.animals,
        villageBorderProps: this.villageBorderProps,
        villageNpcs: this.villageNpcs,
        npcTalkedToday: this.npcTalkedToday,
        upgrades: this.upgrades,
        player: {
          x: this.playerX,
          y: this.playerY,
          facing: this.facing,
          flipX: this.flipX,
          action: this.action,
          animTime: this.animTime,
          actionDuration: this.actionDuration,
        },
        particles: this.particles,
        labels: this.labels,
        tapMarkers: this.tapMarkers,
        highlightTile:
          this.intent && 'tx' in this.intent ? { tx: this.intent.tx, ty: this.intent.ty } : null,
        wellUsedToday: this.wellUsedToday,
        screenFade: this.screenFade,
      });
    }
    this.pushSnapshot(false);
    this.rafId = requestAnimationFrame(this.frame);
  };

  private update(dt: number) {
    this.time += dt;

    // Gestion du fondu de sommeil ou de traversée de zone
    if (this.fadeMode === 'sleep-out') {
      this.screenFade = Math.min(1, this.screenFade + dt * 2.1);
      if (this.screenFade >= 1) {
        this.advanceToMorning();
        this.fadeMode = 'in';
      }
      this.hudDirty = true;
      return;
    }
    if (this.fadeMode === 'travel-out') {
      this.screenFade = Math.min(1, this.screenFade + dt * 4.4);
      if (this.screenFade >= 1) {
        if (this.pendingZone) {
          this.commitZoneTravel(this.pendingZone);
          this.pendingZone = null;
        }
        this.fadeMode = 'in';
      }
      return;
    }
    if (this.fadeMode === 'in') {
      this.screenFade = Math.max(0, this.screenFade - dt * 3.2);
      if (this.screenFade <= 0) {
        this.fadeMode = 'none';
      }
      this.hudDirty = true;
    }

    if (this.hint && this.hintTimer > 0) {
      this.hintTimer -= dt;
      if (this.hintTimer <= 0) {
        this.hint = null;
        this.hudDirty = true;
      }
    }

    // Cycle solaire doux (se stabilise au crépuscule sans pénalité d'évanouissement)
    const prevPhase = this.phaseLabel();
    if (this.activeSheet === null && this.dayProgress < 0.94) {
      this.dayProgress = Math.min(0.94, this.dayProgress + dt / DAY_DURATION_SECONDS);
      if (this.phaseLabel() !== prevPhase) {
        this.hudDirty = true;
        if (this.phaseLabel() === 'Twilight') {
          this.showHint('Dusk settled — tap the Day pill or cabin whenever you wish to rest');
        }
      }
    }

    // Les cultures continuent de pousser tranquillement pendant une visite au village
    for (const plot of this.plots.values()) {
      if (!plot.cropId) continue;
      const def = CROP_BY_ID[plot.cropId];
      if (plot.growth < def.growSeconds) {
        const rate = plot.dewed ? 2.0 : 1.0;
        plot.growth = Math.min(def.growSeconds, plot.growth + dt * rate);
      }
    }

    for (const prop of this.props) {
      if (prop.shakeTimer > 0) prop.shakeTimer = Math.max(0, prop.shakeTimer - dt);
      if (prop.flashTimer > 0) prop.flashTimer = Math.max(0, prop.flashTimer - dt);
    }

    this.updatePlayer(dt);
    this.updateAnimals(dt);
    this.updateVillagers(dt);

    // Mise à jour des particules, ondes et textes flottants
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (let i = this.tapMarkers.length - 1; i >= 0; i--) {
      const m = this.tapMarkers[i];
      m.life -= dt;
      if (m.life <= 0) this.tapMarkers.splice(i, 1);
    }
    for (let i = this.labels.length - 1; i >= 0; i--) {
      const l = this.labels[i];
      l.life -= dt;
      if (l.life <= 0) {
        this.labels.splice(i, 1);
        continue;
      }
      l.y += l.vy * dt;
      l.vy *= 0.96;
    }

    // Suivi amorti de la caméra
    const { desiredX, desiredY } = this.computeDesiredCamera();
    const smooth = 1 - Math.exp(-dt * 7.5);
    this.camX += (desiredX - this.camX) * smooth;
    this.camY += (desiredY - this.camY) * smooth;
  }

  private updatePlayer(dt: number) {
    this.animTime += dt;

    if (this.action !== 'idle' && this.action !== 'walk' && this.action !== 'run') {
      if (!this.actionEffectFired && this.animTime >= this.actionDuration * 0.52) {
        this.actionEffectFired = true;
        this.actionCallback?.();
      }
      if (this.animTime >= this.actionDuration) {
        this.action = 'idle';
        this.animTime = 0;
        this.actionCallback = null;
        if (this.intent) {
          this.executeIntent();
        }
      }
      return;
    }

    // Déplacement clavier optionnel (ZQSD / WASD / flèches)
    let kx = 0;
    let ky = 0;
    if (this.keysHeld.has('ArrowLeft') || this.keysHeld.has('KeyA')) kx -= 1;
    if (this.keysHeld.has('ArrowRight') || this.keysHeld.has('KeyD')) kx += 1;
    if (this.keysHeld.has('ArrowUp') || this.keysHeld.has('KeyW')) ky -= 1;
    if (this.keysHeld.has('ArrowDown') || this.keysHeld.has('KeyS')) ky += 1;
    if (kx !== 0 || ky !== 0) {
      const len = Math.hypot(kx, ky);
      const nextX = this.playerX + (kx / len) * PLAYER_SPEED * dt;
      const nextY = this.playerY + (ky / len) * PLAYER_SPEED * dt;
      if (!this.isTileBlocked(Math.floor(nextX / TILE_SIZE), Math.floor(this.playerY / TILE_SIZE))) {
        this.playerX = nextX;
      }
      if (!this.isTileBlocked(Math.floor(this.playerX / TILE_SIZE), Math.floor(nextY / TILE_SIZE))) {
        this.playerY = nextY;
      }
      this.faceToward(this.playerX + kx, this.playerY + ky);
      this.action = 'run';
      this.tickFootstep(dt);
      this.checkStepGateTrigger();
      return;
    }

    if (this.path.length > 0) {
      const next = this.path[0];
      const tx = (next.tx + 0.5) * TILE_SIZE;
      const ty = (next.ty + 0.62) * TILE_SIZE;
      const dx = tx - this.playerX;
      const dy = ty - this.playerY;
      const dist = Math.hypot(dx, dy);
      const step = PLAYER_SPEED * dt;
      this.faceToward(tx, ty);
      this.action = this.path.length > 2 ? 'run' : 'walk';
      this.tickFootstep(dt);
      if (dist <= step) {
        this.playerX = tx;
        this.playerY = ty;
        this.path.shift();
      } else {
        this.playerX += (dx / dist) * step;
        this.playerY += (dy / dist) * step;
      }
      return;
    }

    if (this.intent) {
      this.executeIntent();
    } else if (this.action !== 'idle') {
      this.action = 'idle';
      this.animTime = 0;
    }
  }

  // Déclenche la transition si le joueur traverse une sortie à pied au clavier
  private checkStepGateTrigger() {
    const pt = this.playerTile();
    if (this.zone === 'homestead' && FARM_NORTH_GATE_TILES.some((g) => g.tx === pt.tx && g.ty === pt.ty)) {
      this.travelTo('village');
    } else if (this.zone === 'village' && VILLAGE_SOUTH_GATE_TILES.some((g) => g.tx === pt.tx && g.ty === pt.ty)) {
      this.travelTo('homestead');
    }
  }

  private tickFootstep(dt: number) {
    this.stepTimer -= dt;
    if (this.stepTimer <= 0) {
      this.stepTimer = 0.28;
      this.audio.step();
    }
  }

  private updateAnimals(dt: number) {
    const bounds = getAnimalWanderBounds(this.upgrades.includes('red-barn'));
    for (const animal of this.animals) {
      animal.animTime += dt;
      if (animal.petCooldown > 0) animal.petCooldown -= dt;
      if (animal.hopTimer > 0) animal.hopTimer = Math.max(0, animal.hopTimer - dt);

      if (!animal.produceReady) {
        animal.produceTimer -= dt;
        if (animal.produceTimer <= 0) {
          animal.produceReady = true;
          if (this.zone === 'homestead') {
            this.spawnBurst(animal.x, animal.y - 16, 4, '#fff4b0', 'sparkle', 14, -8);
          }
        }
      }

      animal.behaviorTimer -= dt;
      if (animal.behavior === 'walk') {
        const dx = animal.targetX - animal.x;
        const dy = animal.targetY - animal.y;
        const dist = Math.hypot(dx, dy);
        const speed = animal.kind === 'chicken' ? 19 : 12;
        if (dist <= speed * dt || animal.behaviorTimer <= 0) {
          animal.behavior = Math.random() < 0.55 ? 'eat' : 'idle';
          animal.behaviorTimer = 2.2 + Math.random() * 2.8;
          animal.animTime = 0;
        } else {
          animal.x += (dx / dist) * speed * dt;
          animal.y += (dy / dist) * speed * dt;
          if (Math.abs(dx) > Math.abs(dy)) {
            animal.facing = 'side';
            animal.flipX = dx < 0;
          } else {
            animal.facing = dy > 0 ? 'down' : 'up';
          }
        }
      } else if (animal.behaviorTimer <= 0) {
        const roll = Math.random();
        animal.animTime = 0;
        if (roll < 0.48) {
          animal.behavior = 'walk';
          animal.behaviorTimer = 2.4 + Math.random() * 2.4;
          animal.targetX = clamp(animal.x + (Math.random() - 0.5) * 68, bounds.minX, bounds.maxX);
          animal.targetY = clamp(animal.y + (Math.random() - 0.5) * 42, bounds.minY, bounds.maxY);
        } else if (roll < 0.78) {
          animal.behavior = 'eat';
          animal.behaviorTimer = 2.6 + Math.random() * 2.4;
        } else if (roll < 0.92) {
          animal.behavior = 'sit';
          animal.behaviorTimer = 3.2 + Math.random() * 2.8;
        } else {
          animal.behavior = 'idle';
          animal.behaviorTimer = 1.8 + Math.random() * 2;
        }
      }
    }
  }

  // Promenade paisible des 7 PNJ dans leur secteur respectif du village
  private updateVillagers(dt: number) {
    for (const npc of this.villageNpcs) {
      npc.animTime += dt;
      if (npc.hopTimer > 0) npc.hopTimer = Math.max(0, npc.hopTimer - dt);

      // Le PNJ reste immobile face au joueur pendant la conversation
      if (this.activeNpcId === npc.id) {
        npc.behavior = 'idle';
        continue;
      }

      const def = NPC_BY_ID[npc.id];
      npc.behaviorTimer -= dt;
      if (npc.behavior === 'walk') {
        const dx = npc.targetX - npc.x;
        const dy = npc.targetY - npc.y;
        const dist = Math.hypot(dx, dy);
        const speed = 18;
        if (dist <= speed * dt || npc.behaviorTimer <= 0) {
          npc.behavior = 'idle';
          npc.behaviorTimer = 2.6 + Math.random() * 3.4;
          npc.animTime = 0;
          if (Math.random() < 0.45) npc.facing = 'down';
        } else {
          const nx = npc.x + (dx / dist) * speed * dt;
          const ny = npc.y + (dy / dist) * speed * dt;
          if (this.villageSolids.has(tileKey(Math.floor(nx / TILE_SIZE), Math.floor(ny / TILE_SIZE)))) {
            npc.behavior = 'idle';
            npc.behaviorTimer = 1.8;
          } else {
            npc.x = nx;
            npc.y = ny;
            if (Math.abs(dx) > Math.abs(dy)) {
              npc.facing = 'side';
              npc.flipX = dx < 0;
            } else {
              npc.facing = dy > 0 ? 'down' : 'up';
            }
          }
        }
      } else if (npc.behaviorTimer <= 0) {
        npc.animTime = 0;
        if (Math.random() < 0.56) {
          const minX = def.wander.minTx * TILE_SIZE;
          const maxX = def.wander.maxTx * TILE_SIZE;
          const minY = def.wander.minTy * TILE_SIZE;
          const maxY = def.wander.maxTy * TILE_SIZE;
          npc.targetX = minX + Math.random() * (maxX - minX);
          npc.targetY = minY + Math.random() * (maxY - minY);
          npc.behavior = 'walk';
          npc.behaviorTimer = 2.4 + Math.random() * 2.8;
        } else {
          npc.behavior = 'idle';
          npc.behaviorTimer = 2.2 + Math.random() * 2.6;
        }
      }
    }
  }

  private phaseLabel(): DayPhase {
    if (this.dayProgress < 0.28) return 'Morning';
    if (this.dayProgress < 0.6) return 'Midday';
    if (this.dayProgress < 0.8) return 'Golden Hour';
    return 'Twilight';
  }

  private buildActiveNpcSnapshot(): ActiveNpcDialogue | null {
    if (!this.activeNpcId) return null;
    const def = NPC_BY_ID[this.activeNpcId];
    return {
      id: def.id,
      name: def.name,
      role: def.role,
      spriteKey: def.spriteKey,
      accent: def.accent,
      hearts: this.npcHearts[def.id] ?? 0,
      favoriteName: ITEM_BY_ID[def.favoriteItem].name,
      text: this.activeNpcText,
      opensMarket: Boolean(def.opensMarket),
      giftedToday: this.npcGiftedToday.has(def.id),
    };
  }

  private markDirtyAndSave() {
    this.hudDirty = true;
    this.pushSnapshot(true);
    this.scheduleSave();
  }

  private pushSnapshot(force: boolean) {
    const now = performance.now();
    if (!force && (!this.hudDirty || now - this.lastHudPush < 120)) return;
    this.hudDirty = false;
    this.lastHudPush = now;

    let bagCount = 0;
    let sellableValue = 0;
    for (const item of ITEMS) {
      const count = this.inventory[item.id];
      bagCount += count;
      if (item.id !== 'wood' && item.id !== 'stone') {
        sellableValue += count * item.sellPrice;
      }
    }

    this.onSnapshot({
      ready: this.ready,
      zone: this.zone,
      zoneTitle: this.zone === 'village' ? 'Cloverbrook' : 'Homestead',
      day: this.day,
      phaseLabel: this.phaseLabel(),
      coins: this.coins,
      wood: this.inventory.wood,
      stone: this.inventory.stone,
      selectedSeed: this.selectedSeed,
      seeds: { ...this.seeds },
      inventory: { ...this.inventory },
      bagCount,
      sellableValue,
      mode: this.mode,
      zoom: this.zoom,
      muted: this.audio.isMuted(),
      activeSheet: this.activeSheet,
      activeNpc: this.buildActiveNpcSnapshot(),
      unmetTodayCount: VILLAGE_NPCS.length - this.npcTalkedToday.size,
      upgrades: [...this.upgrades],
      hint: this.hint,
      totalHarvested: this.totalHarvested,
      sleepTransition: this.screenFade,
    });
  }
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
