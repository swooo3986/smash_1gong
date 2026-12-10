import type { Vec } from './map';

export interface Stick { pointerId: number | null; origin: Vec; move: Vec }

export const STICK_RADIUS = 50;

export const newStick = (): Stick => ({ pointerId: null, origin: { x: 0, y: 0 }, move: { x: 0, y: 0 } });

export const stickDown = (s: Stick, id: number, at: Vec): Stick =>
  s.pointerId === null ? { pointerId: id, origin: at, move: { x: 0, y: 0 } } : s;

export function stickMove(s: Stick, id: number, at: Vec): Stick {
  if (s.pointerId !== id) return s;
  const x = (at.x - s.origin.x) / STICK_RADIUS;
  const y = (at.y - s.origin.y) / STICK_RADIUS;
  const len = Math.max(1, Math.hypot(x, y));
  return { ...s, move: { x: x / len, y: y / len } };
}

export const stickUp = (s: Stick, id: number): Stick => (s.pointerId === id ? newStick() : s);
