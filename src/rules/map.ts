export const TILE = 32;

export type Vec = { x: number; y: number };
export type Cell = { cx: number; cy: number };
export type FloorId = 7 | 2;
export type BreakableKind = 'desk' | 'glass' | 'cabinet';

export const KINDS: Record<BreakableKind, { hp: number; points: number }> = {
  desk: { hp: 2, points: 10 },
  glass: { hp: 1, points: 15 },
  cabinet: { hp: 3, points: 25 },
};

export interface Breakable { id: string; kind: BreakableKind; cell: Cell; hp: number }

export interface FloorMap {
  id: FloorId;
  width: number;
  height: number;
  walls: boolean[][];
  club: boolean[][];
  stairs: Cell[];
  stairsArrival: Cell;
  exit: Cell[];
  playerSpawn: Cell | null;
  guardSpawns: Cell[];
  breakables: Breakable[];
}

const BREAKABLE_CHARS: Record<string, BreakableKind> = { d: 'desk', g: 'glass', c: 'cabinet' };

export function parseFloor(id: FloorId, rows: string[]): FloorMap {
  const width = rows[0].length;
  const walls: boolean[][] = [];
  const club: boolean[][] = [];
  const stairs: Cell[] = [];
  const exit: Cell[] = [];
  const guardSpawns: Cell[] = [];
  const breakables: Breakable[] = [];
  let stairsArrival: Cell | null = null;
  let playerSpawn: Cell | null = null;

  rows.forEach((row, cy) => {
    if (row.length !== width) throw new Error(`floor ${id}: row ${cy} is ${row.length} wide, expected ${width}`);
    walls.push([...row].map((ch) => ch === '#'));
    club.push([...row].map((ch) => ch === 'C' || ch === 'P'));
    [...row].forEach((ch, cx) => {
      const cell = { cx, cy };
      const kind = BREAKABLE_CHARS[ch];
      if (kind) breakables.push({ id: `${id}:${cx},${cy}`, kind, cell, hp: KINDS[kind].hp });
      else if (ch === 'S') stairs.push(cell);
      else if (ch === 'A') stairsArrival = cell;
      else if (ch === 'E') exit.push(cell);
      else if (ch === 'G') guardSpawns.push(cell);
      else if (ch === 'P') playerSpawn = cell;
      else if (!'#.C'.includes(ch)) throw new Error(`floor ${id}: unknown character "${ch}" at ${cx},${cy}`);
    });
  });
  if (!stairsArrival) throw new Error(`floor ${id}: no stair arrival (A)`);

  return {
    id, width, height: rows.length, walls, club, stairs, stairsArrival,
    exit, playerSpawn, guardSpawns, breakables,
  };
}

export const toCell = (p: Vec): Cell => ({ cx: Math.floor(p.x / TILE), cy: Math.floor(p.y / TILE) });

export const cellCenter = (c: Cell): Vec => ({ x: (c.cx + 0.5) * TILE, y: (c.cy + 0.5) * TILE });

const STEPS = [[0, 1], [1, 0], [0, -1], [-1, 0]];

export function findPath(map: FloorMap, from: Cell, to: Cell, blocked: (c: Cell) => boolean): Cell[] {
  const key = (c: Cell) => c.cy * map.width + c.cx;
  const cameFrom = new Map<number, Cell>();
  const queue: Cell[] = [from];
  for (let i = 0; i < queue.length; i++) {
    const cur = queue[i];
    if (cur.cx === to.cx && cur.cy === to.cy) {
      const path: Cell[] = [];
      for (let c = cur; key(c) !== key(from); c = cameFrom.get(key(c))!) path.push(c);
      return path.reverse();
    }
    for (const [dx, dy] of STEPS) {
      const next = { cx: cur.cx + dx, cy: cur.cy + dy };
      if (next.cx < 0 || next.cy < 0 || next.cx >= map.width || next.cy >= map.height) continue;
      if (key(next) === key(from) || cameFrom.has(key(next)) || blocked(next)) continue;
      cameFrom.set(key(next), cur);
      queue.push(next);
    }
  }
  return [];
}

export function lineOfSight(a: Vec, b: Vec, opaque: (c: Cell) => boolean): boolean {
  const dist = Math.hypot(b.x - a.x, b.y - a.y);
  const steps = Math.ceil(dist / (TILE / 4));
  for (let i = 1; i < steps; i++) {
    const p = { x: a.x + ((b.x - a.x) * i) / steps, y: a.y + ((b.y - a.y) * i) / steps };
    if (opaque(toCell(p))) return false;
  }
  return true;
}
