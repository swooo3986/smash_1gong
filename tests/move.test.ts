import { expect, it } from 'vitest';
import { cellCenter, parseFloor, type Cell } from '../src/rules/map';
import { clampDt, moveCircle, stepStairs } from '../src/rules/move';

it('caps a huge frame after the tab was hidden', () => {
  expect(clampDt(16)).toBe(16);
  expect(clampDt(5000)).toBe(50);
});

it('stops at a wall but slides along it', () => {
  const wall = (c: Cell) => c.cx >= 2;
  const p = moveCircle({ x: 50, y: 16 }, { x: 10, y: 5 }, 10, wall);
  expect(p.x).toBeLessThanOrEqual(54);
  expect(p.y).toBe(21);
});

it('changes floor on stairs and does not bounce straight back', () => {
  const maps = {
    7: parseFloor(7, ['######', '#A..S#', '######']),
    2: parseFloor(2, ['######', '#S..A#', '######']),
  };
  const t = stepStairs({ floor: 7, pos: cellCenter({ cx: 4, cy: 1 }), stairsCooldownMs: 0 }, maps, 16);
  expect(t.floor).toBe(2);
  expect(t.pos).toEqual(cellCenter({ cx: 4, cy: 1 }));
  const onStairs = { ...t, pos: cellCenter({ cx: 1, cy: 1 }) };
  expect(stepStairs(onStairs, maps, 16).floor).toBe(2);
  expect(stepStairs({ ...onStairs, stairsCooldownMs: 0 }, maps, 16).floor).toBe(7);
});
