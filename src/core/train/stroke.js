/**
 * @file From what a finger drew to a line that rails can follow: points a tile apart on the island, a loop when its
 * ends are near each other, and without places where it runs through itself.
 */
import { N } from '../../shared/iso.js';

/** A stroke shorter than this, in tiles, is too short for two stops. */
export const SHORTEST = 15;
/** A loop when the ends are nearer than this part of the line, and at least so many tiles. */
const NEAR = 0.2;
const NEAR_LEAST = 6;
const LOOP_LEAST = 26;
const MARGIN = 1.6;

const apart = (a, b) => Math.sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]));
const held = (v) => Math.min(N - MARGIN, Math.max(MARGIN, v));

/** The same line with its points `step` apart. */
function evenly(points, step = 1) {
  const out = [points[0]];
  let left = step;
  for (let i = 1; i < points.length; i++) {
    let [x, y] = points[i - 1];
    const [u, v] = points[i];
    let long = apart([x, y], [u, v]);
    while (long >= left && long > 0) {
      x += (u - x) * left / long;
      y += (v - y) * left / long;
      out.push([x, y]);
      long -= left;
      left = step;
    }
    left -= long;
  }
  return out;
}

const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const cuts = (a, b, c, d) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;

/**
 * Where two pieces of the line cross, the part between them is taken the other way round: the line then touches
 * itself there and no longer cuts. A figure of eight becomes one round.
 */
function untangle(points) {
  let line = points;
  for (let pass = 0; pass < 12; pass++) {
    let found = false;
    for (let i = 0; i + 3 < line.length && !found; i++) {
      for (let j = i + 2; j + 1 < line.length && !found; j++) {
        if (!cuts(line[i], line[i + 1], line[j], line[j + 1])) continue;
        line = [...line.slice(0, i + 1), ...line.slice(i + 1, j + 1).reverse(), ...line.slice(j + 1)];
        found = true;
      }
    }
    if (!found) break;
  }
  return line;
}

/**
 * @param {[number, number][]} raw
 * @param {number} [least] a new piece of a railway may be shorter than a whole one
 * @returns {{ points: [number, number][], closed: boolean }|null} null when it is too short
 */
export function cleanStroke(raw, least = SHORTEST) {
  const usable = raw.filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1])).map(([x, y]) => /** @type {[number, number]} */ ([held(x), held(y)]));
  if (usable.length < 2) return null;
  let points = evenly(usable);
  if (points.length <= least) return null;
  const gap = apart(points[0], points[points.length - 1]);
  const closed = points.length > LOOP_LEAST && gap < Math.max(NEAR_LEAST, points.length * NEAR);
  if (closed) points = evenly([...points, points[0]]);
  return { points: /** @type {[number, number][]} */ (untangle(points)), closed };
}
