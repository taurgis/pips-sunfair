/** @file A cloud over a closed area. Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { ball, mesh } from '../../kit/index.js';

const big = (c, r, colour, extra = {}) => ball(c, r, colour, { seg: [18, 12], ...extra });

const make = () =>
  mesh([
    big([0, 0.6, 0], [1.25, 0.6, 1.0], '#ffffff'),
    big([-0.9, 0.42, 0.4], [0.8, 0.42, 0.7], '#f2f8fc'),
    big([0.95, 0.45, 0.2], [0.85, 0.44, 0.75], '#f2f8fc'),
    big([0.1, 0.4, 0.85], [0.8, 0.4, 0.55], '#ffffff'),
  ]);

export default {
  name: 'cloud',
  ride: { big: 0.5 },
  set: 'common',
  sketch: true,
  frames: { e: make },
};
