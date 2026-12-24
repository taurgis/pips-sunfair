/** @file A string of coloured bulbs between two dark poles. In the evening they glow. */
import { box, cyl, glowing, group, lamp, mesh, nub, postPoint, rim, rod, topPoint } from '../../kit/index.js';

/** Deep colours: a lamp is lit from above by day, and a pale one would look white. */
const BULBS = ['#ffb02e', '#ff5a4a', '#2f9de0', '#5fb552'];
/** One deep swag, seen crosswise to the flags: from the front left to the back right. */
const hang = (t) => [0, 1.3 - Math.sin(t * Math.PI) * 0.3, 0.43 - t * 0.86];

const make = () =>
  group(
    mesh([
      ...[0, 1].flatMap((t) => [
        cyl(0.05, 0.07, 0.07, '#3f7a5c', [0, 0.035, hang(t)[2]], 8),
        rod([[0, 0, hang(t)[2]], [0, 0.7, hang(t)[2]], [0, 1.34, hang(t)[2]]], 0.022, '#3f7a5c', 6),
        nub([0, 1.36, hang(t)[2]], [0.035, 0.035, 0.035], '#ffd23e'),
      ]),
      rod(Array.from({ length: 9 }, (_, i) => hang(i / 8)), 0.01, '#3b2417', 24),
      ...Array.from({ length: 6 }, (_, i) => {
        const [x, y, z] = hang((i + 0.5) / 6);
        return box(0.12, 0.16, 0.12, 0.059, glowing(BULBS[i % 4]), [x, y - 0.085, z]);
      }),
    ]),
    rim(Array.from({ length: 9 }, (_, i) => hang(i / 8))),
    postPoint(0, 0.7, 0),
    topPoint(0, 1.4, 0, 0.1),
    lamp(0, 1.05, 0.2, 0.9),
    lamp(0, 1.05, -0.2, 0.9),
  );

export default {
  name: 'lights',
  set: 'common',
  frames: { e: make },
};
