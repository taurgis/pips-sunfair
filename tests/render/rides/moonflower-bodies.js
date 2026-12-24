/**
 * @file For the tests of the Moonflower: its shapes where they are at a moment, and whether two bodies go through each
 * other. Petals, bridge and moth are measured on their triangles; somebody on the ride is a rounded post as tall and
 * as thick as the largest visitor.
 */
import moonflower from '../../../art/models/rides/moonflower.js';
import petals from '../../../art/models/rides/moonflower-petal.js';
import { poseOf } from '../../../src/render/gl/live-poses.js';
import { takeApart } from '../../../tools/bake/triangles.mjs';

const made = new Map();
function shape(model, name) {
  const key = `${model.name}/${name}`;
  let found = made.get(key);
  if (!found) made.set(key, (found = takeApart(model.shapes[name]()).position));
  return found;
}
export const petalShape = (name) => shape(petals, name);
export const bridgeShape = () => shape(moonflower.find((m) => m.name === 'moonflower-bridge'), 'e');

const matrix = new Float32Array(16);
/** The place of a point of a part: [x, height, y] of the ride. */
export function placer(part) {
  poseOf(matrix, 0, part);
  const m = [...matrix];
  return (x, h, z) => [m[0] * x + m[1] * h + m[2] * z + m[3], m[4] * x + m[5] * h + m[6] * z + m[7], m[8] * x + m[9] * h + m[10] * z + m[11]];
}

/** The triangles of a part where it is, and the box round them. */
export function placed(position, part) {
  const at = placer(part);
  const tris = [];
  const low = [1e9, 1e9, 1e9];
  const high = [-1e9, -1e9, -1e9];
  for (let t = 0; t + 8 < position.length; t += 9) {
    const tri = [0, 3, 6].map((o) => at(position[t + o], position[t + o + 1], position[t + o + 2]));
    for (const p of tri) {
      for (let k = 0; k < 3; k++) {
        low[k] = Math.min(low[k], p[k]);
        high[k] = Math.max(high[k], p[k]);
      }
    }
    tris.push(tri);
  }
  // The box round each triangle, so that most of them are passed by without a sum.
  const boxes = tris.map((tri) => [0, 1, 2].flatMap((k) => [Math.min(tri[0][k], tri[1][k], tri[2][k]), Math.max(tri[0][k], tri[1][k], tri[2][k])]));
  return { tris, boxes, low, high };
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const along = (a, b, f) => [a[0] + b[0] * f, a[1] + b[1] * f, a[2] + b[2] * f];

/** Does the line from p to q go through the triangle? */
export function pierces(p, q, [a, b, c]) {
  const d = sub(q, p);
  const e = sub(b, a);
  const f = sub(c, a);
  const h = cross(d, f);
  const det = dot(e, h);
  if (Math.abs(det) < 1e-12) return false;
  const s = sub(p, a);
  const u = dot(s, h) / det;
  if (u < 1e-4 || u > 1 - 1e-4) return false;
  const g = cross(s, e);
  const v = dot(d, g) / det;
  if (v < 1e-4 || u + v > 1 - 1e-4) return false;
  const t = dot(f, g) / det;
  return t > 1e-4 && t < 1 - 1e-4;
}
const boxesApart = (a, b) => a.low.some((v, k) => v > b.high[k] + 1e-6) || b.low.some((w, k) => w > a.high[k] + 1e-6);
/** Do the boxes of two triangles, or of a triangle and a line, meet? */
const meet = (a, b) => a[0] <= b[1] && b[0] <= a[1] && a[2] <= b[3] && b[2] <= a[3] && a[4] <= b[5] && b[4] <= a[5];
const edges = (x, y) => [0, 1, 2].some((i) => pierces(x[i], x[(i + 1) % 3], y));
/** Do two placed shapes go through each other? */
export function through(a, b) {
  if (boxesApart(a, b)) return false;
  return a.tris.some((x, i) => b.tris.some((y, j) => meet(a.boxes[i], b.boxes[j]) && (edges(x, y) || edges(y, x))));
}

/** The square of the distance from a point to a triangle. */
function distance(p, [a, b, c]) {
  const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a);
  const d1 = dot(ab, ap), d2 = dot(ac, ap);
  if (d1 <= 0 && d2 <= 0) return dot(ap, ap);
  const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp);
  if (d3 >= 0 && d4 <= d3) return dot(bp, bp);
  const square = (q) => dot(sub(p, q), sub(p, q));
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return square(along(a, ab, d1 / (d1 - d3)));
  const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp);
  if (d6 >= 0 && d5 <= d6) return dot(cp, cp);
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return square(along(a, ac, d2 / (d2 - d6)));
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return square(along(b, sub(c, b), (d4 - d3) / (d4 - d3 + (d5 - d6))));
  return square(along(along(a, ab, vb / (va + vb + vc)), ac, vc / (va + vb + vc)));
}

/** Does anything of a placed shape come within `r` of the line from p to q? */
export function near([p, q], r, what) {
  const box = [0, 1, 2].flatMap((k) => [Math.min(p[k], q[k]) - r, Math.max(p[k], q[k]) + r]);
  if ([0, 1, 2].some((k) => box[2 * k] > what.high[k] || box[2 * k + 1] < what.low[k])) return false;
  const close = what.tris.filter((_, i) => meet(box, what.boxes[i]));
  if (!close.length) return false;
  const d = sub(q, p);
  const n = Math.max(2, Math.ceil(Math.hypot(...d) / (r * 0.5)));
  for (let i = 0; i <= n; i++) {
    const point = along(p, d, i / n);
    if (close.some((tri) => distance(point, tri) < r * r)) return true;
  }
  return false;
}

/** How near two lines come to each other, sampled. */
export function apart([p, q], [u, v]) {
  let best = Infinity;
  const d = sub(q, p);
  const e = sub(v, u);
  for (let i = 0; i <= 6; i++) {
    for (let j = 0; j <= 6; j++) best = Math.min(best, Math.hypot(...sub(along(p, d, i / 6), along(u, e, j / 6))));
  }
  return best;
}
