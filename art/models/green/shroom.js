/** @file Two toadstools. Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { ball, cyl, mesh, nub } from '../../kit/index.js';

const big = (c, r, colour, extra = {}) => ball(c, r, colour, { seg: [18, 12], ...extra });

const make = () =>
  mesh([
    cyl(0.1, 0.14, 0.4, '#fff3dc', [0, 0.2, 0], 10),
    big([0, 0.45, 0], [0.38, 0.24, 0.38], '#ff6a55'),
    ...[
      [0.15, 0.62, 0.15],
      [-0.18, 0.58, 0.12],
      [0.02, 0.58, 0.32],
      [0.25, 0.5, -0.05],
    ].map((p) => nub(p, [0.06, 0.04, 0.06], '#ffffff')),
    cyl(0.05, 0.07, 0.2, '#fff3dc', [0.36, 0.1, 0.2], 8),
    big([0.36, 0.24, 0.2], [0.17, 0.11, 0.17], '#ffb52e'),
  ]);

export default {
  name: 'shroom',
  set: 'common',
  sketch: true,
  frames: { e: make },
};
