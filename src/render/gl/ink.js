/**
 * @file For every number of the palette, the number of the ink line round it and of the softer line where one thing lies
 * over another, as the bake draws them (tools/bake/colours.mjs; a test holds the two together). Live parts need them:
 * their ink is drawn while the park is, not baked.
 */
import { FIRST_FIXED, FIRST_INK, PALETTE, ROLES, roleNumber } from '../../shared/palette.js';

const channels = PALETTE.map((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)));
const WEIGHTS = [2, 4, 3];

function nearest(from, to, want) {
  let best = from;
  let found = Infinity;
  for (let n = from; n < to; n++) {
    const d = channels[n].reduce((sum, v, k) => sum + WEIGHTS[k] * (v - want[k]) ** 2, 0);
    if (d < found) [best, found] = [n, d];
  }
  return best;
}

/** 256 times (outline, softer line, 0, 255). */
export function inkNumbers() {
  const out = new Uint8Array(256 * 4);
  channels.forEach((colour, n) => {
    const role = n > 0 && n <= ROLES.length * 4;
    const own = role ? roleNumber(ROLES[(n - 1) >> 2], 'ink') : 0;
    const outline = role ? own : nearest(FIRST_INK, FIRST_FIXED, colour.map((v, i) => v * 0.36 + [14, 16, 34][i]));
    const inner = role ? own : nearest(FIRST_INK, PALETTE.length, colour.map((v, i) => v * 0.5 + [8, 10, 26][i]));
    out.set([outline, inner, 0, 255], n * 4);
  });
  return out;
}
