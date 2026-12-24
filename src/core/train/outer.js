/**
 * @file Lines that may fit where the drawn one does not: the same ring pushed out to the far side of what stands in
 * it, and a ring round the whole island.
 */
import { N } from '../../shared/iso.js';
import { open } from './ground.js';
import { cleanStroke } from './stroke.js';

/** So far out, in tiles, a ring may be pushed: a little first, then as far as the beach and its bridges. */
export const OUT = [6, 16];
/** A ring round the island goes through so many points. */
const AROUND = 48;

/** Whether rails may lie at this point. */
const free = (ground, x, y) => x >= 1 && y >= 1 && x < N - 1 && y < N - 1 && open(ground, Math.floor(y) * N + Math.floor(x));

/** The furthest point where rails may lie on the way out from the middle, between `from` and `to` tiles from it. */
function furthest(ground, [cx, cy], [ux, uy], from, to) {
  let best = null;
  for (let t = from; t <= to; t++) if (free(ground, cx + ux * t, cy + uy * t)) best = /** @type {[number, number]} */ ([cx + ux * t, cy + uy * t]);
  return best;
}

const middle = (points) => /** @type {[number, number]} */ ([
  points.reduce((sum, p) => sum + p[0], 0) / points.length, points.reduce((sum, p) => sum + p[1], 0) / points.length,
]);

/**
 * A ring with each of its points pushed away from its middle, so far as `extra` tiles; null when nothing is left.
 * @param {Uint8Array} ground @param {[number, number][]} points @param {number} extra
 */
export function outward(ground, points, extra) {
  const centre = middle(points);
  const out = points.map(([x, y]) => {
    const [a, b] = [x - centre[0], y - centre[1]];
    const r = Math.sqrt(a * a + b * b) || 1;
    return furthest(ground, centre, [a / r, b / r], r, r + extra) ?? /** @type {[number, number]} */ ([x, y]);
  });
  return cleanStroke(out);
}

/** A ring along the rim of everything where rails may lie, or null. @param {Uint8Array} ground */
export function rim(ground) {
  const all = [];
  for (let tile = 0; tile < ground.length; tile++) {
    if (open(ground, tile)) all.push(/** @type {[number, number]} */ ([(tile % N) + 0.5, Math.floor(tile / N) + 0.5]));
  }
  if (!all.length) return null;
  const centre = middle(all);
  const ring = [];
  // The directions round, as the corners of a square seen from its middle: no sines, so the same on every device.
  for (let k = 0; k <= AROUND; k++) {
    const at = ((k % AROUND) / AROUND) * 8;
    const [a, b] = at < 2 ? [1, at - 1] : at < 4 ? [3 - at, 1] : at < 6 ? [-1, 5 - at] : [at - 7, -1];
    const r = Math.sqrt(a * a + b * b);
    const point = furthest(ground, centre, [a / r, b / r], 2, N);
    if (point) ring.push(point);
  }
  return cleanStroke(ring);
}
