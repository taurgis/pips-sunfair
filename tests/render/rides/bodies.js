/** For tests of rides: the real outlines of the sitting visitors, and how deep one body is in another. */
import { group } from '../../../art/kit/index.js';
import { takeApart } from '../../../tools/bake/triangles.mjs';
import { ANIMALS } from '../../../src/shared/animals.js';

const models = Object.fromEntries(await Promise.all(
  ANIMALS.map(async (name) => [name, (await import(`../../../art/models/animals/${name}.js`)).default]),
));
const made = new Map();

/** The triangles of a visitor as it sits at [x, y, height, turn], nine numbers each: x, height, y. */
export function sitting(animal, hat, [x, y, height, turn, , pitch = 0]) {
  const key = `${animal}${hat}`;
  if (!made.has(key)) {
    const model = models[animal];
    made.set(key, takeApart(group((model.shapes?.[`${hat}.sit`] ?? model.frames[`${hat}.sit0`])())).position);
  }
  const body = made.get(key);
  const cos = Math.cos(turn * 2 * Math.PI);
  const sin = Math.sin(turn * 2 * Math.PI);
  const out = new Float64Array(body.length);
  /* pitch first, about the seat: the nose goes down */
  const down = Math.cos(pitch * 2 * Math.PI);
  const over = Math.sin(pitch * 2 * Math.PI);
  for (let i = 0; i < body.length; i += 3) {
    const up = body[i + 1] * down - body[i + 2] * over;
    const ahead = body[i + 2] * down + body[i + 1] * over;
    out[i] = body[i] * cos + ahead * sin + x;
    out[i + 1] = up + height;
    out[i + 2] = -body[i] * sin + ahead * cos + y;
  }
  return out;
}

/** How often the closed surfaces of `t` go round the point p: 0 outside, 1 or more inside. */
function winding(t, p) {
  let sum = 0;
  for (let i = 0; i < t.length; i += 9) {
    const ax = t[i] - p[0], ay = t[i + 1] - p[1], az = t[i + 2] - p[2];
    const bx = t[i + 3] - p[0], by = t[i + 4] - p[1], bz = t[i + 5] - p[2];
    const cx = t[i + 6] - p[0], cy = t[i + 7] - p[1], cz = t[i + 8] - p[2];
    const la = Math.hypot(ax, ay, az), lb = Math.hypot(bx, by, bz), lc = Math.hypot(cx, cy, cz);
    const det = ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx);
    const den = la * lb * lc + (ax * bx + ay * by + az * bz) * lc + (bx * cx + by * cy + bz * cz) * la + (cx * ax + cy * ay + cz * az) * lb;
    sum += Math.atan2(det, den);
  }
  return sum / (2 * Math.PI);
}

const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

function toEdge(p, a, b) {
  const ab = minus(b, a);
  const s = Math.max(0, Math.min(1, dot(minus(p, a), ab) / (dot(ab, ab) || 1)));
  return Math.hypot(...minus(p, [a[0] + s * ab[0], a[1] + s * ab[1], a[2] + s * ab[2]]));
}

/** How far p is from the nearest triangle of `t`. */
function toSurface(t, p) {
  let best = Infinity;
  for (let i = 0; i < t.length; i += 9) {
    const [a, b, c] = [0, 3, 6].map((k) => [t[i + k], t[i + k + 1], t[i + k + 2]]);
    const n = cross(minus(b, a), minus(c, a));
    const length = Math.hypot(...n) || 1;
    const d = dot(minus(p, a), n) / length;
    const q = [p[0] - (d * n[0]) / length, p[1] - (d * n[1]) / length, p[2] - (d * n[2]) / length];
    const over = [[a, b], [b, c], [c, a]].every(([from, to]) => dot(cross(minus(to, from), minus(q, from)), n) >= 0);
    best = Math.min(best, over ? Math.abs(d) : Math.min(toEdge(p, a, b), toEdge(p, b, c), toEdge(p, c, a)));
  }
  return best;
}

/** The deepest that a corner of `a` lies inside `b`, in tiles. */
export function depthInside(a, b) {
  const low = [Infinity, Infinity, Infinity];
  const high = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < b.length; i++) {
    low[i % 3] = Math.min(low[i % 3], b[i]);
    high[i % 3] = Math.max(high[i % 3], b[i]);
  }
  let worst = 0;
  const seen = new Set();
  for (let i = 0; i < a.length; i += 3) {
    const p = [a[i], a[i + 1], a[i + 2]];
    if (p.some((v, k) => v < low[k] || v > high[k])) continue;
    const key = p.map((v) => Math.round(v * 200)).join();
    if (seen.has(key)) continue;
    seen.add(key);
    if (winding(b, p) > 0.5) worst = Math.max(worst, toSurface(b, p));
  }
  return worst;
}
