import { WORLD_COLS, WORLD_ROWS } from './catalog';

export interface GridPoint {
  tx: number;
  ty: number;
}

const DIRS: GridPoint[] = [
  { tx: 0, ty: 1 },
  { tx: 0, ty: -1 },
  { tx: 1, ty: 0 },
  { tx: -1, ty: 0 },
];

const keyOf = (tx: number, ty: number) => ty * WORLD_COLS + tx;

export function inBounds(tx: number, ty: number): boolean {
  return tx >= 0 && ty >= 0 && tx < WORLD_COLS && ty < WORLD_ROWS;
}

/** Lightweight 4-way A* on the small 18x27 homestead grid. */
export function findPath(
  start: GridPoint,
  goal: GridPoint,
  isBlocked: (tx: number, ty: number) => boolean,
): GridPoint[] {
  if (!inBounds(goal.tx, goal.ty) || isBlocked(goal.tx, goal.ty)) return [];
  if (start.tx === goal.tx && start.ty === goal.ty) return [];

  const startKey = keyOf(start.tx, start.ty);
  const goalKey = keyOf(goal.tx, goal.ty);

  const open: GridPoint[] = [start];
  const openSet = new Set<number>([startKey]);
  const closed = new Set<number>();
  const cameFrom = new Map<number, number>();
  const gScore = new Map<number, number>([[startKey, 0]]);
  const fScore = new Map<number, number>([
    [startKey, Math.abs(goal.tx - start.tx) + Math.abs(goal.ty - start.ty)],
  ]);

  while (open.length > 0) {
    let bestIdx = 0;
    let bestF = fScore.get(keyOf(open[0].tx, open[0].ty)) ?? Infinity;
    for (let i = 1; i < open.length; i++) {
      const f = fScore.get(keyOf(open[i].tx, open[i].ty)) ?? Infinity;
      if (f < bestF) {
        bestF = f;
        bestIdx = i;
      }
    }

    const current = open.splice(bestIdx, 1)[0];
    const cKey = keyOf(current.tx, current.ty);
    openSet.delete(cKey);

    if (cKey === goalKey) {
      const path: GridPoint[] = [];
      let trace: number | undefined = cKey;
      while (trace !== undefined && trace !== startKey) {
        path.push({ tx: trace % WORLD_COLS, ty: Math.floor(trace / WORLD_COLS) });
        trace = cameFrom.get(trace);
      }
      path.reverse();
      return path;
    }

    closed.add(cKey);
    const curG = gScore.get(cKey) ?? 0;

    for (const d of DIRS) {
      const nx = current.tx + d.tx;
      const ny = current.ty + d.ty;
      if (!inBounds(nx, ny)) continue;
      const nKey = keyOf(nx, ny);
      if (closed.has(nKey) || (nKey !== goalKey && isBlocked(nx, ny))) continue;

      const tentativeG = curG + 1;
      if (tentativeG < (gScore.get(nKey) ?? Infinity)) {
        cameFrom.set(nKey, cKey);
        gScore.set(nKey, tentativeG);
        fScore.set(nKey, tentativeG + Math.abs(goal.tx - nx) + Math.abs(goal.ty - ny));
        if (!openSet.has(nKey)) {
          open.push({ tx: nx, ty: ny });
          openSet.add(nKey);
        }
      }
    }
  }

  return [];
}

/** Finds the shortest path to any walkable tile cardinally adjacent to target tiles. */
export function findPathAdjacentTo(
  start: GridPoint,
  targets: GridPoint[],
  isBlocked: (tx: number, ty: number) => boolean,
): GridPoint[] | null {
  const candidates = new Map<number, GridPoint>();
  for (const t of targets) {
    for (const d of DIRS) {
      const nx = t.tx + d.tx;
      const ny = t.ty + d.ty;
      if (!inBounds(nx, ny) || isBlocked(nx, ny)) continue;
      candidates.set(keyOf(nx, ny), { tx: nx, ty: ny });
    }
  }

  if (candidates.has(keyOf(start.tx, start.ty))) {
    return [];
  }

  let best: GridPoint[] | null = null;
  for (const pt of candidates.values()) {
    const path = findPath(start, pt, isBlocked);
    if (path.length > 0 && (!best || path.length < best.length)) {
      best = path;
    }
  }
  return best;
}

