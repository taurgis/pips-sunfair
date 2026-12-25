/**
 * Geometry of `ride-room`: triangles kept by the cells they reach into, and whether one of them comes into a point's
 * reach or into a box. A triangle is nine numbers, x, height, y for each corner.
 */

const CELL = 0.5;
const key = (i, j, k) => ((i + 64) * 512 + (j + 64)) * 512 + (k + 64);
const cellOf = (v) => Math.floor(v / CELL);

/** The box round a triangle: low x, h, y, high x, h, y. */
function bounds(t) {
  const out = [t[0], t[1], t[2], t[0], t[1], t[2]];
  for (let i = 3; i < 9; i++) {
    const k = i % 3;
    if (t[i] < out[k]) out[k] = t[i];
    if (t[i] > out[k + 3]) out[k + 3] = t[i];
  }
  return out;
}

/** Calls `each` with the key of every cell that the box reaches into. */
function cells([x0, h0, y0, x1, h1, y1], each) {
  for (let i = cellOf(x0); i <= cellOf(x1); i++) {
    for (let j = cellOf(h0); j <= cellOf(h1); j++) {
      for (let k = cellOf(y0); k <= cellOf(y1); k++) each(key(i, j, k));
    }
  }
}

/**
 * @param {Set<number>|null} near only triangles that reach into one of these cells are kept
 */
export function createSpace(near = null) {
  const map = new Map();
  return {
    /** @param {number[]} triangle @param {string} name what it is part of */
    add(triangle, name) {
      // A sliver with no width, such as joins two rods in one list, is nothing.
      const [ax, ah, ay, bx, bh, by, cx, ch, cy] = triangle;
      const [ux, uh, uy, vx, vh, vy] = [bx - ax, bh - ah, by - ay, cx - ax, ch - ah, cy - ay];
      if (Math.hypot(uh * vy - uy * vh, uy * vx - ux * vy, ux * vh - uh * vx) < 1e-7) return;
      const box = bounds(triangle);
      const one = { t: triangle, box, name };
      cells(box, (at) => {
        if (near && !near.has(at)) return;
        let list = map.get(at);
        if (!list) map.set(at, (list = []));
        list.push(one);
      });
    },
    /** What reaches into the box: each once. */
    in(box) {
      const found = new Set();
      cells(box, (at) => {
        for (const one of map.get(at) ?? []) {
          const b = one.box;
          if (b[0] <= box[3] && b[3] >= box[0] && b[1] <= box[4] && b[4] >= box[1] && b[2] <= box[5] && b[5] >= box[2]) found.add(one);
        }
      });
      return found;
    },
  };
}

/** The cells within `reach` of the places. @param {number[][]} places */
export function cellsAround(places, reach) {
  const out = new Set();
  for (const [x, h, y] of places) cells([x - reach, h - reach, y - reach, x + reach, h + reach, y + reach], (at) => out.add(at));
  return out;
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** How far the point `p` is from the triangle `t`. */
export function away(p, t) {
  const a = [t[0], t[1], t[2]];
  const ab = sub([t[3], t[4], t[5]], a);
  const ac = sub([t[6], t[7], t[8]], a);
  const ap = sub(p, a);
  const [d1, d2] = [dot(ab, ap), dot(ac, ap)];
  const at = (v, w) => Math.hypot(ap[0] - ab[0] * v - ac[0] * w, ap[1] - ab[1] * v - ac[1] * w, ap[2] - ab[2] * v - ac[2] * w);
  if (d1 <= 0 && d2 <= 0) return at(0, 0);
  const bp = sub(ap, ab);
  const [d3, d4] = [dot(ab, bp), dot(ac, bp)];
  if (d3 >= 0 && d4 <= d3) return at(1, 0);
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return at(d1 / (d1 - d3), 0);
  const cp = sub(ap, ac);
  const [d5, d6] = [dot(ab, cp), dot(ac, cp)];
  if (d6 >= 0 && d5 <= d6) return at(0, 1);
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return at(0, d2 / (d2 - d6));
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 >= d3 && d5 >= d6) {
    const w = (d4 - d3) / (d4 - d3 + (d5 - d6));
    return at(1 - w, w);
  }
  const all = va + vb + vc;
  return all ? at(vb / all, vc / all) : at(0, 0);
}

/**
 * Does the triangle meet the box round 0 with the half sides `half`? The corners are given as the box sees them.
 * By the thirteen axes on which the two could lie apart.
 * @param {number[][]} v three corners @param {number[]} half
 */
export function meets(v, half) {
  for (let k = 0; k < 3; k++) {
    if (Math.min(v[0][k], v[1][k], v[2][k]) > half[k] || Math.max(v[0][k], v[1][k], v[2][k]) < -half[k]) return false;
  }
  const edges = [sub(v[1], v[0]), sub(v[2], v[1]), sub(v[0], v[2])];
  const apart = (axis) => {
    const [a, b, c] = [dot(v[0], axis), dot(v[1], axis), dot(v[2], axis)];
    const reach = half[0] * Math.abs(axis[0]) + half[1] * Math.abs(axis[1]) + half[2] * Math.abs(axis[2]);
    return Math.min(a, b, c) > reach || Math.max(a, b, c) < -reach;
  };
  for (const edge of edges) {
    if (apart([0, -edge[2], edge[1]]) || apart([edge[2], 0, -edge[0]]) || apart([-edge[1], edge[0], 0])) return false;
  }
  return !apart(cross(edges[0], edges[1]));
}
