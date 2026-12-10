import { expect, it } from 'vitest';
import { parseFloor, findPath, type Cell } from '../src/rules/map';

it('parses the legend', () => {
  const m = parseFloor(7, ['#####', '#PdS#', '#CAG#', '#####']);
  expect([m.width, m.height]).toEqual([5, 4]);
  expect(m.walls[0][0]).toBe(true);
  expect(m.playerSpawn).toEqual({ cx: 1, cy: 1 });
  expect([m.club[1][1], m.club[2][1]]).toEqual([true, true]);
  expect(m.breakables).toEqual([{ id: '7:2,1', kind: 'desk', cell: { cx: 2, cy: 1 }, hp: 2 }]);
  expect(m.stairs).toEqual([{ cx: 3, cy: 1 }]);
  expect(m.stairsArrival).toEqual({ cx: 2, cy: 2 });
  expect(m.guardSpawns).toEqual([{ cx: 3, cy: 2 }]);
});

it('rejects ragged rows, unknown characters and a missing arrival', () => {
  expect(() => parseFloor(7, ['#A#', '##'])).toThrow();
  expect(() => parseFloor(7, ['#A?'])).toThrow();
  expect(() => parseFloor(7, ['###'])).toThrow();
});

it('finds a way around walls, or nothing', () => {
  const m = parseFloor(7, ['#####', '#A#.#', '#...#', '#####']);
  const wall = (c: Cell) => m.walls[c.cy]?.[c.cx] ?? true;
  expect(findPath(m, { cx: 1, cy: 1 }, { cx: 3, cy: 1 }, wall)).toEqual([
    { cx: 1, cy: 2 }, { cx: 2, cy: 2 }, { cx: 3, cy: 2 }, { cx: 3, cy: 1 },
  ]);
  expect(findPath(m, { cx: 1, cy: 1 }, { cx: 0, cy: 0 }, wall)).toEqual([]);
});
