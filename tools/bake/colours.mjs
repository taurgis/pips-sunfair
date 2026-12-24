/** @file From a colour or a direction to the numbers that a picture holds. */
import { CODE_INK, DIRECTIONS, FIRST_FIXED, FIRST_INK, PALETTE, ROLES, roleNumber } from '../../src/shared/palette.js';

export { CODE_INK };
const channels = PALETTE.map((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)));
const range = (from, to) => Array.from({ length: to - from }, (_, i) => from + i);
const FIXED = range(FIRST_FIXED, PALETTE.length);
const DARK = range(FIRST_INK, PALETTE.length);

function nearest(list, r, g, b) {
  let best = list[0];
  let found = Infinity;
  for (const n of list) {
    const [R, G, B] = channels[n];
    const d = 2 * (R - r) ** 2 + 4 * (G - g) ** 2 + 3 * (B - b) ** 2;
    if (d < found) [best, found] = [n, d];
  }
  return best;
}

const known = new Map();
/** The number of the colour without a role that is nearest. */
export function numberOf(r, g, b) {
  // What is remembered may not depend on who asked first, so it is found for the rounded colour.
  const [R, G, B] = [Math.round(r), Math.round(g), Math.round(b)];
  const key = (R << 16) | (G << 8) | B;
  let n = known.get(key);
  if (n === undefined) known.set(key, (n = nearest(FIXED, R, G, B)));
  return n;
}

const isRole = (n) => n > 0 && n <= ROLES.length * 4;
const roleInk = (n) => roleNumber(ROLES[(n - 1) >> 2], 'ink');
const inked = (list, k, offset) =>
  channels.map((c, n) => (isRole(n) ? roleInk(n) : nearest(list, ...c.map((v, i) => v * k + offset[i]))));

/** For a number: the number of the ink line round it, and of the softer line where it lies over itself. */
export const OUTLINE = inked(range(FIRST_INK, FIRST_FIXED), 0.36, [14, 16, 34]);
export const INNER = inked(DARK, 0.5, [8, 10, 26]);

/** Whether the first pixel park let this colour shine at night: its warm yellows. */
export const sketchShines = (n) => {
  const [r, g, b] = channels[n];
  return r > 246 && g > 200 && g < 230 && b > 40 && b < 150 && Math.abs(b - 77) > 12;
};

const STEPS = 96;
const codes = new Int16Array(STEPS * STEPS * STEPS).fill(0);
/** The code of the direction that is nearest to this one. */
export function codeOf(x, y, z) {
  const length = Math.hypot(x, y, z) || 1;
  const cell = (v) => Math.min(STEPS - 1, Math.floor(((v / length + 1) / 2) * STEPS));
  const key = (cell(x) * STEPS + cell(y)) * STEPS + cell(z);
  if (codes[key]) return codes[key];
  // Found for the middle of the cell, so that it does not depend on who asked first.
  const [u, v, w] = [x, y, z].map((n) => ((cell(n) + 0.5) / STEPS) * 2 - 1);
  let best = 0;
  let found = -Infinity;
  DIRECTIONS.forEach(([a, b, c], i) => {
    const d = (a * u + b * v + c * w) / Math.hypot(u, v, w);
    if (d > found) [best, found] = [i, d];
  });
  return (codes[key] = best + 2);
}
