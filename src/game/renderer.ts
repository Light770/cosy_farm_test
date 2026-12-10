import type { AssetKey, SpriteBank } from './assets';
import {
  ANIMAL_SPECS,
  CHAR_ANCHOR_X,
  CHAR_ANCHOR_Y,
  CHAR_FRAME_H,
  CHAR_FRAME_W,
  CROP_BY_ID,
  getCropSourceRect,
  PLAYER_ACTION_FRAMES,
  TILE_SIZE,
  WORLD_COLS,
  WORLD_HEIGHT,
  WORLD_ROWS,
  WORLD_WIDTH,
} from './catalog';
import type {
  AnimalEntity,
  Facing,
  FloatingLabel,
  Particle,
  PlayerAction,
  PlotState,
  TapMarker,
  UpgradeId,
  WorldProp,
} from './types';
import {
  BARN_ANCHOR,
  BUSH_DECOS,
  CABIN_ANCHOR,
  CAMPFIRE_TILE,
  COOP_ANCHOR,
  DIRT_PATH_TILES,
  GARDEN_BOUNDS,
  GROUND_DECOS,
  PASTURE_FENCES,
  PASTURE_PROPS,
  SHOP_ANCHOR,
  tileKey,
  WELL_ANCHOR,
} from './world';

export interface RenderPlayerState {
  x: number;
  y: number;
  facing: Facing;
  flipX: boolean;
  action: PlayerAction;
  animTime: number;
  actionDuration: number;
}

export interface RenderState {
  time: number;
  dayProgress: number;
  camX: number;
  camY: number;
  zoom: number;
  viewW: number;
  viewH: number;
  plots: Map<string, PlotState>;
  borderProps: WorldProp[];
  props: WorldProp[];
  animals: AnimalEntity[];
  upgrades: UpgradeId[];
  player: RenderPlayerState;
  particles: Particle[];
  labels: FloatingLabel[];
  tapMarkers: TapMarker[];
  highlightTile: { tx: number; ty: number } | null;
  wellUsedToday: boolean;
  sleepFade: number;
}

interface AutotileSpec {
  outerCol: number;
  outerRow: number;
  innerCol: number;
  innerRow: number;
}

const PATH_AUTOTILE: AutotileSpec = { outerCol: 11, outerRow: 0, innerCol: 13, innerRow: 3 };
const SOIL_AUTOTILE: AutotileSpec = { outerCol: 2, outerRow: 8, innerCol: 0, innerRow: 8 };
const GRASS_HEX = '#75A743';

const FIREFLIES = Array.from({ length: 14 }, (_, i) => ({
  baseX: 38 + ((i * 59) % (WORLD_WIDTH - 76)),
  baseY: 110 + ((i * 73) % (WORLD_HEIGHT - 160)),
  phase: i * 1.37,
  rx: 10 + (i % 4) * 4,
  ry: 6 + (i % 3) * 4,
}));

export class HomesteadRenderer {
  private staticGround: HTMLCanvasElement;

  constructor(private sprites: SpriteBank) {
    this.staticGround = document.createElement('canvas');
    this.staticGround.width = WORLD_WIDTH;
    this.staticGround.height = WORLD_HEIGHT;
    this.bakeStaticGround();
  }

  private drawAutotile(
    ctx: CanvasRenderingContext2D,
    tx: number,
    ty: number,
    hasTile: (x: number, y: number) => boolean,
    spec: AutotileSpec,
  ) {
    const sheet = this.sprites['tiles/meadow'];
    const ox = spec.outerCol * TILE_SIZE;
    const oy = spec.outerRow * TILE_SIZE;
    const ix = spec.innerCol * TILE_SIZE;
    const iy = spec.innerRow * TILE_SIZE;
    const dx = tx * TILE_SIZE;
    const dy = ty * TILE_SIZE;

    const n = hasTile(tx, ty - 1);
    const s = hasTile(tx, ty + 1);
    const w = hasTile(tx - 1, ty);
    const e = hasTile(tx + 1, ty);
    const nw = hasTile(tx - 1, ty - 1);
    const ne = hasTile(tx + 1, ty - 1);
    const sw = hasTile(tx - 1, ty + 1);
    const se = hasTile(tx + 1, ty + 1);

    // Top-left 8x8
    const tl = !n && !w ? [ox, oy] : !n ? [ox + 16, oy] : !w ? [ox, oy + 16] : nw ? [ox + 16, oy + 16] : [ix + 16, iy + 16];
    // Top-right 8x8
    const tr = !n && !e ? [ox + 40, oy] : !n ? [ox + 24, oy] : !e ? [ox + 40, oy + 16] : ne ? [ox + 24, oy + 16] : [ix + 8, iy + 16];
    // Bottom-left 8x8
    const bl = !s && !w ? [ox, oy + 40] : !s ? [ox + 16, oy + 40] : !w ? [ox, oy + 24] : sw ? [ox + 16, oy + 24] : [ix + 16, iy + 8];
    // Bottom-right 8x8
    const br = !s && !e ? [ox + 40, oy + 40] : !s ? [ox + 24, oy + 40] : !e ? [ox + 40, oy + 24] : se ? [ox + 24, oy + 24] : [ix + 8, iy + 8];

    ctx.drawImage(sheet, tl[0], tl[1], 8, 8, dx, dy, 8, 8);
    ctx.drawImage(sheet, tr[0], tr[1], 8, 8, dx + 8, dy, 8, 8);
    ctx.drawImage(sheet, bl[0], bl[1], 8, 8, dx, dy + 8, 8, 8);
    ctx.drawImage(sheet, br[0], br[1], 8, 8, dx + 8, dy + 8, 8, 8);
  }

