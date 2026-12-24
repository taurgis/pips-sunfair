/** @file A bird house on a pole, with a round door and a perch. */
import { INK, both, box, cyl, group, mesh, nub, postPoint, role, rod, topPoint } from '../../kit/index.js';
import { TAU, dot } from '../green/leaf.js';

/** The house looks to the child. */
const house = () =>
  mesh([
    box(0.34, 0.32, 0.3, 0.025, '#e9d3a4', [0, 0.99, 0]),
    ...both((s) => box(0.3, 0.05, 0.4, 0.012, role('roof1'), [0, 0, 0]).rotateZ(-0.72 * s).translate(0.108 * s, 1.21, 0)),
    nub([0, 1.31, 0], [0.04, 0.035, 0.2], role('trim')),
    nub([0, 1.02, 0.152], [0.07, 0.07, 0.015], INK),
    rod([[0, 0.9, 0.14], [0, 0.9, 0.25]], 0.014, '#8a5a34', 4),
  ]);

const make = () =>
  group(
    mesh([
      cyl(0.035, 0.045, 0.84, '#8a5a34', [0, 0.42, 0], 8),
      ...[0, 1, 2, 3, 4, 5].map((i) => dot([Math.sin((i * TAU) / 6) * 0.11, 0.07, Math.cos((i * TAU) / 6) * 0.11], [0.04, 0.09, 0.04], '#5fa84c')),
      ...[0, 2, 4].map((i) => dot([Math.sin((i * TAU) / 6) * 0.13, 0.16, Math.cos((i * TAU) / 6) * 0.13], [0.035, 0.035, 0.035], '#ffffff')),
    ]),
    group(house()).rotateY(TAU / 10),
    postPoint(0, 0.5, 0),
    topPoint(0, 1.36, 0, 0.15),
  );

export default {
  name: 'birdhouse',
  set: 'common',
  frames: { e: make },
};
