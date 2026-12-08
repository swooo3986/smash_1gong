import type { Tile } from './destruction';

/*
 * Tiles
 *   #  outer wall (never breaks)      w  inner wall      g  glass      d  desk
 *   .  floor                          U  stairs up       D  stairs down
 *   S  start (7F)                     E  main exit (2F)
 *   K  과방 floor (guards can't enter) R  과방 respawn point (7F)
 *   X  blocked spot (1F hidden route, acts as a wall in M1)
 */
export interface Floor {
  level: number;
  tiles: Tile[][];
  /** Tile coords [x, y]; the guard walks them in order and back. */
  guardPath: [number, number][];
}

export const FLOOR_W = 40;
export const FLOOR_H = 22;

const TILES = new Set<string>(['#', 'w', 'g', 'd', '.', 'U', 'D', 'S', 'E', 'K', 'R', 'X']);
const WALKABLE = new Set<Tile>(['.', 'U', 'D', 'S', 'E', 'K', 'R']);

export const isWalkable = (t: Tile): boolean => WALKABLE.has(t);

/** 과방 tiles: guards never enter, chase, or catch here. */
export const isSafe = (t: Tile): boolean => t === 'K' || t === 'R';

export function parseFloor(level: number, rows: string[], guardPath: [number, number][]): Floor {
  if (rows.length !== FLOOR_H || rows.some(r => r.length !== FLOOR_W)) {
    throw new Error(`floor ${level}: must be ${FLOOR_W}x${FLOOR_H}`);
  }
  const bad = rows.join('').split('').find(c => !TILES.has(c));
  if (bad !== undefined) throw new Error(`floor ${level}: unknown tile "${bad}"`);
  return { level, tiles: rows.map(r => r.split('') as Tile[]), guardPath };
}

export function findTile(f: Floor, t: Tile): [number, number] | null {
  for (let y = 0; y < f.tiles.length; y++) {
    const x = f.tiles[y].indexOf(t);
    if (x >= 0) return [x, y];
  }
  return null;
}

// Switchback stairwell: odd floors go up at STAIR_A, even floors at STAIR_B,
// so each floor's U sits exactly where the next floor's D is.
const STAIR_A: [number, number] = [37, 9];
const STAIR_B: [number, number] = [37, 12];

// shortcut: one template for all 10 floors, replace with the real 1공 layout (Tiled) in M4.
function template(level: number): string[] {
  const g = Array.from({ length: FLOOR_H }, () => Array<string>(FLOOR_W).fill('.'));
  const set = (x: number, y: number, t: string) => { g[y][x] = t; };
  for (let x = 0; x < FLOOR_W; x++) { set(x, 0, '#'); set(x, FLOOR_H - 1, '#'); }
  for (let y = 0; y < FLOOR_H; y++) { set(0, y, '#'); set(FLOOR_W - 1, y, '#'); }

  // Rooms above (rows 1-7, front wall row 8) and below (front wall row 13, rows 14-20) a corridor (rows 9-12).
  for (const [front, rows] of [[8, [1, 7]], [13, [14, 20]]] as const) {
    for (const wallX of [13, 26]) for (let y = rows[0]; y <= rows[1]; y++) set(wallX, y, 'w');
    for (let x = 1; x < FLOOR_W - 1; x++) set(x, front, x % 13 >= 3 && x % 13 <= 5 ? 'g' : 'w');
    for (const door of [6, 19, 32]) { set(door, front, '.'); set(door + 1, front, '.'); }
    for (const deskY of [rows[0] + 2, rows[0] + 4]) {
      for (const start of [2, 15, 28]) for (let x = start + 1; x <= start + 8; x += 2) set(x, deskY, 'd');
    }
  }

  if (level < 10) set(...(level % 2 ? STAIR_A : STAIR_B), 'U');
  if (level > 1) set(...((level - 1) % 2 ? STAIR_A : STAIR_B), 'D');

  if (level === 7) {
    // 과방: the bottom-right room, emptied.
    for (let y = 14; y <= 20; y++) for (let x = 27; x <= 38; x++) set(x, y, 'K');
    set(32, 13, 'K'); set(33, 13, 'K');
    set(32, 17, 'R');
    set(20, 10, 'S');
  }
  if (level === 2) set(1, 10, 'E');
  if (level === 1) { set(1, 10, 'X'); set(1, 11, 'X'); }
  return g.map(r => r.join(''));
}

export const FLOORS: Floor[] = Array.from({ length: 10 }, (_, i) =>
  parseFloor(i + 1, template(i + 1), i === 0 ? [] : [[4, 11], [34, 11]]));
