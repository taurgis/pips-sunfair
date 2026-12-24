/**
 * @file What the models of the park train are made with: few flat faces that are kept at every size, so that the
 * whole train stays small and no wheel loses a spoke. Corners are [x, height, z].
 */
import * as THREE from 'three';
import { paintFlat } from '../../kit/index.js';
import { faces } from '../rides/carousel-turning.js';

export { faces };

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const middle = (points) => points[0].map((_, k) => points.reduce((sum, p) => sum + p[k], 0) / points.length);

/** Faces that all look away from `from`, whatever order their corners were given in. For what is round or a block. */
export function outward(colour, from, ...polygons) {
  return faces(colour, ...polygons.map((p) => (dot(cross(sub(p[1], p[0]), sub(p[2], p[0])), sub(middle(p), from)) < 0 ? [...p].reverse() : p)));
}

/** A thin sheet: it shows from both sides. */
export const sheet = (colour, ...polygons) => faces(colour, ...polygons, ...polygons.map((p) => [...p].reverse()));

/** A block with its outline [x, z] from `low` to `high`; `open`: without its underside, which nobody sees. */
export function prism(colour, outline, low, high, open = false) {
  const at = (y) => outline.map(([x, z]) => [x, y, z]);
  const [bottom, top] = [at(low), at(high)];
  const sides = outline.map((_, i) => {
    const j = (i + 1) % outline.length;
    return [bottom[i], bottom[j], top[j], top[i]];
  });
  const [cx, cz] = middle(outline);
  return outward(colour, [cx, (low + high) / 2, cz], ...sides, top, ...(open ? [] : [bottom]));
}

/** A box from its middle and its sizes. */
export const block = (colour, [x, y, z], [w, h, d], open = false) =>
  prism(colour, [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]], y - h / 2, y + h / 2, open);

/** A rectangle with its corners cut off: half its width and length, and how much is cut across and along. */
export const cut = (side, half, across, along, z = 0) => [
  [side, z - half + along], [side, z + half - along], [side - across, z + half], [across - side, z + half],
  [-side, z + half - along], [-side, z - half + along], [across - side, z - half], [side - across, z - half],
];

/** Rings of `n` points, one for each [radius, height], about an upright line at (0, z), `long` times as deep. Smooth. */
export function lathe(colour, n, profile, z = 0, long = 1) {
  const points = profile.flatMap(([r, y]) => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [Math.sin(a) * r, y, z + Math.cos(a) * r * long];
  }));
  const index = [];
  for (let k = 0; k < profile.length - 1; k++) {
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [k * n + i, k * n + ((i + 1) % n), (k + 1) * n + ((i + 1) % n), (k + 1) * n + i];
      index.push(a, b, c, a, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return paintFlat(g, colour);
}

/** A tube of `n` sides through the points of a path, with a radius at each. `ends`: which of the two to close. */
export function pipe(colour, path, radii, n, ends = [false, false]) {
  const rings = path.map((p, i) => {
    const t = new THREE.Vector3(...path[Math.min(path.length - 1, i + 1)]).sub(new THREE.Vector3(...path[Math.max(0, i - 1)])).normalize();
    // the path lies in the plane through the middle, so x is always across it
    const u = new THREE.Vector3(1, 0, 0);
    const v = new THREE.Vector3().crossVectors(t, u).normalize();
    const r = Array.isArray(radii) ? radii[i] : radii;
    return Array.from({ length: n }, (_, k) => {
      const a = ((k + 0.5) / n) * Math.PI * 2;
      return [0, 1, 2].map((c) => p[c] + (u.getComponent(c) * Math.cos(a) + v.getComponent(c) * Math.sin(a)) * r);
    });
  });
  const parts = rings.slice(1).map((ring, i) => outward(colour, middle([path[i], path[i + 1]]),
    ...ring.map((_, k) => [rings[i][k], rings[i][(k + 1) % n], ring[(k + 1) % n], ring[k]])));
  if (ends[0]) parts.push(outward(colour, path[1], rings[0]));
  if (ends[1]) parts.push(outward(colour, path[path.length - 2], rings[rings.length - 1]));
  return parts;
}

/** A small solid diamond: eight faces, for a knob or a lamp. */
export const jewel = ([x, y, z], r, colour) => paintFlat(new THREE.OctahedronGeometry(r).translate(x, y, z), colour);

/** A model of the train: all of it is drawn live, and nothing is thinned out. */
export const live = (name, shapes) => ({ name, set: 'train', live: true, outline: false, ride: { keep: 4000 }, frames: {}, shapes });
