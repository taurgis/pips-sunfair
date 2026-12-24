/** @file The very old tree, a wonder of the island. Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { ball, group, mesh, nub, rod } from '../../kit/index.js';

const big = (c, r, colour, extra = {}) => ball(c, r, colour, { seg: [18, 12], ...extra });

function make() {
  const thing = mesh([
    rod(
      [
        [0, 0, 0],
        [0.05, 1.4, 0],
        [0, 2.6, 0],
      ],
      0.62,
      '#a8744d',
      12,
    ),
    ...[0, 1, 2, 3, 4].map((i) =>
      rod(
        [
          [0, 0.35, 0],
          [Math.sin(i * 1.256) * 0.8, 0.12, Math.cos(i * 1.256) * 0.8],
          [Math.sin(i * 1.256) * 1.25, 0.02, Math.cos(i * 1.256) * 1.25],
        ],
        0.18,
        '#94643f',
        8,
      ),
    ),
    big([0, 0.62, 0.6], [0.26, 0.42, 0.1], '#5b3a22'),
    ...[
      [0, 3.5, 0, 1.7, 1.1],
      [-1.2, 3.0, 0.5, 1.0, 0.75],
      [1.25, 3.05, 0.4, 1.05, 0.75],
      [0.1, 2.85, 1.15, 1.0, 0.65],
      [0, 4.3, 0, 1.0, 0.65],
    ].map(([x, y, z, r, q], i) => big([x, y, z], [r, q, r * 0.9], ['#4d9a4a', '#5fb552', '#5fb552', '#6cc35a', '#6cc35a'][i])),
    ...Array.from({ length: 12 }, (_, i) =>
      nub([Math.sin(i * 2.4) * 1.5, 2.6 + (i % 4) * 0.4, Math.abs(Math.cos(i * 2.4)) * 1.3 + 0.3], [0.09, 0.09, 0.09], '#ffd23e'),
    ),
  ]);
  thing.scale.setScalar(1.45);
  return group(thing);
}

export default {
  name: 'bigtree',
  ride: { big: 6, keep: 900 },
  set: 'common',
  sketch: true,
  casts: true,
  frames: { e: make },
};
