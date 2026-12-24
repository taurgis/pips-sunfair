/** @file Four tulips. Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { cyl, mesh, nub } from '../../kit/index.js';

const make = () =>
  mesh(
    [
      [-0.22, '#ff6a55', 0.1],
      [0.1, '#ffd23e', -0.16],
      [0.24, '#ff9dbb', 0.18],
      [-0.05, '#c79bf0', 0.26],
    ].flatMap(([x, c, z]) => [
      cyl(0.02, 0.02, 0.34, '#4d9a3f', [x, 0.17, z], 5),
      nub([x, 0.4, z], [0.075, 0.11, 0.075], c),
      nub([x + 0.05, 0.12, z], [0.08, 0.03, 0.04], '#6cc35a'),
    ]),
  );

export default {
  name: 'tulip',
  set: 'common',
  sketch: true,
  frames: { e: make },
};
