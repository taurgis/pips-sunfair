/**
 * @file What stands beside the rails of the park train. Live: `train-post` of a barrier with its lamp (`on`, `off`),
 * `train-arm`, the striped arm over one, two or three tiles of a crossing (`1` to `3`), and `train-puff`, a cloud of
 * steam in three sizes. Still: `train-stop`, the sign with the kettle (`e`) and a lamp of a platform (`lamp`).
 */
import { cyl, footPoint, glowing, group, lamp, mesh, nub, paintFlat, postPoint, role, topPoint } from '../../kit/index.js';
import * as THREE from 'three';
import { block, faces, jewel, live } from './form.js';

const NAVY = '#33558f';
const WOOD = '#9a6238';
const RED = role('roof1');
const CREAM = '#fff8ea';

/** The post of a barrier. The arm turns about a point 0.42 above the ground. */
const post = (colour) => () => group(mesh([
  block(NAVY, [0, 0.24, 0], [0.07, 0.48, 0.07], true),
  jewel([0, 0.54, 0], 0.065, colour),
]));

/** An arm along +z from its pivot, striped in red and white, as long as half a crossing of `tiles` tiles. */
const arm = (tiles) => () => {
  const long = tiles / 2 + 0.06;
  const n = Math.max(3, Math.round(long * 5));
  return group(mesh(Array.from({ length: n }, (_, i) =>
    block(i % 2 ? CREAM : RED, [0, 0, (long * (i + 0.5)) / n], [0.045, 0.07, long / n], true))));
};

/** A cloud of steam: round enough at the size of play, in a few triangles. */
const puff = (r) => () => group(mesh([jewel([0, 0, 0], r, '#ffffff')]));

/** A round sign on two posts that shows a red kettle on a white field. It looks at whoever looks at the park. */
const sign = () => {
  const turn = Math.PI / 4;
  const [ux, uz] = [Math.cos(turn), -Math.sin(turn)];
  const [nx, nz] = [Math.sin(turn), Math.cos(turn)];
  const at = (across, up, out) => [ux * across + nx * out, up, uz * across + nz * out];
  const round = (colour, r, y, out) => faces(colour, Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2;
    return at(Math.cos(a) * r, y + Math.sin(a) * r, out);
  }));
  const shape = (colour, points, out = 0.036) => faces(colour, points.map(([a, y]) => at(a, y, out)));
  return group(
    mesh([
      cyl(0.022, 0.026, 1.05, WOOD, [ux * 0.001, 0.525, uz * 0.001], 8),
      round(NAVY, 0.25, 1.2, 0.02),
      round(CREAM, 0.2, 1.2, 0.028),
      // the kettle of the sign: its belly, the lid, the spout and the bow
      shape(RED, [[-0.09, 1.09], [0.08, 1.09], [0.12, 1.16], [0.07, 1.23], [-0.08, 1.23], [-0.12, 1.16]]),
      shape(RED, [[0.09, 1.13], [0.17, 1.22], [0.15, 1.25], [0.07, 1.19]], 0.034),
      shape(RED, [[-0.035, 1.23], [0.035, 1.23], [0.02, 1.27], [-0.02, 1.27]]),
      shape(NAVY, [[-0.11, 1.19], [-0.09, 1.31], [-0.07, 1.31], [-0.085, 1.19]], 0.038),
      shape(NAVY, [[-0.09, 1.31], [0.07, 1.31], [0.07, 1.33], [-0.09, 1.33]], 0.038),
      shape(NAVY, [[0.07, 1.31], [0.09, 1.31], [0.095, 1.22], [0.075, 1.22]], 0.038),
    ]),
    topPoint(0, 1.47, 0, 0.3),
    postPoint(0, 0.7, 0.03),
    footPoint(0, 0),
  );
};

const stopLamp = () => group(
  mesh([
    paintFlat(new THREE.CylinderGeometry(0.024, 0.03, 0.82, 8).translate(0, 0.41, 0), NAVY),
    nub([0, 0.88, 0], [0.075, 0.085, 0.075], glowing('#ffd552')),
    nub([0, 0.975, 0], [0.05, 0.026, 0.05], NAVY),
  ]),
  lamp(0, 0.88, 0, 1.2),
  footPoint(0, 0),
);

export default [
  live('train-post', { on: post(glowing('#ff5a45')), off: post('#8c3f3a') }),
  live('train-arm', { 1: arm(1), 2: arm(2), 3: arm(3) }),
  live('train-puff', { 0: puff(0.085), 1: puff(0.13), 2: puff(0.175) }),
  { name: 'train-stop', set: 'train', turned: ['lamp'], frames: { e: sign, lamp: stopLamp } },
];
