/** @file A string of little flags between two poles. The flags take the park's paint. */
import { cone, group, mesh, nub, postPoint, rim, role, rod } from '../../kit/index.js';

const COLOURS = ['roof1', 'trim', 'car1', 'cloth', 'car2'];
/** The string from pole to pole, sagging in the middle. It runs from the back left to the front right of the tile. */
const hang = (t) => [-0.44 + t * 0.88, 1.06 - Math.sin(t * Math.PI) * 0.17, 0];

const make = () =>
  group(
    mesh([
      ...[0, 1].flatMap((end) => [
        rod([[hang(end)[0], 0, 0], [hang(end)[0], 0.6, 0], [hang(end)[0], 1.1, 0]], 0.026, role('post'), 6),
        nub([hang(end)[0], 1.13, 0], [0.045, 0.045, 0.045], role('trim')),
      ]),
      rod([0, 0.25, 0.5, 0.75, 1].map(hang), 0.01, '#5b7a8c', 14),
      ...Array.from({ length: 5 }, (_, i) => {
        const [x, y] = hang((i + 0.5) / 5);
        return cone(0.095, 0.26, role(COLOURS[i]), [0, 0, 0], 3).rotateY(Math.PI / 6).scale(1, 1, 0.2).rotateX(Math.PI).translate(x, y - 0.135, 0);
      }),
    ]),
    rim([0, 0.25, 0.5, 0.75, 1].map(hang)),
    postPoint(-0.44, 0.6, 0),
    postPoint(0.44, 0.6, 0),
  );

export default {
  name: 'pennants',
  set: 'common',
  frames: { e: make },
};
