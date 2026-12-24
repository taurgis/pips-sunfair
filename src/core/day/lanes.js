/** @file What is reserved: one bit for each quarter tile and tick. One body at a time, or nobody goes there. */
import { LAST } from './constants.js';
import { CELLS } from './cells.js';

export function createLanes() {
  const busy = new Uint32Array(Math.ceil((CELLS * LAST) / 32));
  const taken = (c, t) => {
    const bit = c * LAST + t;
    return (busy[bit >>> 5] >>> (bit & 31)) & 1;
  };
  const set = (c, t) => {
    const bit = c * LAST + t;
    busy[bit >>> 5] |= 1 << (bit & 31);
  };
  const clear = (c, t) => {
    const bit = c * LAST + t;
    busy[bit >>> 5] &= ~(1 << (bit & 31));
  };
  return { taken, set, clear };
}
