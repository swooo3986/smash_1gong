import type { Tile } from '../src/rules/destruction';
import { nextStep, canSee } from '../src/rules/grid';

const t = (rows: string[]) => rows.map(r => [...r]) as Tile[][];
const room = t(['#######', '#.....#', '#.#w#.#', '#.....#', '#######']);

test('bfs goes around walls', () => { expect(nextStep(room, [1, 1], [1, 3])).toEqual([1, 2]); });
test('bfs returns null when unreachable', () => { expect(nextStep(t(['#####', '#.#.#', '#####']), [1, 1], [3, 1])).toBeNull(); });
test('bfs returns null when already there', () => { expect(nextStep(room, [1, 1], [1, 1])).toBeNull(); });
test('bfs never enters safe tiles', () => {
  expect(nextStep(t(['#####', '#.K.#', '#####']), [1, 1], [3, 1])).toBeNull();
  expect(nextStep(t(['#####', '#.R.#', '#####']), [1, 1], [3, 1])).toBeNull();
});
test('bfs with custom blocked lets the player cross 과방', () => {
  expect(nextStep(t(['#####', '#.K.#', '#####']), [1, 1], [3, 1], tl => tl === '#')).toEqual([2, 1]);
});

const open = t(['#########', '#.......#', '#########']);
test('sees in front, not behind', () => {
  expect(canSee(open, [4, 1], 0, [7, 1])).toBe(true);
  expect(canSee(open, [4, 1], 0, [1, 1])).toBe(false);
});
test('sees inside the cone, not outside it', () => {
  const big = t(['#########', '#.......#', '#.......#', '#.......#', '#.......#', '#########']);
  expect(canSee(big, [1, 1], 0, [4, 3])).toBe(true);   // ~34° off axis
  expect(canSee(big, [1, 1], 0, [2, 4])).toBe(false);  // ~72° off axis
});
test('walls block sight', () => {
  expect(canSee(t(['#######', '#..w..#', '#######']), [1, 1], 0, [5, 1])).toBe(false);
});
test('glass and desks also block sight', () => {
  expect(canSee(t(['#######', '#..g..#', '#######']), [1, 1], 0, [5, 1])).toBe(false);
  expect(canSee(t(['#######', '#..d..#', '#######']), [1, 1], 0, [5, 1])).toBe(false);
});
test('range limit', () => {
  const long = t(['############', '#..........#', '############']);
  expect(canSee(long, [1, 1], 0, [7, 1], 6)).toBe(true);
  expect(canSee(long, [1, 1], 0, [8, 1], 6)).toBe(false);
});
test('sees a target standing on 과방 floor', () => {
  expect(canSee(t(['######', '#..K.#', '######']), [1, 1], 0, [3, 1])).toBe(true);
});
