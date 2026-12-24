/** @file A tree in blossom. Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { ball, cyl, mesh } from '../../kit/index.js';

const big = (c, r, colour, extra = {}) => ball(c, r, colour, { seg: [18, 12], ...extra });

const make = () =>
  mesh([
    cyl(0.08, 0.13, 0.9, '#8a5a34', [0, 0.45, 0], 8),
    big([0, 1.35, 0], [0.72, 0.52, 0.66], '#ff9dbb'),
    big([-0.38, 1.15, 0.25], [0.4, 0.32, 0.36], '#ffb9cb'),
    big([0.4, 1.2, 0.2], [0.38, 0.3, 0.34], '#ff8fae'),
  ]);

export default {
  name: 'pink',
  set: 'common',
  sketch: true,
  casts: true,
  frames: { e: make },
};
