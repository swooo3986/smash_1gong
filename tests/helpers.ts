import type { Tile } from '../src/rules/destruction';
import { isWalkable } from '../src/rules/floors';

/** Plain flood fill for the player (who may enter 과방): can `to` be reached from `from`? */
export function reachable(tiles: Tile[][], from: [number, number], to: [number, number]): boolean {
  const seen = new Set([from.join()]);
  const q = [from];
  while (q.length) {
    const [x, y] = q.shift()!;
    if (x === to[0] && y === to[1]) return true;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n: [number, number] = [x + dx, y + dy];
      if (tiles[n[1]]?.[n[0]] && isWalkable(tiles[n[1]][n[0]]) && !seen.has(n.join())) { seen.add(n.join()); q.push(n); }
    }
  }
  return false;
}