  private bakeStaticGround() {
    const ctx = this.staticGround.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    const sheet = this.sprites['tiles/meadow'];
    ctx.fillStyle = GRASS_HEX;
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // Subtle sunlit micro-texture across grass so open meadow feels tactile, not flat plastic
    for (let ty = 0; ty < WORLD_ROWS; ty++) {
      for (let tx = 0; tx < WORLD_COLS; tx++) {
        const hash = ((tx * 374761393 + ty * 668265263) >>> 0) % 100;
        const bx = tx * TILE_SIZE;
        const by = ty * TILE_SIZE;
        if (hash < 24) {
          ctx.fillStyle = '#6B9C3C';
          ctx.fillRect(bx + 3 + (hash % 7), by + 5 + ((hash * 3) % 6), 1, 2);
          ctx.fillRect(bx + 5 + (hash % 7), by + 6 + ((hash * 3) % 6), 1, 1);
        } else if (hash < 40) {
          ctx.fillStyle = '#82B54C';
          ctx.fillRect(bx + 2 + (hash % 9), by + 4 + ((hash * 5) % 8), 2, 1);
          ctx.fillRect(bx + 3 + (hash % 9), by + 3 + ((hash * 5) % 8), 1, 1);
        }
      }
    }

    // Gentle sunlit clover wash delineating the fertile homestead garden zone
    const gx = GARDEN_BOUNDS.minX * TILE_SIZE - 2;
    const gy = GARDEN_BOUNDS.minY * TILE_SIZE - 2;
    const gw = (GARDEN_BOUNDS.maxX - GARDEN_BOUNDS.minX + 1) * TILE_SIZE + 4;
    const gh = (GARDEN_BOUNDS.maxY - GARDEN_BOUNDS.minY + 1) * TILE_SIZE + 4;
    ctx.fillStyle = 'rgba(219, 232, 130, 0.18)';
    ctx.fillRect(gx, gy, gw, gh);
    ctx.strokeStyle = 'rgba(72, 108, 38, 0.42)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.strokeRect(gx + 0.5, gy + 0.5, gw - 1, gh - 1);
    ctx.setLineDash([]);

    // Dirt paths via organic 8x8 autotiling
    const hasPath = (x: number, y: number) => DIRT_PATH_TILES.has(tileKey(x, y));
    for (const key of DIRT_PATH_TILES) {
      const [tx, ty] = key.split(',').map(Number);
      this.drawAutotile(ctx, tx, ty, hasPath, PATH_AUTOTILE);
    }

    // Direct 3x3 pond from tiles/meadow.png (cols 2..4, rows 3..5)
    ctx.drawImage(sheet, 32, 48, 48, 48, 2 * TILE_SIZE, 11 * TILE_SIZE, 48, 48);

    // Flowers, pebbles, lily pads, cattail
    for (const deco of GROUND_DECOS) {
      ctx.drawImage(
        sheet,
        deco.sc * TILE_SIZE,
        deco.sr * TILE_SIZE,
        TILE_SIZE,
        TILE_SIZE,
        deco.tx * TILE_SIZE,
        deco.ty * TILE_SIZE,
        TILE_SIZE,
        TILE_SIZE,
      );
    }

    // Tiny subtle timber corner pegs bracketing the garden clearing
    const corners = [
      [gx - 1, gy - 1],
      [gx + gw - 3, gy - 1],
      [gx - 1, gy + gh - 3],
      [gx + gw - 3, gy + gh - 3],
    ];
    for (const [cx, cy] of corners) {
      ctx.fillStyle = '#3b2416';
      ctx.fillRect(cx, cy, 4, 4);
      ctx.fillStyle = '#a86b3e';
      ctx.fillRect(cx + 1, cy + 1, 2, 2);
    }
  }

