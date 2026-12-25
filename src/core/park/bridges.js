/**
 * @file Bridges (docs/water.md section 3): a path over water. Over open water it is a flat deck of any shape; over the way of
 * the boats it climbs, on a ramp, a straight stretch of one to three tiles of arch and a ramp down again. Here: which tiles
 * are which, and whether there is room for it. For the rules and for the picture.
 */
import { N, TILES } from '../../shared/iso.js';

/** A hump spans at most so many tiles. */
const WIDEST = 3;

/**
 * @typedef {{ arch: Uint8Array, ramp: Int8Array, bad: number[] }} Bridges
 * `arch`: 1 for a tile of an arch that runs along x, 2 along y. `ramp`: the step towards the arch, or 0. `bad`: the sailed path tiles
 * that have no room for their ramps.
 */

/**
 * @param {{ path: Uint8Array, sailed: Uint8Array, held: Uint8Array }} parts the paths now; the tiles that boats sail on; and the
 *   tiles where somebody steps in or out, or where rails cross, which are never an arch or a ramp
 * @returns {Bridges}
 */
export function bridgesOf({ path, sailed, held }) {
  const arch = new Uint8Array(TILES);
  const ramp = new Int8Array(TILES);
  const bad = [];
  const done = new Uint8Array(TILES);
  const there = (tile) => tile >= 0 && tile < TILES && path[tile] === 1;
  /** Paths beside a tile, across a bridge that runs in steps of `step`. */
  const side = (tile, step) => {
    const across = step === 1 ? N : 1;
    return there(tile - across) || there(tile + across);
  };
  const high = (tile) => there(tile) && sailed[tile] === 1;
  for (let start = 0; start < TILES; start++) {
    if (done[start] || !high(start)) continue;
    const alongX = there(start - 1) || there(start + 1);
    const step = alongX ? 1 : N;
    /* A tile of path between two that are sailed is part of the same hump. */
    const carries = (tile) => high(tile) || (there(tile) && high(tile + step) && high(tile - step));
    let [first, last] = [start, start];
    while (carries(first - step)) first -= step;
    while (carries(last + step)) last += step;
    const tiles = [];
    for (let tile = first; tile <= last; tile += step) tiles.push(tile);
    const ends = [first - step, last + step];
    const fits = tiles.length <= WIDEST && [...tiles, ...ends].every((tile) => there(tile) && !side(tile, step) && !held[tile]);
    for (const tile of tiles) done[tile] = 1;
    if (!fits) {
      bad.push(...tiles.filter((tile) => sailed[tile]));
      continue;
    }
    for (const tile of tiles) arch[tile] = alongX ? 1 : 2;
    ramp[ends[0]] = step;
    ramp[ends[1]] = -step;
  }
  return { arch, ramp, bad };
}
