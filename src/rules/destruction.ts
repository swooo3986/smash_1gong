/** Map tiles. Meanings are documented in floors.ts. */
export type Tile = '#' | 'w' | 'g' | 'd' | '.' | 'U' | 'D' | 'S' | 'E' | 'K' | 'R' | 'X';

/** Glass, desk, inner wall. Anything else cannot be broken. */
export const BREAK_POINTS: Partial<Record<Tile, number>> = { g: 1, d: 2, w: 3 };

export const isBreakable = (t: Tile): boolean => BREAK_POINTS[t] !== undefined;

export const destructionStage = (points: number): number => Math.min(10, 1 + Math.floor(points / 20));

export const professorHittable = (stage: number): boolean => stage >= 5;
