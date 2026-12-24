/** @file The two pieces of arithmetic of the live drawing: where the points of a part go, and which light a face takes. */
import { DIRECTIONS } from '../../shared/palette.js';

const TURN = Math.PI * 2;

/** The light code for each normal, folded onto a square of 64 by 64 (as `codeOf` of the bake). */
export function codePixels() {
  const out = new Uint8Array(64 * 64);
  for (let j = 0; j < 64; j++) {
    for (let i = 0; i < 64; i++) {
      let x = (i + 0.5) / 32 - 1, z = (j + 0.5) / 32 - 1;
      const y = 1 - Math.abs(x) - Math.abs(z);
      if (y < 0) [x, z] = [(1 - Math.abs(z)) * Math.sign(x), (1 - Math.abs(x)) * Math.sign(z)];
      let found = -Infinity;
      DIRECTIONS.forEach(([a, b, c], n) => {
        const d = a * x + b * y + c * z;
        if (d > found) [found, out[j * 64 + i]] = [d, n + 2];
      });
    }
  }
  return out;
}

/**
 * The three rows of the matrix that takes a point of a shape to its place from the middle of the ride: first the roll about
 * the way it looks, then the pitch, then the turn (`RidePart`).
 */
export function poseOf(into, at, part) {
  const [ct, st] = [Math.cos(part.turn * TURN), Math.sin(part.turn * TURN)];
  const [cp, sp] = [Math.cos(part.pitch * TURN), Math.sin(part.pitch * TURN)];
  const [cr, sr] = [Math.cos(part.roll * TURN), Math.sin(part.roll * TURN)];
  // Rows of pitch times roll, then turned about the upright.
  const x = [cr, -sr, 0];
  const h = [cp * sr, cp * cr, -sp];
  const z = [sp * sr, sp * cr, cp];
  for (let k = 0; k < 3; k++) {
    into[at + k] = ct * x[k] + st * z[k];
    into[at + 4 + k] = h[k];
    into[at + 8 + k] = -st * x[k] + ct * z[k];
  }
  into[at + 3] = part.x;
  into[at + 7] = part.height;
  into[at + 11] = part.y;
}
