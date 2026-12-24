/**
 * @file What is reserved: one bit for each quarter tile and tick. One body at a time, or nobody goes there.
 *
 * Who stands still on a path, to look or to sweep, could be brushed by somebody who steps on or off it from the
 * side, past the next quarter. So both note the tile: nobody stands where somebody steps, and nobody steps where
 * somebody stands.
 */
import { TILES } from '../../shared/iso.js';
import { LAST } from './constants.js';
import { CELLS } from './cells.js';

function createBits(places) {
  const bits = new Uint32Array(Math.ceil((places * LAST) / 32));
  return {
    has(place, t) {
      const bit = place * LAST + t;
      return (bits[bit >>> 5] >>> (bit & 31)) & 1;
    },
    set(place, t) {
      const bit = place * LAST + t;
      bits[bit >>> 5] |= 1 << (bit & 31);
    },
    clear(place, t) {
      const bit = place * LAST + t;
      bits[bit >>> 5] &= ~(1 << (bit & 31));
    },
  };
}

export function createLanes() {
  const quarters = createBits(CELLS);
  return { taken: quarters.has, set: quarters.set, clear: quarters.clear };
}

/** The ticks around one at which the other is too near. */
const AROUND = 2;

export function createSides() {
  const stands = createBits(TILES);
  /* Never given back: who turns round leaves a mark that only keeps somebody from standing there. */
  const steps = createBits(TILES);
  const any = (bits, tile, from, to) => {
    for (let t = Math.max(0, from - AROUND); t <= Math.min(LAST - 1, to + AROUND); t++) if (bits.has(tile, t)) return true;
    return false;
  };
  const mark = (bits, tile, from, to) => {
    for (let t = Math.max(0, from); t <= Math.min(LAST - 1, to); t++) bits.set(tile, t);
  };
  return {
    /** May somebody step on or off the path by quarter c between these ticks? */
    mayStep: (c, from, to) => !any(stands, c >> 2, from, to),
    step: (c, from, to) => mark(steps, c >> 2, from, to),
    /** May somebody stand on quarter c between these ticks? */
    mayStand: (c, from, to) => !any(steps, c >> 2, from, to) && !any(stands, c >> 2, from, to),
    stand: (c, from, to) => mark(stands, c >> 2, from, to),
    leave(c, from, to) {
      for (let t = Math.max(0, from); t <= Math.min(LAST - 1, to); t++) stands.clear(c >> 2, t);
    },
  };
}
