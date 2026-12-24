/** @file A lamp post. From the first pixel park (docs/reference/park/bake/), its glass lower so that it is seen to shine. */
import { cone, glowing, group, lamp, mesh, nub, rod } from '../../kit/index.js';

const make = () =>
  group(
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
      cone(0.13, 0.14, '#fff8ea', [0.18, 1.05, 0.18], 8),
      nub([0.18, 0.93, 0.18], [0.08, 0.09, 0.08], glowing('#ffe08a')),
    ]),
    lamp(0.18, 0.93, 0.18, 1.4),
  );

export default {
  name: 'lamp',
  set: 'common',
  sketch: true,
  frames: { e: make },
};
