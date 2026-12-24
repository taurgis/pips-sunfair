/** @file A wooden signpost with three boards that point three ways, each with a shape and no writing. */
import { both, box, cone, cyl, footPoint, group, mesh, nub, postPoint, rod, topPoint } from '../../kit/index.js';

const TAU = Math.PI * 2;

const heart = () => [
  ...both((s) => nub([0.028 * s, 0.017, 0], [0.034, 0.034, 0.012], '#ff5a4a')),
  cone(0.058, 0.07, '#ff5a4a', [0, 0, 0], 4).rotateY(TAU / 8).scale(1, 1, 0.3).rotateX(Math.PI).translate(0, -0.02, 0),
];
const star = () => [
  ...[0, 1, 2, 3, 4].map((i) => cone(0.028, 0.07, '#ffd23e', [0, 0.042, 0], 4).scale(1, 1, 0.3).rotateZ((i * TAU) / 5)),
  nub([0, 0, 0], [0.033, 0.033, 0.012], '#ffd23e'),
];
const ring = () => [nub([0, 0, 0], [0.052, 0.052, 0.012], '#2f7de0'), nub([0, 0, 0.008], [0.022, 0.022, 0.012], '#ffffff')];

/** A board with a point, at one height, turned so that its face is seen. */
function board(y, turn, way, sign) {
  const tip = cone(0.098, 0.12, '#e9d3a4', [0, 0, 0], 4).rotateY(TAU / 8).scale(1, 1, 0.3).rotateZ((-way * TAU) / 4);
  const parts = group(
    mesh([box(0.36, 0.14, 0.045, 0.012, '#e9d3a4', [way * 0.13, 0, 0]), tip.translate(way * 0.36, 0, 0)]),
    group(mesh(sign().map((g) => g.translate(way * 0.14, 0, 0.032)))),
  );
  parts.position.set(0, y, 0.035);
  return group(parts).rotateY(turn);
}

const make = () =>
  group(
    mesh([
      cyl(0.04, 0.055, 1.12, '#8a5a34', [0, 0.56, 0], 8),
      nub([0, 1.14, 0], [0.06, 0.05, 0.06], '#94643f'),
      rod([[0, 0.02, 0], [0.1, 0.01, 0.1]], 0.03, '#8a5a34', 3),
    ]),
    board(1.0, 0.5, 1, heart),
    board(0.82, 0.9, -1, star),
    board(0.64, 0.35, 1, ring),
    postPoint(0, 0.4, 0),
    topPoint(0, 1.2, 0, 0.1),
    footPoint(0, 0),
  );

export default {
  name: 'signpost',
  set: 'common',
  frames: { e: make },
};
