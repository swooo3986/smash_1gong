import { expect, it } from 'vitest';
import { cellCenter, parseFloor, toCell, type Cell } from '../src/rules/map';
import { PLAYER_SPEED } from '../src/rules/move';
import { canSee, guardCount, guardSpeed, reconcileGuards, updateGuard, type Guard, type GuardWorld } from '../src/rules/guard';
import { FLOORS } from '../src/data/floors';

const room = parseFloor(7, [
  '####################',
  '#A.................#',
  '#..................#',
  '#........#.........#',
  '#..................#',
  '#..CC..............#',
  '####################',
]);
const wall = (c: Cell) => room.walls[c.cy]?.[c.cx] ?? true;
const at = (cx: number, cy: number) => cellCenter({ cx, cy });
const guard = (over: Partial<Guard> = {}): Guard =>
  ({ pos: at(4, 3), facing: { x: 1, y: 0 }, mode: 'patrol', target: null, lostMs: 0, ...over });
const world = (over: Partial<GuardWorld> = {}): GuardWorld => ({
  map: room, level: 1, player: at(7, 3), playerInClub: false, attack: null,
  blocked: (c) => wall(c) || room.club[c.cy][c.cx], opaque: wall, random: () => 0, ...over,
});

it('sees ahead, not behind, not through walls', () => {
  expect(canSee(guard(), at(7, 3), wall)).toBe(true);
  expect(canSee(guard(), at(1, 3), wall)).toBe(false);
  expect(canSee(guard({ pos: at(7, 3) }), at(11, 3), wall)).toBe(false);
});

it('a witnessed attack starts a chase even when quiet', () => {
  const w = world({ attack: { at: at(7, 3), noiseRadius: 0 } });
  expect(updateGuard(guard(), w, 16).mode).toBe('chase');
});

it('an unseen attack is investigated only when loud', () => {
  const behind = at(1, 3);
  const loud = world({ player: behind, attack: { at: behind, noiseRadius: 250 } });
  const quiet = world({ player: behind, attack: { at: behind, noiseRadius: 0 } });
  expect(updateGuard(guard(), loud, 16).mode).toBe('investigate');
  expect(updateGuard(guard(), quiet, 16).mode).toBe('patrol');
});

it('gives up a chase after 3 s out of sight', () => {
  const hidden = world({ player: at(18, 1) });
  let g = guard({ mode: 'chase', target: { cx: 12, cy: 3 } });
  for (let i = 0; i < 59; i++) g = updateGuard(g, hidden, 50);
  expect(g.mode).toBe('chase');
  expect(updateGuard(g, hidden, 50).mode).toBe('investigate');
});

it('drops the chase as soon as the player is in the club', () => {
  const w = world({ playerInClub: true, player: at(3, 5) });
  expect(updateGuard(guard({ mode: 'chase' }), w, 16).mode).toBe('patrol');
});

it('never walks into the club', () => {
  let g = guard({ pos: at(1, 5), mode: 'investigate', target: { cx: 6, cy: 5 } });
  for (let i = 0; i < 200; i++) {
    g = updateGuard(g, world({ player: at(18, 1) }), 50);
    const c = toCell(g.pos);
    expect(room.club[c.cy][c.cx]).toBe(false);
  }
});

it('gets more and faster with destruction, capped, and stays slower than the player', () => {
  expect([1, 3, 5, 8, 10].map(guardCount)).toEqual([1, 2, 3, 4, 4]);
  expect(guardSpeed(10, 'chase')).toBeGreaterThan(guardSpeed(1, 'chase'));
  for (let l = 1; l <= 10; l++) expect(guardSpeed(l, 'chase')).toBeLessThan(PLAYER_SPEED);
});

it('adds guards at separate spawns, keeping the ones already there', () => {
  const map = FLOORS[7];
  const player = cellCenter(map.playerSpawn!);
  const one = reconcileGuards([], map, 1, player);
  expect(one).toHaveLength(1);
  const four = reconcileGuards(one, map, 10, player);
  expect(four).toHaveLength(4);
  expect(four[0]).toBe(one[0]);
  expect(new Set(four.map((g) => `${g.pos.x},${g.pos.y}`)).size).toBe(4);
});
