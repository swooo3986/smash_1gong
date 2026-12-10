import { cellCenter, TILE, toCell, type Cell, type FloorId, type FloorMap, type Vec } from './map';

export const PLAYER_SPEED = 150;
export const PLAYER_RADIUS = 10;
export const MAX_DT_MS = 50;
const STAIRS_COOLDOWN_MS = 1000;

// 백그라운드에서 돌아온 긴 프레임이 벽을 건너뛰지 않게 한다
export const clampDt = (ms: number): number => Math.min(ms, MAX_DT_MS);

function overlaps(pos: Vec, radius: number, solid: (c: Cell) => boolean): boolean {
  const left = Math.floor((pos.x - radius) / TILE);
  const right = Math.floor((pos.x + radius - 0.001) / TILE);
  const top = Math.floor((pos.y - radius) / TILE);
  const bottom = Math.floor((pos.y + radius - 0.001) / TILE);
  for (let cy = top; cy <= bottom; cy++) {
    for (let cx = left; cx <= right; cx++) if (solid({ cx, cy })) return true;
  }
  return false;
}

export function moveCircle(pos: Vec, delta: Vec, radius: number, solid: (c: Cell) => boolean): Vec {
  let { x, y } = pos;
  if (!overlaps({ x: x + delta.x, y }, radius, solid)) x += delta.x;
  if (!overlaps({ x, y: y + delta.y }, radius, solid)) y += delta.y;
  return { x, y };
}

export interface Traveler { floor: FloorId; pos: Vec; stairsCooldownMs: number }

export function stepStairs(t: Traveler, maps: Record<FloorId, FloorMap>, dtMs: number): Traveler {
  const cooldown = Math.max(0, t.stairsCooldownMs - dtMs);
  const here = toCell(t.pos);
  const onStairs = maps[t.floor].stairs.some((s) => s.cx === here.cx && s.cy === here.cy);
  if (!onStairs || cooldown > 0) return { ...t, stairsCooldownMs: cooldown };
  const floor: FloorId = t.floor === 7 ? 2 : 7;
  return { floor, pos: cellCenter(maps[floor].stairsArrival), stairsCooldownMs: STAIRS_COOLDOWN_MS };
}
