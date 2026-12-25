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

/** What each of four points in a row counts for, at eight places between the middle two. */
const WEIGHTS = Array.from({ length: 8 }, (_, k) => {
  const t = k / 8;
  const u = 1 - t;
  return [u * u * u / 6, (3 * t * t * t - 6 * t * t + 4) / 6, (-3 * t * t * t + 3 * t * t + 3 * t + 1) / 6, t * t * t / 6];
});

/** A smooth closed curve past the saved points (a cubic B-spline), sampled `STEP` apart in the flat. */
export function unpack(points) {
  const n = points.length / 3;
  const fine = [];
  for (let i = 0; i < n; i++) {
    const a = ((i - 1 + n) % n) * 3;
    const b = i * 3;
    const d = ((i + 1) % n) * 3;
    const e = ((i + 2) % n) * 3;
    for (const w of WEIGHTS) {
      const on = (c) => w[0] * (points[a + c] / 16) + w[1] * (points[b + c] / 16) + w[2] * (points[d + c] / 16) + w[3] * (points[e + c] / 16);
      fine.push([on(0), on(1), on(2)]);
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
