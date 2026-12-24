/** @file A bush with flowers. Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { ball, mesh, nub } from '../../kit/index.js';

const big = (c, r, colour, extra = {}) => ball(c, r, colour, { seg: [18, 12], ...extra });

const make = () =>
  mesh([
    big([0, 0.25, 0], [0.42, 0.32, 0.36], '#6cc35a'),
    big([0.3, 0.2, 0.1], [0.26, 0.22, 0.24], '#7acb66'),
    big([-0.28, 0.18, 0.12], [0.26, 0.2, 0.24], '#5fb552'),
    ...[
      [0.1, 0.5, 0.2],
      [-0.2, 0.4, 0.28],
      [0.35, 0.36, 0.26],
    ].map((p) => nub(p, [0.06, 0.06, 0.06], '#ff9dbb')),
  ]);

export default {
  name: 'bush',
  set: 'common',
  sketch: true,
  frames: { e: make },
};
