/**
 * @file The little squares of one frame: drops, fireworks, hearts. One buffer that is used again and again, in the
 * eight numbers of `painter.frame` (x, height, y, size in the largest pixels, red, green, blue, how much).
 */
import { HEIGHT_PX } from '../../shared/iso.js';

const SPECK = 8;

export function createSpecks(most = 6000) {
  const data = new Float32Array(most * SPECK);
  let count = 0;

  /** @param {number} x @param {number} height @param {number} y @param {number} size @param {number[]} c @param {number} much */
  function add(x, height, y, size, c, much) {
    if (count >= most || much <= 0) return;
    const i = count++ * SPECK;
    data[i] = x;
    data[i + 1] = height;
    data[i + 2] = y;
    data[i + 3] = size;
    data[i + 4] = c[0];
    data[i + 5] = c[1];
    data[i + 6] = c[2];
    data[i + 7] = much;
  }

  return {
    add,
    /** A square `across` pixels to the right and `up` pixels above a place, as seen on the screen. */
    at(x, height, y, across, up, size, c, much) {
      add(x + across / 64, height + up / HEIGHT_PX, y - across / 64, size, c, much);
    },
    clear() {
      count = 0;
    },
    get count() {
      return count;
    },
    /**
     * These and `others` in one list. @param {Float32Array} [others]
     * @returns {Float32Array}
     */
    with(others) {
      const room = others ? Math.min(others.length, data.length - count * SPECK) : 0;
      if (others) for (let i = 0; i < room; i++) data[count * SPECK + i] = others[i];
      return data.subarray(0, count * SPECK + room);
    },
  };
}

/** @typedef {ReturnType<typeof createSpecks>} Specks */
