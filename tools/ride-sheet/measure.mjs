/**
 * @file Measures a ride on its shapes: how near the surface of one body comes to another. A surface is sampled so
 * finely that two shapes cannot cross between the samples.
 */
import { takeApart } from '../bake/triangles.mjs';

/** Neighbouring samples lie at most this far apart, in tiles. */
export const FINE = 0.02;

/** @returns the surface of an object as points, a flat list of x, height, y */
export function surfaceOf(object) {
  object.updateMatrixWorld(true);
  const { position, flags } = takeApart(object);
  const points = [];
  for (let t = 0; t < flags.length; t++) {
    const [a, b, c] = [0, 3, 6].map((o) => [0, 1, 2].map((k) => position[t * 9 + o + k]));
    const longest = Math.max(...[[a, b], [b, c], [c, a]].map(([p, q]) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])));
    const n = Math.max(1, Math.ceil(longest / FINE));
    for (let i = 0; i <= n; i++) {
      for (let j = 0; j <= n - i; j++) {
        const [u, v] = [i / n, j / n];
        for (let k = 0; k < 3; k++) points.push(a[k] + (b[k] - a[k]) * u + (c[k] - a[k]) * v);
      }
    }
  }
  return points;
}

/** The points in cubes of `size`, so that the near ones are found fast. */
export function cubes(points, size = 0.08) {
  const map = new Map();
  const key = (x, y, z) => ((x + 512) * 1024 + (y + 512)) * 1024 + z + 512;
  for (let i = 0; i < points.length; i += 3) {
    const k = key(Math.floor(points[i] / size), Math.floor(points[i + 1] / size), Math.floor(points[i + 2] / size));
    let cube = map.get(k);
    if (!cube) map.set(k, (cube = []));
    cube.push(i);
  }
  return { points, size, map, key };
}

/** How near any of `points` comes to what is in `near`, up to `most`. */
export function gap(points, near, most = near.size) {
  const { size, map, key } = near;
  let best = most * most;
  for (let i = 0; i < points.length; i += 3) {
    const [x, y, z] = [points[i], points[i + 1], points[i + 2]];
    const [cx, cy, cz] = [Math.floor(x / size), Math.floor(y / size), Math.floor(z / size)];
    for (let u = -1; u <= 1; u++) {
      for (let v = -1; v <= 1; v++) {
        for (let w = -1; w <= 1; w++) {
          for (const j of map.get(key(cx + u, cy + v, cz + w)) ?? []) {
            const d = (near.points[j] - x) ** 2 + (near.points[j + 1] - y) ** 2 + (near.points[j + 2] - z) ** 2;
            if (d < best) best = d;
          }
        }
      }
    }
  }
  return Math.sqrt(best);
}

/** How near the points come to an upright line at (x, y) from height `low` to `high`. */
export function gapToPole(points, x, y, low, high) {
  let best = Infinity;
  for (let i = 0; i < points.length; i += 3) {
    if (points[i + 1] < low || points[i + 1] > high) continue;
    best = Math.min(best, Math.hypot(points[i] - x, points[i + 2] - y));
  }
  return best;
}

/** How deep the points go into an ellipsoid, 0 if they stay outside: the share of its radius. */
export function into(points, centre, radii) {
  let deep = 0;
  for (let i = 0; i < points.length; i += 3) {
    const d = Math.hypot(...[0, 1, 2].map((k) => (points[i + k] - centre[k]) / radii[k]));
    deep = Math.max(deep, 1 - d);
  }
  return deep;
}
