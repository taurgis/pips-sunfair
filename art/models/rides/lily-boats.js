/**
 * @file The quay of the lily boats, one boat and the foam behind it (docs/rides/lily-boats.md): a water-lily leaf with a bud
 * at the bow that lights up in the evening.
 */
import * as THREE from 'three';
import { both, box, cyl, floor, glowing, group, lamp, mesh, nub, paintFlat, rod, role } from '../../kit/index.js';
import { booth, gate, run } from './form.js';
import { lotOf } from '../../../src/render/rides/form.js';
import { SEATS } from '../../../src/render/rides/lily-boats.js';
import spec from '../../../src/shared/catalog/rides/lily-boats.js';

const N = 28;
/** Half the width of the leaf: room for two side by side (`BESIDE`). */
const WIDE = 0.375;
/* The foam: a short stroke along +z, two rows of which read as the two lines of a wake, and a ring. */
const onWater = (g, colour) => () => group(mesh([paintFlat(g.rotateX(-Math.PI / 2), colour)]));
const foam = (r) => onWater(new THREE.CircleGeometry(1, 6).scale(r * 0.34, r * 1.4, 1), '#f2f8fc');
const ring = (r) => onWater(new THREE.RingGeometry(r - 0.012, r + 0.012, 10), '#c6eefb');

/** The outline of the leaf at share `a` round, 0 at the bow: pointed in front, a small notch behind. */
function leaf(a, grow = 1) {
  const c = Math.cos(a * Math.PI * 2);
  const s = Math.sin(a * Math.PI * 2);
  const long = c > 0 ? 0.57 * c ** 0.9 : -0.55 * (-c) ** 0.55;
  const notch = Math.max(0, 1 - Math.abs(a - 0.5) / 0.05) * 0.06;
  return [Math.sign(s) * Math.abs(s) ** 0.72 * WIDE * grow, (long + notch) * grow];
}
/** A band of the hull between two rings. */
function band(from, y0, to, y1, colour, up = 0) {
  const corners = [];
  const lift = (z) => (z > 0.25 ? (z - 0.25) * up : 0);
  for (let i = 0; i < N; i++) {
    const [a, b, c, d] = [leaf(i / N, from), leaf((i + 1) / N, from), leaf((i + 1) / N, to), leaf(i / N, to)];
    const p = ([x, z], y) => [x, y + lift(z), z];
    corners.push(...p(a, y0), ...p(b, y0), ...p(c, y1), ...p(a, y0), ...p(c, y1), ...p(d, y1));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3));
  g.computeVertexNormals();
  return paintFlat(g, colour);
}
function flat(grow, y, colour) {
  const corners = [];
  for (let i = 0; i < N; i++) {
    const [a, b] = [leaf(i / N, grow), leaf((i + 1) / N, grow)];
    corners.push(0, y, 0, a[0], y, a[1], b[0], y, b[1]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3));
  g.computeVertexNormals();
  return paintFlat(g, colour);
}
/* How far ahead of the middle the bud stands: clear of who sits in front. */
const BUD = 0.51;
const bud = () => [
  rod([[0, 0.2, BUD], [0, 0.32, BUD + 0.04], [0, 0.4, BUD + 0.02]], 0.022, '#5aa646', 8),
  nub([0, 0.45, BUD + 0.02], [0.05, 0.06, 0.05], glowing('#ffe08a')),
  ...[0, 1, 2, 3, 4].map((i) => {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    return nub([Math.sin(a) * 0.058, 0.44, BUD + 0.02 + Math.cos(a) * 0.058], [0.036, 0.085, 0.036], i % 2 ? '#ff8fb5' : '#ffb3cc');
  }),
];
const boat = () => group(
  mesh([
    band(1, 0.13, 0.9, 0, '#4f9a44', 0.15),
    band(1.05, 0.19, 1, 0.13, '#6cc35a', 0.15),
    band(0.975, 0.19, 1.05, 0.19, '#b9ec97', 0.15),
    band(0.945, 0.05, 0.975, 0.19, '#7fcf69', 0.15),
    flat(0.95, 0.05, '#8a6a44'),
    ...both((s) => [0.32, 0.05, -0.22].map((z) => rod([[WIDE * 1.1 * s, 0.17, z], [WIDE * 1.08 * s, 0.1, z - 0.05],
      [WIDE * 0.93 * s, 0.03, z - 0.12]], 0.012, '#b9ec97', 6))),
    // A bench for each row, under where its two sit (render/rides/lily-boats.js), and a low back behind the last.
    ...SEATS.map(([z]) => box(WIDE * 1.56, 0.03, 0.16, 0.012, '#e0a86a', [0, 0.078, z - 0.07])),
    box(WIDE * 1.3, 0.13, 0.03, 0.012, '#c98f5a', [0, 0.14, SEATS[1][0] - 0.23]),
    ...bud(),
  ]),
  lamp(0, 0.45, BUD + 0.02, 0.7),
);

const { left, right, front } = lotOf(spec);
function quay() {
  const planks = 16;
  const wide = (right - left) / planks;
  const boards = Array.from({ length: planks }, (_, i) => box(wide - 0.014, 0.05, 0.83, 0.008, i % 2 ? '#d9a373' : '#e0b183',
    [left + wide * (i + 0.5), 0.075, -0.585]));
  return group(
    floor(mesh([
      ...boards,
      box(right - left, 0.09, 0.05, 0.01, '#8a5a34', [0, 0.045, -0.985]),
      ...[-1.9, -0.95, 0, 0.95, 1.9].map((x) => cyl(0.045, 0.045, 0.3, '#8a5a34', [x, -0.02, -0.98], 8)),
    ])),
    mesh([
      ...[-1.68, 1.66].flatMap((x) => [
        cyl(0.035, 0.04, 0.17, '#8a5a34', [x, 0.17, -0.94], 8), nub([x, 0.27, -0.94], [0.045, 0.03, 0.045], role('trim')),
      ]),
      ...[-1.9].flatMap((x) => [
        cyl(0.022, 0.026, 0.9, role('post'), [x, 0.5, -0.9], 8),
        nub([x, 1.0, -0.9], [0.07, 0.085, 0.07], glowing('#ffe08a')),
        ...[0, 1, 2, 3, 4].map((i) => nub([x + Math.sin(i * 1.257) * 0.06, 0.94, -0.9 + Math.cos(i * 1.257) * 0.06], [0.05, 0.05, 0.05], '#ff9dbb')),
      ]),
    ]),
    lamp(-1.9, 1, -0.9, 1.1),
    run([left + 0.45, front], [right - 0.45, front]),
    gate(lotOf(spec).door, front, 'in'),
    gate(lotOf(spec).exit, front, 'out'),
    booth(spec),
  );
}
export default [
  { name: 'lily-boats', set: 'lily-boats', ride: { big: 2 }, casts: true, frames: { e: quay } },
  { name: 'lily-boat', set: 'lily-boats', ride: { big: 0.9, keep: 150, cap: [700] }, live: true, outline: false, frames: {}, shapes: { e: boat } },
  { name: 'lily-wake', set: 'lily-boats', live: true, outline: false, frames: {}, shapes: { 0: foam(0.062), 1: foam(0.044), r: ring(0.1) } },
];
