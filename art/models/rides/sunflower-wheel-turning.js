/**
 * @file What turns round the axle of the sunflower wheel: the spokes with their hubs, and the sunflower on the back
 * ring. Both are drawn live from their shapes, turned in the plane of the wheel. Their own point is the middle of
 * the axle. The rings stand still: they look the same however far the wheel has turned.
 */
import * as THREE from 'three';
import { glowing, mesh, role } from '../../kit/index.js';
import { paintFlat } from '../../kit/colour.js';
import { R, RING } from '../../../src/render/rides/sunflower-wheel.js';

const TAU = Math.PI * 2;
const HUB = 0.17;

/** A bar from `inner` out to the ring, at the angle `a` (radians, 0 down) on the ring at depth `z`: three sides, no ends. */
function spoke(a, z, inner) {
  const length = R - 0.04 - inner;
  const g = new THREE.CylinderGeometry(0.032, 0.032, length, 3, 1, true);
  g.translate(0, -(inner + length / 2), 0).rotateZ(-a);
  return paintFlat(g.translate(0, 0, z), role('leaf'));
}

/** A round slab on the axle. */
const hub = (z, r, colour) => paintFlat(new THREE.CylinderGeometry(r, r, 0.06, 8).rotateX(Math.PI / 2).translate(0, 0, z), colour);

/** Six to each ring. Behind, they start where the petals end, so that the flower stays whole. */
function spokes() {
  const list = [];
  for (const [z, inner] of [[RING, HUB], [-RING, 1.2]]) {
    for (let i = 0; i < 6; i++) list.push(spoke((i / 6) * TAU, z, inner));
  }
  list.push(hub(RING, HUB + 0.02, role('trim', 'dark')), hub(-RING, HUB, role('trim', 'dark')));
  return mesh(list);
}

/**
 * A flat piece that looks to the front, as the flower is only seen from there: `corners` [across, out] from a point
 * `radius` out from the middle at angle `a` (radians, 0 down), at depth `z`.
 */
function leaf(a, radius, corners, z, colour) {
  const [ux, uy] = [-Math.sin(a), -Math.cos(a)];
  const points = corners.map(([across, out]) => [ux * (radius + out) - uy * across, uy * (radius + out) + ux * across, z]);
  const list = points.slice(2).flatMap((c, i) => [points[0], c, points[i + 1]].flat());
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(list, 3));
  geometry.computeVertexNormals();
  return paintFlat(geometry, colour);
}

const PETAL = [[0, -0.42], [0.15, -0.18], [0.14, 0.2], [0, 0.42], [-0.14, 0.2], [-0.15, -0.18]];
const spot = (r) => [[0, -r], [r, 0], [0, r], [-r, 0]];
const circle = (r, n) => Array.from({ length: n }, (_, i) => [Math.sin((i / n) * TAU) * r, -Math.cos((i / n) * TAU) * r]);

/** The sunflower, 2.6 tiles across, flat on the back ring and behind it. */
function flower() {
  const z = -(RING + 0.06);
  const list = [];
  for (let i = 0; i < 16; i++) {
    const petal = i % 2 ? '#ffb52e' : role('trim');
    list.push(leaf((i / 16) * TAU, 0.9, PETAL, z + 0.01 - (i % 2) * 0.012, petal));
  }
  list.push(leaf(0, 0, circle(0.55, 10), z + 0.025, '#8a5a34'), leaf(0, 0, circle(0.4, 8), z + 0.04, '#724f41'));
  // Seeds in two rings, and small lamps on the petals.
  for (const [count, radius] of [[7, 0.29], [4, 0.14]]) {
    for (let i = 0; i < count; i++) list.push(leaf((i / count) * TAU, radius, spot(0.05), z + 0.055, '#a8744d'));
  }
  for (let i = 0; i < 16; i++) list.push(leaf((i / 16) * TAU, 1.18, spot(0.06), z + 0.035, glowing('#ffe9b8')));
  return mesh(list);
}

export default [['sunflower-wheel-spokes', spokes], ['sunflower-wheel-flower', flower]].map(([name, make]) => ({
  name,
  set: 'garden',
  live: true,
  outline: false,
  ride: { keep: 1000 },
  frames: {},
  shapes: { e: make },
}));
