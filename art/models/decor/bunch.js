/** @file A bunch of balloons on strings, tied to a weight. They take the park's paint. */
import { box, cone, cyl, footPoint, group, mesh, nub, role, rod, topPoint } from '../../kit/index.js';

/** [x, height, z, role] of each balloon; they do not touch. */
const BALLOONS = [
  [0.0, 1.5, -0.04, 'roof1'],
  [-0.19, 1.24, 0.06, 'car1'],
  [0.21, 1.22, -0.02, 'trim'],
  [0.05, 1.04, 0.19, 'cloth'],
  [-0.05, 1.21, -0.21, 'car2'],
];

function balloon([x, y, z, name]) {
  return [
    nub([x, y, z], [0.14, 0.17, 0.14], role(name)),
    cone(0.035, 0.045, role(name, 'dark'), [x, y - 0.18, z], 6),
    nub([x + 0.02, y + 0.07, z + 0.11], [0.032, 0.045, 0.02], '#ffffff'),
    rod([[0, 0.14, 0], [x * 0.35, y * 0.55, z * 0.35], [x, y - 0.18, z]], 0.007, '#5b7a8c', 6),
  ];
}

const make = () =>
  group(
    mesh([
      cyl(0.09, 0.12, 0.11, role('post', 'dark'), [0, 0.055, 0], 8),
      box(0.07, 0.07, 0.07, 0.02, role('trim'), [0, 0.13, 0]),
      ...BALLOONS.flatMap(balloon),
    ]),
    topPoint(0, 1.68, -0.04, 0.2),
    footPoint(0, 0),
  );

export default {
  name: 'bunch',
  set: 'common',
  frames: { e: make },
};
