import { FLOORS, FLOOR_W, FLOOR_H, findTile, isWalkable, isSafe, parseFloor } from '../src/rules/floors';
import { reachable } from './helpers';

test('10 floors of the right size', () => {
  expect(FLOORS).toHaveLength(10);
  FLOORS.forEach((f, i) => {
    expect(f.level).toBe(i + 1);
    expect(f.tiles).toHaveLength(FLOOR_H);
    for (const r of f.tiles) expect(r).toHaveLength(FLOOR_W);
  });
});

test('start on 7F, exit on 2F, respawn in 7F 과방', () => {
  expect(findTile(FLOORS[6], 'S')).not.toBeNull();
  expect(findTile(FLOORS[1], 'E')).not.toBeNull();
  expect(findTile(FLOORS[6], 'R')).not.toBeNull();
  FLOORS.forEach((f, i) => {
    if (i !== 6) { expect(findTile(f, 'S')).toBeNull(); expect(findTile(f, 'R')).toBeNull(); }
    if (i !== 1) expect(findTile(f, 'E')).toBeNull();
  });
});

test('stairs line up between floors', () => {
  for (let i = 0; i < 9; i++) expect(findTile(FLOORS[i], 'U')).toEqual(findTile(FLOORS[i + 1], 'D'));
  expect(findTile(FLOORS[9], 'U')).toBeNull();
  expect(findTile(FLOORS[0], 'D')).toBeNull();
});

test('border is unbreakable wall', () => {
  for (const f of FLOORS) {
    expect(f.tiles[0].every(t => t === '#')).toBe(true);
    expect(f.tiles[FLOOR_H - 1].every(t => t === '#')).toBe(true);
    expect(f.tiles.every(r => r[0] === '#' && r[FLOOR_W - 1] === '#')).toBe(true);
  }
});

test('guard paths stay on walkable non-safe tiles', () => {
  for (const f of FLOORS) for (const [x, y] of f.guardPath) {
    expect(isWalkable(f.tiles[y][x])).toBe(true);
    expect(f.tiles[y][x]).not.toBe('K');
  }
});

test('guards on floors 2-10, none on 1F', () => {
  expect(FLOORS[0].guardPath).toHaveLength(0);
  for (const f of FLOORS.slice(1)) expect(f.guardPath.length).toBeGreaterThanOrEqual(2);
});

test('1F has a blocked hidden-route spot', () => {
  expect(findTile(FLOORS[0], 'X')).not.toBeNull();
  expect(isWalkable('X')).toBe(false);
});

test('every floor: stairs and exits reachable on foot from each other', () => {
  for (const f of FLOORS) {
    const pts = (['U', 'D', 'S', 'E', 'R'] as const).map(t => findTile(f, t)).filter(p => p !== null);
    for (const p of pts.slice(1)) expect(reachable(f.tiles, pts[0]!, p!)).toBe(true);
  }
});

test('parseFloor rejects bad input', () => {
  expect(() => parseFloor(1, ['#?'], [])).toThrow();
  expect(() => parseFloor(1, ['##'], [])).toThrow();
});

test('과방 floor and its respawn tile are both safe', () => {
  expect(isSafe('K')).toBe(true);
  expect(isSafe('R')).toBe(true);
  for (const t of ['.', 'U', 'D', 'S', 'E'] as const) expect(isSafe(t)).toBe(false);
});
