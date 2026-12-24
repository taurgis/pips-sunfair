/**
 * @file Tiles to pixels and back. The island is 64 by 64 tiles. x runs down to the right on the screen,
 * y down to the left, and [0, 0] is the corner at the top. The view is straight, without a vanishing
 * point, from 30 degrees above: at the largest size a tile is 64 pixels wide and 32 high.
 */

export const N = 64;
export const TILES = N * N;
export const TILE_W = 64;
export const TILE_H = 32;
/** Pixels on the screen for one tile of height: 64 / sqrt(2) * cos(30 degrees). */
export const HEIGHT_PX = 39.19;

/** @returns {import('../contracts.js').Tile} the tile under the point (x, y), in tiles */
export const tileOf = (x, y) => Math.floor(y) * N + Math.floor(x);
export const inIsland = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
/** @returns {[number, number]} the corner of a tile with the smallest x and y */
export const xyOf = (tile) => [tile % N, Math.floor(tile / N)];

/** A quarter of a tile: 0 south-west, 1 south-east, 2 north-east, 3 north-west (contracts.js). */
export const cellOf = (tile, q) => tile * 4 + q;
/** @returns {[number, number]} the middle of a quarter tile */
export function spotOf(cell) {
  const q = cell % 4;
  const [x, y] = xyOf((cell - q) / 4);
  return [x + (q === 1 || q === 2 ? 0.75 : 0.25), y + (q < 2 ? 0.75 : 0.25)];
}

/** @returns {[number, number]} pixels at the largest size, from the top corner of the island */
export const toPixel = (x, y, height = 0) => [(x - y) * (TILE_W / 2), (x + y) * (TILE_H / 2) - height * HEIGHT_PX];
/** @returns {[number, number]} the point on the ground under a pixel */
export function fromPixel(px, py) {
  const across = px / (TILE_W / 2);
  const down = py / (TILE_H / 2);
  return [(down + across) / 2, (down - across) / 2];
}
