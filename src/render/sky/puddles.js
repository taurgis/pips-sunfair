/**
 * @file Where the water stands. The same places as the land draws (the bytes of render/land/ground.js, and the
 * edge of a puddle in the shader of render/gl/); a test holds the two together.
 */
import { rnd } from '../../core/world/noise.js';

const low = (x, y) => rnd(x + 3, y + 3, 21) < 0.2;

/** May a puddle grow on this tile, when it is path or yard? */
export const puddleTile = (x, y) => low(x, y) && !low(x - 1, y) && !low(x, y - 1) && !low(x - 1, y - 1) && !low(x + 1, y - 1);

const fade = (d) => (d >= 1 ? 0 : 1 - d * d * (3 - 2 * d));

/**
 * Is the point (x, y) in water, when the ground is so wet? Somebody who walks is on a path or in a yard.
 * @param {number} x @param {number} y @param {number} wet 0 to 1
 */
export function inPuddle(x, y, wet) {
  if (wet <= 0) return false;
  const tx = Math.floor(x);
  const ty = Math.floor(y);
  // The puddle of this tile, or one that reaches over from a neighbour.
  for (let v = ty - 1; v <= ty + 1; v++) {
    for (let u = tx - 1; u <= tx + 1; u++) {
      const dx = Math.abs(x - u - 0.5);
      const dy = Math.abs(y - v - 0.5);
      if (dx < 1 && dy < 1 && fade(dx) * fade(dy) > 1.02 - 0.72 * wet && puddleTile(u, v)) return true;
    }
  }
  return false;
}
