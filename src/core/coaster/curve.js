/**
 * @file From a planned line to the saved points (whole sixteenths of a tile), and from the saved points back to
 * a smooth track. What is checked and ridden is always the track that comes out of the saved points.
 */
import { length, nearest } from './maths.js';
import { SPACING, STEP } from './rules.js';

/** Points `step` apart along a closed line, measured in the flat. Each row of `line` is [x, y, ...more]. */
export function evenly(line, step) {
  const ends = [0];
  const n = line.length;
  for (let i = 1; i <= n; i++) ends.push(ends[i - 1] + length(line[i % n][0] - line[i - 1][0], line[i % n][1] - line[i - 1][1]));
  const total = ends[n];
  const count = Math.max(4, nearest(total / step));
  const out = [];
  let i = 0;
  for (let k = 0; k < count; k++) {
    const s = total * k / count;
    while (i < n - 1 && ends[i + 1] < s) i++;
    const f = ends[i + 1] > ends[i] ? (s - ends[i]) / (ends[i + 1] - ends[i]) : 0;
    out.push(line[i].map((v, c) => v + (line[(i + 1) % n][c] - v) * f));
  }
  return out;
}

/** The line as saved: x, y and height of points about a tile apart, in sixteenths, station first. */
export const pack = (line) => evenly(line, SPACING).flatMap((p) => p.map((v) => nearest(v * 16)));

/** A smooth closed curve past the saved points (a cubic B-spline), sampled `STEP` apart in the flat. */
export function unpack(points) {
  const n = points.length / 3;
  const at = (i, c) => points[((i + n) % n) * 3 + c] / 16;
  const fine = [];
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 8; k++) {
      const t = k / 8;
      const u = 1 - t;
      const w = [u * u * u / 6, (3 * t * t * t - 6 * t * t + 4) / 6, (-3 * t * t * t + 3 * t * t + 3 * t + 1) / 6, t * t * t / 6];
      fine.push([0, 1, 2].map((c) => w[0] * at(i - 1, c) + w[1] * at(i, c) + w[2] * at(i + 1, c) + w[3] * at(i + 2, c)));
    }
  }
  const even = evenly(fine, STEP);
  const x = Float64Array.from(even, (p) => p[0]);
  const y = Float64Array.from(even, (p) => p[1]);
  const h = Float64Array.from(even, (p) => p[2]);
  let total = 0;
  for (let i = 0; i < even.length; i++) total += length(x[(i + 1) % even.length] - x[i], y[(i + 1) % even.length] - y[i]);
  return { n: even.length, step: total / even.length, x, y, h };
}
