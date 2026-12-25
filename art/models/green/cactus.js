/** @file A cactus of the first pixel park (docs/reference/park/bake/), on a patch of sand. */
import { cyl, mesh, nub, rod } from '../../kit/index.js';
import { dot } from './leaf.js';
import { SAND, patch } from './parts.js';

const make = () =>
  mesh([
    ...patch(0.36, SAND),
    dot([0.24, 0.035, 0.14], [0.05, 0.035, 0.045], '#c9a06a'),
    dot([-0.17, 0.03, 0.22], [0.035, 0.028, 0.035], '#c9a06a'),
    cyl(0.17, 0.19, 1.1, '#5fa84c', [0, 0.55, 0], 12),
    nub([0, 1.1, 0], [0.17, 0.17, 0.17], '#5fa84c'),
    rod(
      [
        [0.12, 0.55, 0],
        [0.42, 0.55, 0],
        [0.44, 0.95, 0],
      ],
      0.09,
      '#6cc35a',
      8,
    ),
    rod(
      [
        [-0.12, 0.4, 0],
        [-0.38, 0.42, 0],
        [-0.4, 0.72, 0],
      ],
      0.08,
      '#6cc35a',
      8,
    ),
    nub([0, 1.3, 0], [0.1, 0.08, 0.1], '#ff8fae'),
  ]);

export default {
  name: 'cactus',
  set: 'common',
  sketch: true,
  frames: { e: make },
};
