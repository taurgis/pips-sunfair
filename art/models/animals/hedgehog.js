/**
 * @file The hedgehog, upright: a soft brown dome of spines with a few blunt points over back and head, a cream face with
 * a pointed snout and a round black nose, small round ears, a cream belly and short legs. The spines are one shape and
 * a handful of points, so that nothing turns into noise in the pixels.
 */
import { INK, ball, both, donut, mesh, rod, role, tube } from '../../kit/index.js';
import { visitor } from './visitor.js';
import { trundle } from './gaits.js';

const SPINE = '#8f5a34';
const TIPS = '#6f4122';
const CREAM = '#ffe6c4';
/** Arms, feet and ears: a clear step between the belly and the spines. */
const LIMB = '#e6a17c';

/** One blunt point of the coat, from inside the dome outwards. */
const spike = (from, to, thick = 0.036) => tube({
  path: [from, to], steps: 3, ring: 8, radius: (t) => thick * (1 - 0.8 * t), color: (t, th, out) => out.set(t < 0.45 ? SPINE : TIPS),
});
const strap = (path) => rod(path, 0.017, role('car2', 'dark'), 10);

export const hedgehog = {
  name: 'hedgehog',
  top: 0.238,
  calm: 0.35,
  hip: { x: 0.064, y: 0.105, z: -0.006 },
  leg: { upper: 0.074, lower: 0.078, bend: 1, sole: 0.024, thick: 0.031, colour: LIMB },
  neck: [0, 0.15, 0.012],
  shoulder: [0.1, 0.128, 0.022],
  face: { c: [0, 0.088, 0.014], r: [0.118, 0.106, 0.11], y: 0.108, apart: 38, cheek: '#ff9dbb', round: 30, low: 0.004, sides: 8 },

  walk: (phase) => trundle(hedgehog, phase),
  // where the paws go to eat and to the belly: [to the side, height, ahead]
  mouth: [0.03, 0.29, 0.2],
  belly: [0.046, 0.18, 0.145],
  // where the paws are with both arms up in a seat
  raised: { aside: 0.15, up: 0.37, ahead: 0.12 },
  // how high the arms are thrown in the two pictures of a cheer, and in which of them it hops
  cheer: [1.9, 2.25],
  cheerHop: 1,
  seated: { hip: 0.03, ankle: [0.074, 0.045, 0.1] },
  astride: { hip: 0, spread: 0.04, lean: 0, ankle: [0.147, -0.128, 0.028], knee: [1, 0.3, 0.6] },
  reach: { upper: 0.13, lower: 0.13, thick: 0.027, paw: 0.032, colour: LIMB },

  torso: () => [
    ball([0, 0.078, -0.022], [0.132, 0.12, 0.112], SPINE),
    ball([0, 0.064, 0.036], [0.098, 0.096, 0.086], CREAM),
    // the points of the back, round its rim and down the middle
    ...both((s) => [
      spike([0.09 * s, 0.13, -0.06], [0.142 * s, 0.168, -0.09]),
      spike([0.096 * s, 0.072, -0.07], [0.143 * s, 0.078, -0.104]),
    ]),
    spike([0, 0.11, -0.09], [0, 0.136, -0.175]),
    spike([0, 0.04, -0.09], [0, 0.034, -0.168]),
  ],
  head: () => [
    ball([0, 0.088, 0.014], [0.118, 0.106, 0.11], CREAM),
    ball([0, 0.062, 0.102], [0.056, 0.046, 0.066], CREAM),
    ball([0, 0.07, 0.162], [0.028, 0.027, 0.024], INK),
    // the hood of spines, behind the face and low over the brow
    ball([0, 0.114, -0.034], [0.14, 0.126, 0.11], SPINE),
    ball([0, 0.176, 0.028], [0.092, 0.046, 0.078], SPINE),
    spike([0, 0.19, 0.0], [0, 0.272, -0.006], 0.042),
    ...both((s) => [
      spike([0.06 * s, 0.18, -0.02], [0.108 * s, 0.246, -0.036], 0.042),
      spike([0.1 * s, 0.13, -0.035], [0.178 * s, 0.158, -0.062], 0.042),
      spike([0.09 * s, 0.07, -0.05], [0.16 * s, 0.052, -0.084]),
    ]),
    spike([0, 0.14, -0.09], [0, 0.175, -0.17], 0.042),
  ],
  ear: {
    at: [0.094, 0.162, 0.03], apart: 0.5, back: 0,
    shape: () => mesh([ball([0, 0.018, 0], [0.033, 0.036, 0.022], LIMB)]),
  },
  arm: (s) => mesh([ball([0.006 * s, -0.04, 0.012], [0.03, 0.052, 0.034], LIMB, { rot: [0, 0, 0.3 * s] })]),
  // thrown up, an arm is longer, so that it shows past the spines
  flung: (s) => mesh([
    ball([0.004 * s, -0.07, 0.03], [0.03, 0.08, 0.032], LIMB),
    ball([0.006 * s, -0.142, 0.034], [0.038, 0.04, 0.034], LIMB),
  ]),
  tail: { at: [0, 0.02, -0.11], shape: () => [ball([0, 0, -0.01], [0.03, 0.024, 0.026], TIPS)] },
  foot: () => mesh([ball([0, -0.002, 0.026], [0.042, 0.026, 0.055], LIMB)]),
  wear: {
    cap: () => [
      ball([0, 0.222, 0.046], [0.078, 0.05, 0.078], role('roof1')),
      ball([0, 0.21, 0.122], [0.054, 0.014, 0.038], role('roof1', 'dark')),
    ],
    scarf: () => [
      donut(0.096, 0.03, role('car1'), [0, 0.156, 0.016], [Math.PI / 2, 0, 0], Math.PI * 2, 20),
      rod([[0.044, 0.152, 0.11], [0.062, 0.11, 0.132], [0.07, 0.064, 0.13]], 0.027, role('car1'), 6),
    ],
    pack: () => [
      ball([0, 0.1, -0.144], [0.084, 0.084, 0.044], role('car2')),
      ball([0, 0.076, -0.18], [0.046, 0.032, 0.012], role('car2', 'dark')),
      ...both((s) => strap([[0.05 * s, 0.15, -0.14], [0.085 * s, 0.176, -0.03], [0.088 * s, 0.13, 0.076], [0.076 * s, 0.076, 0.1]])),
    ],
  },
};

export default visitor(hedgehog);
