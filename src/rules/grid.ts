import type { Tile } from './destruction';
import { isWalkable, isSafe } from './floors';

export type P = [number, number];

/** Guards walk floor tiles but never step into 과방. */
const guardBlocked = (t: Tile): boolean => !isWalkable(t) || isSafe(t);

/** First tile of a shortest 4-way path from `from` to `to`, or null if there is none (or already there). */
export function nextStep(tiles: Tile[][], from: P, to: P, blocked: (t: Tile) => boolean = guardBlocked): P | null {
  if (from[0] === to[0] && from[1] === to[1]) return null;
  const key = (p: P) => p[1] * 10_000 + p[0];
  const prev = new Map<number, P | null>([[key(from), null]]);
  const queue: P[] = [from];
  for (let i = 0; i < queue.length; i++) {
    const cur = queue[i];
    if (cur[0] === to[0] && cur[1] === to[1]) {
      let step = cur;
      for (let p = prev.get(key(step)); p && (p[0] !== from[0] || p[1] !== from[1]); p = prev.get(key(p))) step = p;
      return step;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n: P = [cur[0] + dx, cur[1] + dy];
      const tile = tiles[n[1]]?.[n[0]];
      if (tile === undefined || blocked(tile) || prev.has(key(n))) continue;
      prev.set(key(n), cur);
      queue.push(n);
    }
  }
  return null;
}

/** Vision cone: within `range` tiles, within `halfAngle` of `facing` (radians), and no solid tile in between. */
export function canSee(tiles: Tile[][], eye: P, facing: number, target: P, range = 6, halfAngle = Math.PI / 4): boolean {
  const dx = target[0] - eye[0], dy = target[1] - eye[1];
  if (Math.hypot(dx, dy) > range) return false;
  if (dx !== 0 || dy !== 0) {
    const a = Math.atan2(dy, dx) - facing;
    if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > halfAngle) return false; // angle wrapped to [-π, π]
  }
  // Bresenham line, endpoints excluded.
  let [x, y] = eye;
  const sx = Math.sign(dx), sy = Math.sign(dy), ax = Math.abs(dx), ay = Math.abs(dy);
  let err = ax - ay;
  while (x !== target[0] || y !== target[1]) {
    const e2 = 2 * err;
    if (e2 > -ay) { err -= ay; x += sx; }
    if (e2 < ax) { err += ax; y += sy; }
    if ((x !== target[0] || y !== target[1]) && !isWalkable(tiles[y][x])) return false;
  }
  return true;
}
