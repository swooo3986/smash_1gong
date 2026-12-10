import { cellCenter, findPath, lineOfSight, TILE, toCell, type Cell, type FloorMap, type Vec } from './map';

export type GuardMode = 'patrol' | 'investigate' | 'chase';
export interface Guard { pos: Vec; facing: Vec; mode: GuardMode; target: Cell | null; lostMs: number }

export interface GuardWorld {
  map: FloorMap;
  level: number;
  player: Vec;
  playerInClub: boolean;
  attack: { at: Vec; noiseRadius: number } | null;
  blocked: (c: Cell) => boolean;
  opaque: (c: Cell) => boolean;
  random: () => number;
}

export const VISION = { range: 160, halfAngle: (35 * Math.PI) / 180 };
export const LOSE_SIGHT_MS = 3000;

export const guardCount = (level: number): number => (level <= 2 ? 1 : level <= 4 ? 2 : level <= 7 ? 3 : 4);

export const guardSpeed = (level: number, mode: GuardMode): number =>
  mode === 'chase' ? 110 + 4 * (level - 1) : 60 + 5 * (level - 1);

const distance = (a: Vec, b: Vec) => Math.hypot(b.x - a.x, b.y - a.y);

export function canSee(g: Guard, target: Vec, opaque: (c: Cell) => boolean): boolean {
  const dist = distance(g.pos, target);
  if (dist > VISION.range) return false;
  if (g.mode !== 'chase' && dist > 0) {
    const dot = ((target.x - g.pos.x) * g.facing.x + (target.y - g.pos.y) * g.facing.y) / dist;
    if (dot < Math.cos(VISION.halfAngle)) return false;
  }
  return lineOfSight(g.pos, target, opaque);
}

export function updateGuard(g: Guard, w: GuardWorld, dtMs: number): Guard {
  const next: Guard = { ...g };
  const sees = !w.playerInClub && canSee(g, w.player, w.opaque);
  const heard = w.attack !== null && w.attack.noiseRadius > 0 && distance(g.pos, w.attack.at) <= w.attack.noiseRadius;

  if (w.playerInClub) {
    if (g.mode !== 'patrol') Object.assign(next, { mode: 'patrol', target: null, lostMs: 0 });
  } else if (g.mode === 'chase') {
    if (sees) Object.assign(next, { target: toCell(w.player), lostMs: 0 });
    else if ((next.lostMs += dtMs) >= LOSE_SIGHT_MS) Object.assign(next, { mode: 'investigate', lostMs: 0 });
  } else if (w.attack && sees) {
    Object.assign(next, { mode: 'chase', target: toCell(w.player), lostMs: 0 });
  } else if (heard) {
    Object.assign(next, { mode: 'investigate', target: toCell(w.attack!.at) });
  }

  return walk(next, w, dtMs, sees, next.mode !== g.mode);
}

function walk(g: Guard, w: GuardWorld, dtMs: number, sees: boolean, justChanged: boolean): Guard {
  const target = g.target ?? (g.mode === 'patrol' ? randomCell(w) : null);
  if (!target) return g;
  g.target = target;

  const here = toCell(g.pos);
  const path = findPath(w.map, here, target, w.blocked);
  let goal = cellCenter(path[0] ?? here);
  // 칸 가운데를 거치지 않고 꺾으면 모서리의 벽이나 과방을 가로지른다
  if (Math.abs(goal.x - g.pos.x) > 0.5 && Math.abs(goal.y - g.pos.y) > 0.5) goal = cellCenter(here);
  // 같은 칸까지 왔으면 칸 가운데가 아니라 플레이어에게 붙는다
  const playerCell = toCell(w.player);
  if (g.mode === 'chase' && sees && here.cx === playerCell.cx && here.cy === playerCell.cy) goal = w.player;

  const gap = distance(g.pos, goal);
  if (gap < 0.5) {
    // 도착했거나 갈 수 없는 목표. 추격 중에는 그 자리에서 지켜본다
    if (path.length === 0 && g.mode !== 'chase' && !justChanged) Object.assign(g, { mode: 'patrol', target: null });
    return g;
  }
  const step = Math.min(gap, (guardSpeed(w.level, g.mode) * dtMs) / 1000);
  const facing = { x: (goal.x - g.pos.x) / gap, y: (goal.y - g.pos.y) / gap };
  return { ...g, facing, pos: { x: g.pos.x + facing.x * step, y: g.pos.y + facing.y * step } };
}

function randomCell(w: GuardWorld): Cell | null {
  const open: Cell[] = [];
  for (let cy = 0; cy < w.map.height; cy++) {
    for (let cx = 0; cx < w.map.width; cx++) if (!w.blocked({ cx, cy })) open.push({ cx, cy });
  }
  return open[Math.floor(w.random() * open.length)] ?? null;
}

export function reconcileGuards(guards: Guard[], map: FloorMap, level: number, player: Vec): Guard[] {
  const want = guardCount(level);
  if (guards.length >= want) return guards;
  const result = [...guards];
  const farthestFirst = map.guardSpawns.map(cellCenter).sort((a, b) => distance(b, player) - distance(a, player));
  for (const pos of farthestFirst) {
    if (result.length >= want) break;
    if (result.some((g) => distance(g.pos, pos) < TILE)) continue;
    result.push({ pos, facing: { x: -1, y: 0 }, mode: 'patrol', target: null, lostMs: 0 });
  }
  return result;
}
