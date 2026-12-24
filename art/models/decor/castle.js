/** @file A sand castle. Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { cone, cyl, mesh, nub } from '../../kit/index.js';

const make = () =>
  mesh([
    cyl(0.3, 0.42, 0.34, '#f0cf8a', [0, 0.17, 0], 10),
    cyl(0.17, 0.22, 0.3, '#f7dda0', [0, 0.45, 0], 10),
    cone(0.14, 0.2, '#ff6a55', [0, 0.7, 0], 8),
    nub([0.46, 0.08, 0.2], [0.1, 0.08, 0.1], '#ff9dbb'),
  ]);

export default {
  name: 'castle',
  ride: { keep: 200 },
  set: 'common',
  sketch: true,
  frames: { e: make },
};
