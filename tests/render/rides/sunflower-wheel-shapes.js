/**
 * @file Do two shapes cut each other? The real triangles of the models, taken apart as the bake takes them, and a
 * test of every edge of the one against the faces of the other. For the sunflower wheel's test beside this file.
 */
import { loadModels } from '../../../tools/bake/models.mjs';
import { takeApart } from '../../../tools/bake/triangles.mjs';

export const models = await loadModels();

/** The triangles of a frame, or of a shape of a part that is drawn live, moved: a list of nine numbers each, x, height, y. */
export function triangles(model, frame, at = [0, 0, 0], skip = () => false) {
  const { live, shapes, frames } = models.get(model);
  const mesh = takeApart((live ? shapes : frames)[frame]());
  const list = [];
  for (let t = 0; t < mesh.flags.length; t++) {
    const tri = Array.from({ length: 9 }, (_, i) => mesh.position[t * 9 + i] + at[i % 3]);
    if (!skip(tri, mesh.flags[t])) list.push(tri);
  }
  return list;
}

export const moved = (list, at) => list.map((t) => t.map((v, i) => v + at[i % 3]));
/** Turned by `angle` (radians) in the plane of x and the height, counterclockwise as seen from the front, round [0, 0]. */
export const rolled = (list, angle) => {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  return list.map((t) => t.map((v, i) => (i % 3 === 0 ? v * c - t[i + 1] * s : i % 3 === 1 ? t[i - 1] * s + v * c : v)));
};

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const corners = (t) => [t.slice(0, 3), t.slice(3, 6), t.slice(6, 9)];

/** Does the line from p to q go through the triangle [a, b, c]? Touching is not going through. */
function pierces(p, q, [a, b, c]) {
  const dir = sub(q, p);
  const e1 = sub(b, a);
  const e2 = sub(c, a);
  const h = cross(dir, e2);
  const det = dot(e1, h);
  if (Math.abs(det) < 1e-12) return false;
  const s = sub(p, a);
  const u = dot(s, h) / det;
  if (u < 1e-6 || u > 1 - 1e-6) return false;
  const sxe = cross(s, e1);
  const v = dot(dir, sxe) / det;
  if (v < 1e-6 || u + v > 1 - 1e-6) return false;
  const along = dot(e2, sxe) / det;
  return along > 1e-6 && along < 1 - 1e-6;
}

const CELL = 0.12;
const boxOf = (t) => [0, 1, 2].map((k) => [Math.min(t[k], t[k + 3], t[k + 6]), Math.max(t[k], t[k + 3], t[k + 6])]);
const keysOf = (box, fn) => {
  const [a, b, c] = box.map(([lo, hi]) => [Math.floor(lo / CELL), Math.floor(hi / CELL)]);
  for (let x = a[0]; x <= a[1]; x++) for (let y = b[0]; y <= b[1]; y++) for (let z = c[0]; z <= c[1]; z++) fn(`${x},${y},${z}`);
};

/** What is to be hit, sorted into cubes so that only what lies close is looked at. */
export function solid(list) {
  const cubes = new Map();
  list.forEach((t) => {
    const item = { t, box: boxOf(t) };
    keysOf(item.box, (key) => (cubes.get(key) ?? cubes.set(key, []).get(key)).push(item));
  });
  return cubes;
}

/** A pair of triangles that cut each other, as their middles, or null. */
export function cut(list, against) {
  for (const t of list) {
    const box = boxOf(t);
    const near = new Set();
    keysOf(box, (key) => against.get(key)?.forEach((item) => near.add(item)));
    for (const { t: other, box: b } of near) {
      if (box.some(([lo, hi], k) => hi < b[k][0] || lo > b[k][1])) continue;
      const [p, q] = [corners(t), corners(other)];
      const through = (a, on) => [0, 1, 2].some((i) => pierces(a[i], a[(i + 1) % 3], on));
      if (through(p, q) || through(q, p)) {
        const middle = (c) => [0, 1, 2].map((k) => Math.round(((c[0][k] + c[1][k] + c[2][k]) / 3) * 100) / 100);
        return { mine: middle(p), theirs: middle(q) };
      }
    }
  }
  return null;
}
