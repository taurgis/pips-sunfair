/**
 * @file Water that a child draws (docs/water.md). It is kept as the paths are: tile → when it came, was there and went
 * (paths.js). Here: what is wet, what lies inside a line that comes round, and pouring and draining.
 */
import { LAKE } from '../../shared/water.js';
import { N, TILES, xyOf } from '../../shared/iso.js';
import { layPath, liftPath } from './paths.js';
import { beside } from './stays.js';

/** @typedef {import('../../contracts.js').ParkState} ParkState */

/** The water that is there now, 1 for each tile. @param {{ water?: Map<number, any> }} state */
export function waterNow(state) {
  const wet = new Uint8Array(TILES);
  for (const [tile, stay] of state.water ?? []) if (stay.until === undefined) wet[tile] = 1;
  return wet;
}

/** From when each tile has been water today, sorted by tile: what grows there makes way from then. @returns {[number, number][]} */
export const waterFrom = (water) => [...(water ?? [])].map(([tile, stay]) => /** @type {[number, number]} */ ([tile, stay.before?.[0]?.[0] ?? stay.opens]))
  .sort((a, b) => a[0] - b[0]);

/** Every tile of the island that the outside reaches without crossing a wall. */
function outside(wall) {
  const out = new Uint8Array(TILES);
  const queue = [];
  const visit = (tile) => {
    if (out[tile] || wall(tile)) return;
    out[tile] = 1;
    queue.push(tile);
  };
  for (let i = 0; i < N; i++) for (const tile of [i, (N - 1) * N + i, i * N, i * N + N - 1]) visit(tile);
  for (let i = 0; i < queue.length; i++) for (const next of beside(queue[i])) visit(next);
  return out;
}

/**
 * What a line closes off: the tiles that the outside of the island reached before and does not reach with the line there.
 * Water that is there already closes it too, so what it had closed off before stays as it is.
 * @param {number[]} tiles the line @param {(tile: number) => boolean} [wet] what walls stand there already
 * @returns {number[]}
 */
export function insideOf(tiles, wet = () => false) {
  const line = new Set(tiles);
  const before = outside(wet);
  const after = outside((tile) => line.has(tile) || wet(tile));
  const found = [];
  for (let tile = 0; tile < TILES; tile++) if (before[tile] && !after[tile] && !line.has(tile) && !wet(tile)) found.push(tile);
  return found;
}

/** A lake, not an ocean: what a line closes off counts only when it is not too large. */
export const lakeOf = (inside) => (inside.length <= LAKE ? inside : []);

export function pour(state, tiles, at) {
  if (!tiles.length) return;
  state.water ??= new Map();
  for (const tile of tiles) layPath(state.water, tile, at);
}

export function drain(state, tiles, at) {
  if (!state.water) return;
  for (const tile of tiles) liftPath(state.water, tile, at);
  if (!state.water.size) delete state.water;
}

/** A point for the words of a refusal. @returns {[number, number]} the middle of a tile */
export function middleOf(tile) {
  const [x, y] = xyOf(tile);
  return [x + 0.5, y + 0.5];
}
