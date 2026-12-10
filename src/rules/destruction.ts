import { KINDS, type Breakable } from './map';

export interface Destruction { damage: Map<string, number>; points: number }

export const newDestruction = (): Destruction => ({ damage: new Map(), points: 0 });

export const isBroken = (d: Destruction, b: Breakable): boolean => (d.damage.get(b.id) ?? 0) >= b.hp;

export function hit(d: Destruction, targets: Breakable[]): { broken: Breakable[]; gained: number } {
  const broken: Breakable[] = [];
  for (const t of targets) {
    if (isBroken(d, t)) continue;
    d.damage.set(t.id, (d.damage.get(t.id) ?? 0) + 1);
    if (isBroken(d, t)) broken.push(t);
  }
  let gained = broken.reduce((sum, b) => sum + KINDS[b.kind].points, 0);
  if (broken.length >= 2) gained = Math.floor(gained * 1.5);
  d.points += gained;
  return { broken, gained };
}

export const level = (points: number): number => Math.min(10, 1 + Math.floor(points / 100));