  render(ctx: CanvasRenderingContext2D, dpr: number, state: RenderState) {
    const { viewW, viewH, zoom, camX, camY, time } = state;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;

    // Lush deep canopy fill outside world borders on ultra-tall screens
    ctx.fillStyle = '#3c5d2c';
    ctx.fillRect(0, 0, viewW, viewH);

    // Camera transform snapped cleanly to device pixels to prevent sprite shimmering
    const offsetX = Math.round((viewW / 2 - camX * zoom) * dpr) / dpr;
    const offsetY = Math.round((viewH / 2 - camY * zoom) * dpr) / dpr;
    ctx.translate(offsetX, offsetY);
    ctx.scale(zoom, zoom);

    // 1. Baked grass, dirt paths, pond, flowers
    ctx.drawImage(this.staticGround, 0, 0);

    // 2. Animated pond water ripples
    const dotFrame = (Math.floor(time * 3.5) % 5) + 1;
    const dotFrameAlt = (Math.floor(time * 3.5 + 2) % 5) + 1;
    ctx.globalAlpha = 0.72;
    ctx.drawImage(this.sprites[`tiles/water-dot-${dotFrame}` as AssetKey], 3 * TILE_SIZE - 2, 11 * TILE_SIZE + 8);
    ctx.drawImage(this.sprites[`tiles/water-dot-${dotFrameAlt}` as AssetKey], 3 * TILE_SIZE + 8, 12 * TILE_SIZE + 4);
    ctx.globalAlpha = 1;

    // 3. Dynamic tilled soil plots
    const hasPlot = (x: number, y: number) => state.plots.has(tileKey(x, y));
    for (const plot of state.plots.values()) {
      this.drawAutotile(ctx, plot.x, plot.y, hasPlot, SOIL_AUTOTILE);
      if (plot.dewed) {
        const px = plot.x * TILE_SIZE;
        const py = plot.y * TILE_SIZE;
        ctx.fillStyle = 'rgba(28, 16, 10, 0.27)';
        ctx.fillRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
        // Tiny glistening morning-dew sheen pixel
        const glint = Math.sin(time * 3.2 + plot.x * 1.7 + plot.y * 2.3) > 0.35;
        if (glint) {
          ctx.fillStyle = 'rgba(182, 232, 255, 0.78)';
          ctx.fillRect(px + 4, py + 11, 2, 1);
          ctx.fillRect(px + 11, py + 5, 1, 1);
        }
      }
    }

    // 4. Target tile highlight & tap ripple
    if (state.highlightTile) {
      const hx = state.highlightTile.tx * TILE_SIZE;
      const hy = state.highlightTile.ty * TILE_SIZE;
      const pulse = 0.55 + Math.sin(time * 7) * 0.25;
      ctx.strokeStyle = `rgba(255, 248, 214, ${pulse.toFixed(2)})`;
      ctx.lineWidth = 1;
      ctx.strokeRect(hx + 0.5, hy + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);
    }

    for (const marker of state.tapMarkers) {
      const t = 1 - marker.life / marker.maxLife;
      const radius = 2.5 + t * 6.5;
      ctx.save();
      ctx.globalAlpha = (1 - t) * 0.85;
      ctx.strokeStyle = marker.color;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(marker.x, marker.y, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 5. Y-sorted actors, crops, buildings, fences, and props
    const drawList: Array<{ sortY: number; draw: () => void }> = [];
    const hasBarn = state.upgrades.includes('red-barn');
    const dusk = smoothstep(0.55, 0.95, state.dayProgress);

    // Crops
    const cropSheet = this.sprites['farm/crops'];
    for (const plot of state.plots.values()) {
      if (!plot.cropId) continue;
      const def = CROP_BY_ID[plot.cropId];
      const ratio = Math.min(1, plot.growth / def.growSeconds);
      const stage = (ratio >= 1 ? 3 : ratio >= 0.66 ? 2 : ratio >= 0.33 ? 1 : 0) as 0 | 1 | 2 | 3;
      const rect = getCropSourceRect(plot.cropId, stage);
      const isRipe = stage === 3;
      const bob = isRipe ? Math.round(Math.sin(time * 4.2 + plot.x + plot.y) * 0.7) : 0;
      const px = plot.x * TILE_SIZE;
      const py = plot.y * TILE_SIZE - 2 + bob;

      drawList.push({
        sortY: plot.y * TILE_SIZE + 12,
        draw: () => {
          ctx.drawImage(cropSheet, rect.sx, rect.sy, rect.sw, rect.sh, px, py, 16, 16);
          if (isRipe) {
            const tw = (Math.sin(time * 5.2 + plot.x * 2.1 + plot.y) + 1) * 0.5;
            if (tw > 0.45) {
              const sx = px + 11;
              const sy = py + 1;
              ctx.fillStyle = '#fff9d6';
              ctx.fillRect(sx, sy - 1, 1, 3);
              ctx.fillRect(sx - 1, sy, 3, 1);
            }
          }
        },
      });
    }

    // Cabin (with warm window glow at dusk + animated chimney smoke)
    drawList.push({
      sortY: CABIN_ANCHOR.y - 4,
      draw: () => {
        const img = this.sprites['structures/cabin'];
        const x = Math.round(CABIN_ANCHOR.x - img.width / 2);
        const y = Math.round(CABIN_ANCHOR.y - img.height);
        ctx.drawImage(img, x, y);
        if (dusk > 0.05) {
          ctx.save();
          ctx.globalAlpha = dusk * 0.88;
          ctx.fillStyle = '#ffcb6b';
          // Main right window glass
          ctx.fillRect(x + 47, y + 69, 21, 13);
          ctx.fillStyle = '#5c3118';
          ctx.fillRect(x + 57, y + 69, 1, 13);
          ctx.fillRect(x + 47, y + 75, 21, 1);
          // Attic round window glint
          ctx.fillStyle = '#ffd984';
          ctx.fillRect(x + 38, y + 48, 7, 7);
          ctx.fillStyle = '#5c3118';
          ctx.fillRect(x + 41, y + 48, 1, 7);
          ctx.fillRect(x + 38, y + 51, 7, 1);
          ctx.restore();
        }
        const smokeIdx = (Math.floor(time * 5.5) % 8) + 1;
        const smoke = this.sprites[`props/smoke-${smokeIdx}` as AssetKey];
        ctx.save();
        ctx.globalAlpha = 0.72;
        ctx.drawImage(smoke, x + 3, y - 22);
        ctx.restore();
      },
    });

    // Market stall with Mara peeking warmly behind the open counter
    drawList.push({
      sortY: SHOP_ANCHOR.y - 5,
      draw: () => {
        const img = this.sprites['structures/shop'];
        const sx = Math.round(SHOP_ANCHOR.x - img.width / 2);
        const sy = Math.round(SHOP_ANCHOR.y - img.height);

        const npc = this.sprites['npcs/shopkeeper'];
        const frame = Math.floor(time * 4) % 4;
        ctx.drawImage(
          npc,
          frame * CHAR_FRAME_W,
          1 * CHAR_FRAME_H,
          CHAR_FRAME_W,
          CHAR_FRAME_H,
          Math.round(SHOP_ANCHOR.x - CHAR_ANCHOR_X),
          Math.round(SHOP_ANCHOR.y - 10 - CHAR_ANCHOR_Y),
          CHAR_FRAME_W,
          CHAR_FRAME_H,
        );
        ctx.drawImage(img, sx, sy);

        // Cozy display turnip & golden coin charm on left/right of counter ledge
        const turnipRect = getCropSourceRect('turnip', 3);
        ctx.drawImage(cropSheet, turnipRect.sx, turnipRect.sy, 16, 16, sx + 12, sy + 33, 10, 10);
        const pumpkinRect = getCropSourceRect('pumpkin', 3);
        ctx.drawImage(cropSheet, pumpkinRect.sx, pumpkinRect.sy, 16, 16, sx + 28, sy + 33, 10, 10);
      },
    });

    // Stone well (with soft shimmer when daily dew blessing is ready)
    drawList.push({
      sortY: WELL_ANCHOR.y - 6,
      draw: () => {
        const img = this.sprites['structures/well'];
        const wx = Math.round(WELL_ANCHOR.x - img.width / 2);
        const wy = Math.round(WELL_ANCHOR.y - img.height);
        ctx.drawImage(img, wx, wy);
        if (!state.wellUsedToday) {
          const floatY = Math.round(Math.sin(time * 3.6) * 1.5);
          this.drawBubble(ctx, Math.round(WELL_ANCHOR.x), wy + 4 + floatY, 'dew');
        }
      },
    });

    // Crackling campfire
    drawList.push({
      sortY: (CAMPFIRE_TILE.ty + 0.8) * TILE_SIZE,
      draw: () => {
        const base = this.sprites['props/campfire'];
        const fireIdx = (Math.floor(time * 9) % 5) + 1;
        const fire = this.sprites[`props/fire-${fireIdx}` as AssetKey];
        const cx = (CAMPFIRE_TILE.tx + 0.5) * TILE_SIZE;
        const cy = (CAMPFIRE_TILE.ty + 0.72) * TILE_SIZE;
        ctx.drawImage(base, Math.round(cx - base.width / 2), Math.round(cy - base.height / 2));
        ctx.drawImage(fire, Math.round(cx - fire.width / 2), Math.round(cy - fire.height + 7));
      },
    });

    // Chicken coop
    drawList.push({
      sortY: COOP_ANCHOR.y - 4,
      draw: () => {
        const img = this.sprites['structures/coop'];
        ctx.drawImage(img, Math.round(COOP_ANCHOR.x - img.width / 2), Math.round(COOP_ANCHOR.y - img.height));
      },
    });

    // Optional Red Barn expansion
    if (hasBarn) {
      drawList.push({
        sortY: BARN_ANCHOR.y - 6,
        draw: () => {
          const img = this.sprites['structures/barn'];
          ctx.drawImage(img, Math.round(BARN_ANCHOR.x - img.width / 2), Math.round(BARN_ANCHOR.y - img.height));
        },
      });
    }

    // Pasture props (hay bales & trough)
    for (const pp of PASTURE_PROPS) {
      if (pp.hideWhenBarn && hasBarn) continue;
      const img = this.sprites[pp.key];
      const px = pp.tx * TILE_SIZE;
      const py = (pp.ty + 0.7) * TILE_SIZE;
      drawList.push({
        sortY: py,
        draw: () => {
          ctx.drawImage(img, Math.round(px - img.width / 2), Math.round(py - img.height));
        },
      });
    }

    // Decorative bushes
    const bushImg = this.sprites['props/bush'];
    for (const b of BUSH_DECOS) {
      drawList.push({
        sortY: b.y,
        draw: () => {
          ctx.drawImage(bushImg, Math.round(b.x - bushImg.width / 2), Math.round(b.y - bushImg.height + 3));
        },
      });
    }

    // Wooden pasture fence
    const fenceSheet = this.sprites['tiles/fence'];
    for (const f of PASTURE_FENCES) {
      let sx = 0;
      let sy = 0;
      if (f.kind === 'top') {
        sx = (f.tx % 2) * 16;
        sy = 0;
      } else if (f.kind === 'bottom') {
        sx = (f.tx % 2) * 16;
        sy = 48;
      } else if (f.kind === 'left') {
        sx = 0;
        sy = f.ty % 2 === 0 ? 16 : 32;
      } else {
        sx = 80;
        sy = f.ty % 2 === 0 ? 16 : 32;
      }
      drawList.push({
        sortY: f.ty * TILE_SIZE + (f.kind === 'top' ? 11 : 14),
        draw: () => {
          ctx.drawImage(fenceSheet, sx, sy, 16, 16, f.tx * TILE_SIZE, f.ty * TILE_SIZE, 16, 16);
        },
      });
    }

    // Trees, stumps, rocks, forage mushrooms
    const allProps = [...state.borderProps, ...state.props];
    for (const prop of allProps) {
      const fx = (prop.tx + 0.5) * TILE_SIZE;
      const fy = (prop.ty + 0.85) * TILE_SIZE;
      const shakeX = prop.shakeTimer > 0 ? Math.sin(prop.shakeTimer * 52) * 2.2 : 0;

      drawList.push({
        sortY: fy,
        draw: () => {
          if (prop.kind === 'mushroom-red' || prop.kind === 'mushroom-brown') {
            const sr = prop.kind === 'mushroom-red' ? 1 : 2;
            const bob = Math.sin(time * 2.6 + prop.tx) * 0.4;
            ctx.drawImage(
              this.sprites['tiles/meadow'],
              16,
              sr * 16,
              16,
              16,
              Math.round(fx - 8),
              Math.round(fy - 14 + bob),
              16,
              16,
            );
            return;
          }
          const key = propAssetKey(prop.kind);
          const img = this.sprites[key];
          const dx = Math.round(fx - img.width / 2 + shakeX);
          const dy = Math.round(fy - img.height + (prop.kind === 'oak' ? 5 : 4));
          ctx.save();
          if (prop.flashTimer > 0) {
            ctx.filter = 'brightness(1.75)';
          }
          ctx.drawImage(img, dx, dy);
          ctx.restore();

          // Tiny minimal durability pips only while actively damaged
          if (!prop.border && prop.hp < prop.maxHp && prop.hp > 0) {
            const totalW = prop.maxHp * 4 + (prop.maxHp - 1) * 1;
            const bx = Math.round(fx - totalW / 2);
            const by = Math.round(fy + 2);
            for (let i = 0; i < prop.maxHp; i++) {
              ctx.fillStyle = '#241811';
              ctx.fillRect(bx + i * 5 - 0.5, by - 0.5, 4, 3);
              ctx.fillStyle = i < prop.hp ? '#f6d56a' : '#57463a';
              ctx.fillRect(bx + i * 5, by, 3, 2);
            }
          }
        },
      });
    }

    // Wandering farm animals
    for (const animal of state.animals) {
      drawList.push({
        sortY: animal.y,
        draw: () => this.drawAnimal(ctx, animal, time),
      });
    }

    // Player character
    drawList.push({
      sortY: state.player.y,
      draw: () => this.drawPlayer(ctx, state.player),
    });

    drawList.sort((a, b) => a.sortY - b.sortY);
    for (const item of drawList) {
      item.draw();
    }

    // 6. Particles
    for (const pt of state.particles) {
      const lifeRatio = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = pt.alpha * lifeRatio;
      if (pt.kind === 'heart') {
        this.drawPixelHeart(ctx, Math.round(pt.x), Math.round(pt.y), pt.color);
      } else if (pt.kind === 'sparkle') {
        const px = Math.round(pt.x);
        const py = Math.round(pt.y);
        ctx.fillStyle = pt.color;
        ctx.fillRect(px, py - 2, 1, 5);
        ctx.fillRect(px - 2, py, 5, 1);
      } else if (pt.kind === 'droplet') {
        const px = Math.round(pt.x);
        const py = Math.round(pt.y);
        ctx.fillStyle = pt.color;
        ctx.fillRect(px, py, 2, 3);
        ctx.fillStyle = '#e7f9ff';
        ctx.fillRect(px, py, 1, 1);
      } else if (pt.kind === 'ring') {
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (1.8 - lifeRatio), 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = pt.color;
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
      }
      ctx.restore();
    }

    // 7. Ambient golden hour / twilight wash + cozy warm light pools & fireflies
    this.drawAtmosphere(ctx, state.dayProgress, time);

    // 8. Floating crisp harvest/gain labels (rendered above twilight tint for legibility)
    ctx.save();
    ctx.font = 'bold 7px ui-rounded, "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const label of state.labels) {
      const alpha = Math.min(1, (label.life / label.maxLife) * 1.6);
      ctx.globalAlpha = alpha;
      const lx = Math.round(label.x);
      const ly = Math.round(label.y);
      ctx.fillStyle = 'rgba(28, 18, 12, 0.88)';
      ctx.fillText(label.text, lx, ly + 0.8);
      ctx.fillText(label.text, lx + 0.6, ly);
      ctx.fillText(label.text, lx - 0.6, ly);
      ctx.fillStyle = label.color;
      ctx.fillText(label.text, lx, ly);
    }
    ctx.restore();

    // 9. Sleep-to-dawn warm fade veil
    if (state.sleepFade > 0.005) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = `rgba(24, 20, 38, ${state.sleepFade.toFixed(3)})`;
      ctx.fillRect(0, 0, viewW, viewH);
    }
  }

