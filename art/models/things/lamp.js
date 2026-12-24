/** @file A lamp post. Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { cone, mesh, nub, rod } from '../../kit/index.js';

const make = () =>
  mesh([
    rod(
      [
        [0, 0, 0],
        [0, 0.8, 0],
        [0.05, 1.12, 0.05],
        [0.18, 1.12, 0.18],
      ],
      0.03,
      '#3f7a5c',
      10,
    ),
    cone(0.13, 0.18, '#fff8ea', [0.18, 1.02, 0.18], 8),
    nub([0.18, 0.93, 0.18], [0.06, 0.05, 0.06], '#ffe08a'),
  ]);

export default {
  name: 'lamp',
  set: 'common',
  sketch: true,
  frames: { e: make },
};
