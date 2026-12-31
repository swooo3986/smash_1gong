import { expect, it } from 'vitest';
import { cellCenter, parseFloor, type Cell } from '../src/rules/map';
import { clampDt, moveCircle, PLAYER_RADIUS, stepStairs, type Traveler } from '../src/rules/move';
import { FLOORS } from '../src/data/floors';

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

const right = { x: 1, y: 0 };
const still = { x: 0, y: 0 };

it('holding the same direction after the stairs never sends you back', () => {
  let t: Traveler = { floor: 7, pos: cellCenter({ ...FLOORS[7].stairs[0], cx: 37 }), stairsHeld: null };
  const changes: number[] = [];
  for (let i = 0; i < 300; i++) {
    // 조이스틱은 세기와 각도가 흔들린다
    const move = i % 2 ? { x: 0.3, y: 0.1 } : right;
    const wall = (c: Cell) => FLOORS[t.floor].walls[c.cy]?.[c.cx] ?? true;
    const pos = moveCircle(t.pos, { x: 2.5, y: 0 }, PLAYER_RADIUS, wall);
    const next = stepStairs({ ...t, pos }, FLOORS, move);
    if (next.floor !== t.floor) changes.push(next.floor);
    t = next;
  }
  expect(changes).toEqual([2]);
});

it('takes the stairs again only after letting go and stepping back on', () => {
  const maps = {
    7: parseFloor(7, ['######', '#A..S#', '######']),
    2: parseFloor(2, ['######', '#S..A#', '######']),
  };
  const t = stepStairs({ floor: 7, pos: cellCenter({ cx: 4, cy: 1 }), stairsHeld: null }, maps, right);
  expect(t.floor).toBe(2);
  expect(t.pos).toEqual(cellCenter({ cx: 4, cy: 1 }));
  const stairs = cellCenter({ cx: 1, cy: 1 });
  // 밀던 채로 밟고, 그 위에서 손을 떼도 그대로
  const on = stepStairs({ ...t, pos: stairs }, maps, right);
  expect(stepStairs(on, maps, still).floor).toBe(2);
  const off = stepStairs({ ...on, pos: cellCenter({ cx: 2, cy: 1 }) }, maps, still);
  expect(stepStairs({ ...off, pos: stairs }, maps, { x: -1, y: 0 }).floor).toBe(7);
});
