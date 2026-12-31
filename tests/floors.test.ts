import { expect, it } from 'vitest';
import { FLOORS, ROOMS } from '../src/data/floors';
import { findPath, KINDS, type Cell, type FloorMap } from '../src/rules/map';

const ids = [7, 2] as const;
const wall = (m: FloorMap) => (c: Cell) => m.walls[c.cy]?.[c.cx] ?? true;
const dist = (a: Cell, b: Cell) => Math.hypot(a.cx - b.cx, a.cy - b.cy);

it.each(ids)('%iF is 40x34 with 4+ guard spawns', (id) => {
  expect([FLOORS[id].width, FLOORS[id].height]).toEqual([40, 34]);
  expect(FLOORS[id].guardSpawns.length).toBeGreaterThanOrEqual(4);
});

it('guards never spawn within 8 tiles of the club', () => {
  const m = FLOORS[7];
  const club = m.club.flatMap((row, cy) => row.flatMap((v, cx) => (v ? [{ cx, cy }] : [])));
  expect(club.length).toBeGreaterThan(0);
  for (const g of m.guardSpawns) for (const c of club) expect(dist(g, c)).toBeGreaterThanOrEqual(8);
});

it('start reaches the stairs, and the 2F stairs reach the exit', () => {
  const f7 = FLOORS[7], f2 = FLOORS[2];
  expect(findPath(f7, f7.playerSpawn!, f7.stairs[0], wall(f7)).length).toBeGreaterThan(0);
  expect(findPath(f2, f2.stairsArrival, f2.exit[0], wall(f2)).length).toBeGreaterThan(0);
});

it.each(ids)('%iF stair arrival is 3+ tiles from the stairs', (id) => {
  const m = FLOORS[id];
  for (const s of m.stairs) expect(dist(s, m.stairsArrival)).toBeGreaterThanOrEqual(3);
});

it('has enough to break to reach destruction level 10', () => {
  const total = ids.flatMap((id) => FLOORS[id].breakables).reduce((n, b) => n + KINDS[b.kind].points, 0);
  expect(total).toBeGreaterThanOrEqual(900);
});

it.each(ids)('%iF corridor runs all the way around the rooms without breaking anything', (id) => {
  const m = FLOORS[id];
  const inRooms = (c: Cell) => c.cx >= 6 && c.cx <= 33 && c.cy >= 9 && c.cy <= 24;
  const standing = new Set(m.breakables.map((b) => `${b.cell.cx},${b.cell.cy}`));
  const blocked = (c: Cell) => wall(m)(c) || inRooms(c) || standing.has(`${c.cx},${c.cy}`);
  const corners = [{ cx: 5, cy: 8 }, { cx: 34, cy: 8 }, { cx: 34, cy: 25 }, { cx: 5, cy: 25 }];
  corners.forEach((from, i) => {
    const to = corners[(i + 1) % 4];
    // 곧장 간 거리와 같아야 그 변이 막히지 않은 것이다
    expect(findPath(m, from, to, blocked)).toHaveLength(Math.abs(from.cx - to.cx) + Math.abs(from.cy - to.cy));
  });
});

it.each(ids)('%iF every room can be entered without breaking anything', (id) => {
  const m = FLOORS[id];
  const standing = new Set(m.breakables.map((b) => `${b.cell.cx},${b.cell.cy}`));
  const blocked = (c: Cell) => wall(m)(c) || standing.has(`${c.cx},${c.cy}`);
  const inner = [13, 20].flatMap((cy) => [10, 19, 28].map((cx) => ({ cx, cy })));
  for (const cell of [...inner, ...ROOMS[id].map((r) => r.cell)]) {
    expect(findPath(m, m.stairsArrival, cell, blocked).length).toBeGreaterThan(0);
  }
});

it.each(ids)('%iF has both professor offices and classrooms along the outer wall', (id) => {
  expect(ROOMS[id].filter((r) => r.name === '교수 연구실').length).toBeGreaterThan(0);
  expect(ROOMS[id].filter((r) => r.name.startsWith('강의실')).length).toBeGreaterThan(0);
});
