/**
 * @file What rails can do on each tile, as bits that core/park/ fills in and the planner reads. The outer row of the
 * island stays 0, so no step ever leaves it.
 */
import { N, TILES } from '../../shared/iso.js';

/** Free grass: rails or a platform. */
export const LIE = 1;
/** Shallow sea: rails only, on a bridge. */
export const SEA = 2;
/** A path that rails may cross while they run along x, or along y. */
const CROSS_X = 4;
const CROSS_Y = 8;
/** A path that leads to the gate of the park. */
export const PATH = 16;
/** A path is run across, not along: at most so many tiles of it in the direction of the rails. */
const WIDE = 3;

/** How many path tiles lie in a row through this one, one way. */
function run(ground, tile, step) {
  let n = 1;
  for (const way of [-step, step]) {
    for (let k = 1; k <= WIDE && ground[tile + way * k] & PATH; k++) n++;
  }
  return n;
}

/**
 * Sets which paths may be crossed. `barred`: tiles where somebody steps in or out, such as the gate of a ride.
 * @param {Uint8Array} ground with `PATH` set @param {Iterable<number>} barred
 */
export function markCrossings(ground, barred) {
  const kept = new Set(barred);
  for (let tile = 0; tile < TILES; tile++) {
    if (!(ground[tile] & PATH) || kept.has(tile)) continue;
    if (run(ground, tile, 1) <= WIDE) ground[tile] |= CROSS_X;
    if (run(ground, tile, N) <= WIDE) ground[tile] |= CROSS_Y;
  }
}

/** Rails may lie here, on grass or over the sea. */
export const open = (ground, tile) => (ground[tile] & (LIE | SEA)) !== 0;
/** Rails running in direction `dir` may cross the path here. */
export const crossable = (ground, tile, dir) => dir % 2 === 0 && (ground[tile] & (dir % 4 ? CROSS_Y : CROSS_X)) !== 0;
