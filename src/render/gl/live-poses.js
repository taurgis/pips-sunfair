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
 * the way it looks, then the pitch, then the turn (`RidePart`). `round`: x and y change places at the end.
 */
export function poseOf(into, at, part, round = false) {
  const ct = Math.cos(part.turn * TURN), st = Math.sin(part.turn * TURN);
  const cp = part.pitch ? Math.cos(part.pitch * TURN) : 1, sp = part.pitch ? Math.sin(part.pitch * TURN) : 0;
  const cr = part.roll ? Math.cos(part.roll * TURN) : 1, sr = part.roll ? Math.sin(part.roll * TURN) : 0;
  const X = round ? at + 8 : at, Y = round ? at : at + 8;
  // Rows of pitch times roll (x: cr, -sr, 0; z: sp*sr, sp*cr, cp), then turned about the upright. No lists: this runs often.
  into[X] = ct * cr + st * sp * sr;
  into[X + 1] = -ct * sr + st * sp * cr;
  into[X + 2] = st * cp;
  into[at + 4] = cp * sr;
  into[at + 5] = cp * cr;
  into[at + 6] = -sp;
  into[Y] = -st * cr + ct * sp * sr;
  into[Y + 1] = st * sr + ct * sp * cr;
  into[Y + 2] = ct * cp;
  into[X + 3] = part.x;
  into[at + 7] = part.height;
  into[Y + 3] = part.y;
}

/** The same matrix as it is seen when the view was turned. */
export function seenPose(into, at, cos, sin) {
  for (let k = 0; k < 4; k++) {
    const x = into[at + k], z = into[at + 8 + k];
    into[at + k] = cos * x - sin * z;
    into[at + 8 + k] = sin * x + cos * z;
  }
}
