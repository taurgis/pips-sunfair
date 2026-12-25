/** @file The body of the giant giraffe with a slide down its neck. From the first pixel park (docs/reference/park/bake/). */
import { INK, at, ball, both, cyl, group, mesh, nub, tube } from '../../kit/index.js';

const B = (c, r, col, x = {}) => ball(c, r, col, { seg: [16, 11], ...x });
const solid = (h) => (t, th, out) => out.set(h);

const eye = (x, y, z, r = 0.05) => both((s) => nub([x * s, y, z], [r, r * 1.2, r * 0.6], INK));

/** A fresh one: its shapes and how it moves. `tick(time, happy, seconds)`. */
export function giraffe() {
  const c = '#ffd27a',
    d = '#c9803f';
  const neck = tube({
    path: [
      [0, 0.95, 0.35],
      [0, 1.6, 0.55],
      [0, 2.35, 0.62],
    ],
    steps: 10,
    ring: 10,
    radius: (t) => 0.22 - t * 0.07,
    color: solid(c),
  });
  const slide = tube({
    path: [
      [0.32, 2.2, 0.62],
      [0.52, 1.7, 0.9],
      [0.8, 0.9, 1.05],
      [1.05, 0.25, 1.2],
    ],
    steps: 14,
    ring: 8,
    radius: () => 0.14,
    color: solid('#5fc4ee'),
  });
  // Its last piece lies on the ground: from a seat on a coaster one sees under it. Only the shape for the ride has it,
  // or every picture of the giant would grow.
  const runOut = mesh([
    tube({
      path: [
        [1.02, 0.33, 1.18],
        [1.12, 0.11, 1.27],
        [1.32, 0.07, 1.39],
      ],
      steps: 6,
      ring: 8,
      radius: () => 0.135,
      color: solid('#5fc4ee'),
    }),
    B([1.32, 0.07, 1.39], [0.14, 0.07, 0.14], '#5fc4ee'),
  ]);
  const body = mesh([
    B([0, 0.95, -0.15], [0.46, 0.42, 0.68], c),
    ...both((s) => both((q) => cyl(0.1, 0.11, 0.75, c, [0.27 * s, 0.37, -0.15 + 0.42 * q], 10))),
    neck,
    slide,
    ...[
      [0.4, 1.05, 0.1],
      [-0.4, 1.0, -0.2],
      [0.38, 0.95, -0.45],
      [-0.36, 1.15, 0.2],
      [0, 1.36, -0.3],
      [0.17, 1.6, 0.62],
      [-0.16, 1.9, 0.68],
      [0, 1.45, 0.72],
    ].map((p) => nub(p, [0.12, 0.12, 0.12], d)),
  ]);
  const head = at(
    mesh([
      B([0, 0, 0.1], [0.24, 0.22, 0.32], c),
      nub([0, -0.05, 0.36], [0.17, 0.13, 0.13], '#ffe9bd'),
      ...eye(0.17, 0.08, 0.25),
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
    under: runOut,
    tick(t, k, dt) {
      head.rotation.y = Math.sin(t * 0.8) * 0.35;
      head.rotation.x = k ? Math.sin(t * 2.2) * 0.06 : 0.3;
      q = (q + dt * 0.4 * k) % 1;
    },
  };
}