  private drawPlayer(ctx: CanvasRenderingContext2D, player: RenderPlayerState) {
    const key = `player/${player.action}-${player.facing}` as AssetKey;
    const sheet = this.sprites[key];
    const frames = PLAYER_ACTION_FRAMES[player.action][player.facing];
    let idx: number;
    if (player.action === 'idle') {
      idx = frames[Math.floor(player.animTime * 4.5) % frames.length];
    } else if (player.action === 'walk') {
      idx = frames[Math.floor(player.animTime * 8) % frames.length];
    } else if (player.action === 'run') {
      idx = frames[Math.floor(player.animTime * 11) % frames.length];
    } else {
      const progress = Math.min(0.999, player.animTime / Math.max(0.05, player.actionDuration));
      idx = frames[Math.floor(progress * frames.length)];
    }

    const px = Math.round(player.x);
    const py = Math.round(player.y);

    // Soft grounded shadow ellipse
    ctx.fillStyle = 'rgba(28, 36, 18, 0.34)';
    ctx.beginPath();
    ctx.ellipse(px, py - 1, 6, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(px, py);
    if (player.flipX && player.facing === 'side') {
      ctx.scale(-1, 1);
    }
    ctx.drawImage(
      sheet,
      idx * CHAR_FRAME_W,
      0,
      CHAR_FRAME_W,
      CHAR_FRAME_H,
      -CHAR_ANCHOR_X,
      -CHAR_ANCHOR_Y,
      CHAR_FRAME_W,
      CHAR_FRAME_H,
    );
    ctx.restore();
  }

  private drawAnimal(ctx: CanvasRenderingContext2D, animal: AnimalEntity, time: number) {
    const spec = ANIMAL_SPECS[animal.kind];
    const key: AssetKey =
      animal.kind === 'cow' && animal.variant === 1
        ? 'animals/cow-alt'
        : (`animals/${animal.kind}` as AssetKey);
    const sheet = this.sprites[key];

    const dirOffset = animal.facing === 'side' ? 0 : animal.facing === 'down' ? 1 : 2;
    let row = 1 + dirOffset;
    let frameCount = 4;
    let fps = 4;

    if (animal.behavior === 'walk') {
      row = 4 + dirOffset;
      frameCount = spec.walkFrames[animal.facing];
      fps = 7.5;
    } else if (animal.behavior === 'eat') {
      row = 7 + dirOffset;
      frameCount = spec.eatFrames[animal.facing];
      fps = 5.5;
    } else if (animal.behavior === 'sit') {
      row = 10 + dirOffset;
      frameCount = 4;
      fps = 3;
    }

    const col = Math.floor(animal.animTime * fps) % frameCount;
    const hopOffset = animal.hopTimer > 0 ? Math.sin((animal.hopTimer / 0.28) * Math.PI) * 5 : 0;
    const ax = Math.round(animal.x);
    const ay = Math.round(animal.y);

    // Subtle ground shadow
    ctx.fillStyle = 'rgba(28, 36, 18, 0.3)';
    ctx.beginPath();
    ctx.ellipse(ax, ay - 1, animal.kind === 'chicken' ? 5 : 9, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(ax, Math.round(ay - hopOffset));
    if (animal.flipX && animal.facing === 'side') {
      ctx.scale(-1, 1);
    }
    ctx.drawImage(
      sheet,
      col * spec.frameW,
      row * spec.frameH,
      spec.frameW,
      spec.frameH,
      -Math.floor(spec.frameW / 2),
      -spec.anchorY,
      spec.frameW,
      spec.frameH,
    );
    ctx.restore();

    if (animal.produceReady) {
      const floatY = Math.round(Math.sin(time * 4 + animal.x * 0.1) * 1.4);
      const bubbleY = ay - (animal.kind === 'chicken' ? 20 : 27) + floatY;
      this.drawBubble(ctx, ax, bubbleY, spec.produceItem);
    }
  }

  private drawBubble(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    icon: 'egg' | 'milk' | 'wool' | 'dew',
  ) {
    const x = cx - 5;
    const y = cy - 6;
    ctx.fillStyle = '#382519';
    ctx.fillRect(x, y + 1, 11, 9);
    ctx.fillRect(x + 1, y, 9, 11);
    ctx.fillRect(cx - 1, y + 11, 3, 1);
    ctx.fillRect(cx, y + 12, 1, 1);

    ctx.fillStyle = '#fff9ec';
    ctx.fillRect(x + 1, y + 1, 9, 9);
    ctx.fillRect(cx, y + 10, 1, 1);

    if (icon === 'egg') {
      ctx.fillStyle = '#e7cf9d';
      ctx.fillRect(cx - 2, y + 4, 5, 4);
      ctx.fillRect(cx - 1, y + 3, 3, 6);
      ctx.fillStyle = '#fff5dc';
      ctx.fillRect(cx - 1, y + 4, 2, 3);
    } else if (icon === 'milk') {
      ctx.fillStyle = '#99bfd4';
      ctx.fillRect(cx - 2, y + 4, 5, 5);
      ctx.fillStyle = '#eef8fc';
      ctx.fillRect(cx - 1, y + 5, 3, 3);
      ctx.fillStyle = '#c86f4c';
      ctx.fillRect(cx - 1, y + 2, 3, 2);
    } else if (icon === 'wool') {
      ctx.fillStyle = '#b9b5aa';
      ctx.fillRect(cx - 3, y + 4, 7, 4);
      ctx.fillRect(cx - 2, y + 3, 5, 6);
      ctx.fillStyle = '#f3f1ea';
      ctx.fillRect(cx - 2, y + 4, 5, 4);
    } else {
      ctx.fillStyle = '#3a9fd8';
      ctx.fillRect(cx - 2, y + 5, 5, 3);
      ctx.fillRect(cx - 1, y + 3, 3, 6);
      ctx.fillStyle = '#c9f1ff';
      ctx.fillRect(cx - 1, y + 5, 1, 2);
    }
  }

  private drawPixelHeart(ctx: CanvasRenderingContext2D, x: number, y: number, color: string) {
    ctx.fillStyle = color;
    ctx.fillRect(x - 2, y - 1, 2, 2);
    ctx.fillRect(x + 1, y - 1, 2, 2);
    ctx.fillRect(x - 2, y, 5, 1);
    ctx.fillRect(x - 1, y + 1, 3, 1);
    ctx.fillRect(x, y + 2, 1, 1);
  }

  private drawAtmosphere(ctx: CanvasRenderingContext2D, dayProgress: number, time: number) {
    // Crisp sunlit warm tint at dawn, neutral midday, rich honey golden hour, calm indigo dusk
    const dawn = 1 - smoothstep(0.0, 0.25, dayProgress);
    const golden = smoothstep(0.48, 0.72, dayProgress) * (1 - smoothstep(0.76, 1.0, dayProgress));
    const twilight = smoothstep(0.68, 1.0, dayProgress);

    if (dawn > 0.01) {
      ctx.fillStyle = `rgba(255, 224, 174, ${(dawn * 0.1).toFixed(3)})`;
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    }
    if (golden > 0.01) {
      ctx.fillStyle = `rgba(244, 152, 66, ${(golden * 0.18).toFixed(3)})`;
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    }
    if (twilight > 0.01) {
      ctx.fillStyle = `rgba(28, 34, 72, ${(twilight * 0.36).toFixed(3)})`;
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    }

    const glowStrength = Math.max(golden * 0.45, twilight * 0.9);
    if (glowStrength > 0.03) {
      const flicker = 1 + Math.sin(time * 11) * 0.07;
      const fireX = (CAMPFIRE_TILE.tx + 0.5) * TILE_SIZE;
      const fireY = (CAMPFIRE_TILE.ty + 0.4) * TILE_SIZE;
      this.drawWarmPool(ctx, fireX, fireY, 44 * flicker, glowStrength * 0.52);

      // Cabin window warm spill
      this.drawWarmPool(ctx, CABIN_ANCHOR.x + 15, CABIN_ANCHOR.y - 24, 34, glowStrength * 0.42);

      // Drifting evening fireflies
      ctx.save();
      for (const ff of FIREFLIES) {
        const fx = ff.baseX + Math.sin(time * 0.8 + ff.phase) * ff.rx;
        const fy = ff.baseY + Math.cos(time * 1.1 + ff.phase * 1.3) * ff.ry;
        const blink = (Math.sin(time * 2.8 + ff.phase * 2) + 1) * 0.5;
        ctx.globalAlpha = glowStrength * blink * 0.92;
        ctx.fillStyle = '#fff099';
        ctx.fillRect(Math.round(fx), Math.round(fy), 2, 2);
      }
      ctx.restore();
    }
  }

  private drawWarmPool(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, alpha: number) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, `rgba(255, 194, 96, ${alpha.toFixed(3)})`);
    grad.addColorStop(0.55, `rgba(244, 138, 52, ${(alpha * 0.35).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(244, 138, 52, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function propAssetKey(kind: Exclude<WorldProp['kind'], 'mushroom-red' | 'mushroom-brown'>): AssetKey {
  switch (kind) {
    case 'oak':
      return 'props/tree-oak';
    case 'birch':
      return 'props/tree-birch';
    case 'pine':
      return 'props/tree-pine';
    case 'stump':
      return 'props/stump';
    case 'rock1':
      return 'props/rock-1';
    case 'rock2':
      return 'props/rock-2';
    case 'rock3':
      return 'props/rock-3';
  }
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}
