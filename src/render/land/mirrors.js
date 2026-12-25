/** @file The lamps that stand beside water, for their warm streaks in it (docs/water.md section 8). */
import { thingTiles } from '../../core/park/stays.js';
import { N, TILES, xyOf } from '../../shared/iso.js';
import { lampGlow } from '../sky/index.js';

/** No more lamps show in the water than the land's program takes. */
export const MIRRORS = 16;
/** How near to water a lamp has to stand, in tiles. */
const NEAR = 3;
const LAMPS = new Set(['lamp', 'lantern']);

function beside(water, x, y) {
  for (let v = -NEAR; v <= NEAR; v++) {
    for (let u = -NEAR; u <= NEAR; u++) {
      const tile = (Math.floor(y) + v) * N + Math.floor(x) + u;
      if (tile >= 0 && tile < TILES && water[tile]) return true;
    }
  }
  return false;
}

/**
 * @param {Uint8Array} water from `waterAt` @param {[number, number][]} posts where the path lamps stand
 * @param {any} state the park @param {number} t
 * @returns {Float32Array} x, y and strength for each
 */
export function lampsInWater(water, posts, state, t) {
  const out = [];
  if (!water.includes(1)) return new Float32Array(0);
  const look = (x, y) => {
    if (out.length >= MIRRORS * 3 || !beside(water, x, y)) return;
    const much = lampGlow(x, y, t);
    if (much > 0) out.push(x, y, much);
  };
  for (const thing of state.things) {
    if (!LAMPS.has(thing.kind) || thing.opens > t || thing.until <= t) continue;
    const [x, y] = xyOf(thingTiles(thing)[0]);
    look(x + 0.5, y + 0.5);
  }
  for (const [x, y] of posts) look(x + 0.18, y + 0.18);
  return new Float32Array(out);
}
