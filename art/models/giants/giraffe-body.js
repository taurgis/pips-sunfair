/** @file The body of the giant giraffe with a slide down its neck. From the first pixel park (docs/reference/park/bake/). */
import * as THREE from 'three';
import { INK, at, ball, both, cyl, group, mesh, nub, tube } from '../../kit/index.js';

const B = (c, r, col, x = {}) => ball(c, r, col, { seg: [16, 11], ...x });
const solid = (h) => (t, th, out) => out.set(h);

const eye = (x, y, z, r = 0.05) => both((s) => nub([x * s, y, z], [r, r * 1.2, r * 0.6], INK));

/**
 * A part with its spots lying flat in it: the triangles round each spot take the spot's colour. Seen from a ride, where it
 * is large, a knob that stands out reads as a wedge.
 */
function spotted(part, spots, colour) {
  const g = part.index ? part.toNonIndexed() : part;
  const places = g.attributes.position;
  const colors = g.attributes.color;
  const paint = new THREE.Color(colour);
  const middle = new THREE.Vector3();
  const corner = new THREE.Vector3();
  for (let i = 0; i < places.count; i += 3) {
    middle.set(0, 0, 0);
    for (let k = 0; k < 3; k++) middle.addScaledVector(corner.fromBufferAttribute(places, i + k), 1 / 3);
    if (!spots.some(([x, y, z, r]) => Math.hypot(middle.x - x, middle.y - y, middle.z - z) < r)) continue;
    for (let k = 0; k < 3; k++) colors.setXYZ(i + k, paint.r, paint.g, paint.b);
  }
  return g;
}

/** Where its spots lie on its back and sides, and on its neck: a place and how far round. */
const BODY_SPOTS = [
  [0.44, 1.05, 0.08, 0.15], [-0.45, 1.0, -0.2, 0.15], [0.41, 0.93, -0.47, 0.13], [-0.43, 1.1, 0.14, 0.12], [0, 1.37, -0.3, 0.16],
  [0.32, 1.25, -0.22, 0.11], [-0.33, 1.2, -0.45, 0.13], [0.16, 1.27, -0.6, 0.1],
];
const NECK_SPOTS = [[0.17, 1.6, 0.56, 0.11], [-0.17, 1.9, 0.62, 0.11], [0, 1.45, 0.69, 0.11], [0, 2.1, 0.45, 0.1], [-0.15, 1.3, 0.42, 0.1]];

/**
 * A fresh one: its shapes and how it moves. `tick(time, happy, seconds)`. `forRide`: the shape that is seen from a coaster,
 * with flat spots, a larger eye and a slide that lies on the ground at its end. The pictures of the park stay as they were.
 */
export function giraffe(forRide = false) {
  const c = '#ffd27a',
    d = '#c9803f';
  const neck = tube({
    path: [
      [0, 0.95, 0.35],
      [0, 1.6, 0.55],
      [0, 2.35, 0.62],
    ],
    steps: forRide ? 24 : 10,
    ring: forRide ? 16 : 10,
    radius: (t) => 0.22 - t * 0.07,
    color: solid(c),
  });
  const slide = tube({
    path: [
      [0.32, 2.2, 0.62],
      [0.52, 1.7, 0.9],
      [0.8, 0.9, 1.05],
      [1.05, forRide ? 0.3 : 0.25, 1.2],
      // Its last piece lies on the ground: from a seat on a coaster one sees under it.
      ...(forRide ? [[1.19, 0.11, 1.3], [1.38, 0.08, 1.43]] : []),
    ],
    steps: forRide ? 24 : 14,
    ring: 8,
    radius: () => 0.14,
    color: solid('#5fc4ee'),
  });
  const trunk = B([0, 0.95, -0.15], [0.46, 0.42, 0.68], c, forRide ? { seg: [40, 28] } : {});
  const spots = [
    [0.4, 1.05, 0.1],
    [-0.4, 1.0, -0.2],
    [0.38, 0.95, -0.45],
    [-0.36, 1.15, 0.2],
    [0, 1.36, -0.3],
    [0.17, 1.6, 0.62],
    [-0.16, 1.9, 0.68],
    [0, 1.45, 0.72],
  ];
  const body = mesh([
    forRide ? spotted(trunk, BODY_SPOTS, d) : trunk,
    ...both((s) => both((q) => cyl(0.1, 0.11, 0.75, c, [0.27 * s, 0.37, -0.15 + 0.42 * q], 10))),
    forRide ? spotted(neck, NECK_SPOTS, d) : neck,
    slide,
    ...(forRide ? [] : spots.map((p) => nub(p, [0.12, 0.12, 0.12], d))),
  ]);
  // From far off a dot alone is lost: white round it, on the side of the head.
  const eyes = forRide
    ? [...both((s) => nub([0.18 * s, 0.09, 0.22], [0.05, 0.11, 0.1], '#fff8ea')), ...both((s) => nub([0.232 * s, 0.08, 0.245], [0.04, 0.072, 0.068], INK))]
    : eye(0.17, 0.08, 0.25);
  const head = at(
    mesh([
      B([0, 0, 0.1], [0.24, 0.22, 0.32], c),
      nub([0, -0.05, 0.36], [0.17, 0.13, 0.13], '#ffe9bd'),
      ...eyes,
      ...both((s) => cyl(0.03, 0.03, 0.24, d, [0.09 * s, 0.28, -0.02], 7)),
      ...both((s) => nub([0.09 * s, 0.42, -0.02], [0.05, 0.05, 0.05], d)),
      ...both((s) => nub([0.28 * s, 0.12, -0.04], [0.13, 0.05, 0.07], c)),
    ]),
    0,
    2.45,
    0.62,
  );
  let q = 0;
  return {
    g: group(body, head),
    tick(t, k, dt) {
      head.rotation.y = Math.sin(t * 0.8) * 0.35;
      head.rotation.x = k ? Math.sin(t * 2.2) * 0.06 : 0.3;
      q = (q + dt * 0.4 * k) % 1;
    },
  };
}
