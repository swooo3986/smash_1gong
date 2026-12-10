import { cellCenter, type Breakable, type Vec } from './map';

export type Tool = 'bat' | 'book';

export const BAT = { range: 48, halfAngle: Math.PI / 3, cooldownMs: 400, noiseRadius: 250 };
export const BOOK = { range: 220, speed: 360, cooldownMs: 600, noiseRadius: 0 };

const offset = (from: Vec, b: Breakable) => {
  const c = cellCenter(b.cell);
  const x = c.x - from.x;
  const y = c.y - from.y;
  return { x, y, dist: Math.hypot(x, y), center: c };
};

export function batTargets(pos: Vec, facing: Vec, targets: Breakable[]): Breakable[] {
  const minDot = Math.cos(BAT.halfAngle);
  return targets.filter((t) => {
    const o = offset(pos, t);
    return o.dist <= BAT.range && (o.dist === 0 || (o.x * facing.x + o.y * facing.y) / o.dist >= minDot);
  });
}

export function aimBook(pos: Vec, facing: Vec, targets: Breakable[], visible: (to: Vec) => boolean): Vec {
  const nearest = targets
    .map((t) => offset(pos, t))
    .filter((o) => o.dist > 0 && o.dist <= BOOK.range && visible(o.center))
    .sort((a, b) => a.dist - b.dist)[0];
  return nearest ? { x: nearest.x / nearest.dist, y: nearest.y / nearest.dist } : facing;
}
