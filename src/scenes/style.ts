import type { Tile } from '../rules/destruction';

export const FONT = '"Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", "NanumGothic", sans-serif';
export const TILE = 32;

/** Tileset order: a tile's index in the generated tileset texture. */
export const TILE_ORDER: Tile[] = ['#', 'w', 'g', 'd', '.', 'U', 'D', 'S', 'E', 'K', 'R', 'X'];
export const TILE_COLOR: Record<Tile, number> = {
  '#': 0x3a3f4b, w: 0x7d8290, g: 0x8fd3ff, d: 0x9c6b3f, '.': 0x23262e, U: 0xffd43b, D: 0xfab005,
  S: 0x23262e, E: 0x4c6ef5, K: 0x2f9e44, R: 0x2f9e44, X: 0x1a1c21,
};
export const tileIndex = (t: Tile): number => TILE_ORDER.indexOf(t);
