/**
 * @file A lamp post: a foot, a slender post, an arm that curls over, and from its end a shade that hangs with the bulb
 * showing under it (docs/rides/stalls.md).
 */
import { cone, cyl, donut, footPoint, glowing, group, lamp, mesh, nub, postPoint, rod, role, topPoint } from '../../kit/index.js';

const POST = '#3f7a5c';

const make = () =>
  group(
    mesh([
      cyl(0.07, 0.1, 0.07, POST, [0, 0.035, 0], 14),
      cyl(0.04, 0.052, 0.12, POST, [0, 0.13, 0], 12),
      cyl(0.022, 0.03, 0.96, POST, [0, 0.66, 0], 10),
      nub([0, 1.15, 0], [0.034, 0.034, 0.034], role('trim')),
      // the arm curls up and over, towards the front and the right so that both sides of it are seen
      rod([[0, 1.08, 0], [0.03, 1.22, -0.03], [0.14, 1.27, -0.1], [0.22, 1.2, -0.15], [0.23, 1.12, -0.16]], 0.017, POST, 14),
      donut(0.045, 0.01, POST, [0.075, 1.14, -0.05], [0, 0.55, 0], Math.PI * 2, 16),
      // the shade hangs from the arm, and the bulb shows under it
      cyl(0.012, 0.012, 0.06, POST, [0.23, 1.09, -0.16], 6),
      cone(0.105, 0.1, role('roof1'), [0.23, 1.03, -0.16], 16),
      donut(0.098, 0.012, role('trim'), [0.23, 0.98, -0.16], [Math.PI / 2, 0, 0], Math.PI * 2, 20),
      nub([0.23, 0.92, -0.16], [0.064, 0.078, 0.064], glowing('#ffe08a')),
    ]),
    lamp(0.23, 0.92, -0.16, 1.4),
    postPoint(0, 0.7, 0.03),
    topPoint(0, 1.29, -0.02, 0.08),
    footPoint(0, 0),
  );

export default {
  name: 'lamp',
  set: 'common',
  frames: { e: make },
};
