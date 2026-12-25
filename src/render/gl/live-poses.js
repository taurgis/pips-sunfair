/** @file The arithmetic of the live drawing: where the points of a part go, and which light a face takes. */
import { DIRECTIONS } from '../../shared/palette.js';

const TURN = Math.PI * 2;

/** Worked out once: the ride along asks again, and working it out was its longest step. */
let codes = /** @type {Uint8Array|null} */ (null);

/** The light code for each normal, folded onto a square of 64 by 64 (as `codeOf` of the bake). */
export function codePixels() {
  return (codes ??= workedOut());
}

function workedOut() {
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
  const ct = Math.cos(part.turn * TURN), st = Math.sin(part.turn * TURN);
  const cp = part.pitch ? Math.cos(part.pitch * TURN) : 1, sp = part.pitch ? Math.sin(part.pitch * TURN) : 0;
  const cr = part.roll ? Math.cos(part.roll * TURN) : 1, sr = part.roll ? Math.sin(part.roll * TURN) : 0;
  // Rows of pitch times roll (x: cr, -sr, 0; z: sp*sr, sp*cr, cp), then turned about the upright. No lists: this runs often.
  into[at] = ct * cr + st * sp * sr;
  into[at + 1] = -ct * sr + st * sp * cr;
  into[at + 2] = st * cp;
  into[at + 4] = cp * sr;
  into[at + 5] = cp * cr;
  into[at + 6] = -sp;
  into[at + 8] = -st * cr + ct * sp * sr;
  into[at + 9] = st * sr + ct * sp * cr;
  into[at + 10] = ct * cp;
  into[at + 3] = part.x;
  into[at + 7] = part.height;
  into[at + 11] = part.y;
}

/**
 * Turns the matrix from `at` with the island, by the cosine and sine of the view (view.js): then the part lies and is lit
 * as it is seen.
 */
export function turnPose(into, at, cos, sin) {
  for (let k = 0; k < 4; k++) {
    const x = into[at + k], z = into[at + 8 + k];
    into[at + k] = cos * x + sin * z;
    into[at + 8 + k] = cos * z - sin * x;
  }
}
