/**
 * @file The penguin, upright as penguins stand: one smooth egg of a body without a neck, a dark coat with a warm white
 * front, a white mask round the eyes, a short orange beak, flippers held a little away from the body, a stiff little
 * tail and two orange feet right under it. The legs are there, hidden in the body.
 */
import { ball, both, donut, mesh, rod, role } from '../../kit/index.js';
import { visitor } from './visitor.js';

const COAT = '#3d5a80';
const FLIPPER = '#2f4767';
const WHITE = '#fff8ea';
const BEAK = '#ffb02e';
const FOOT = '#ff8f2e';

const strap = (path) => rod(path, 0.017, role('trim', 'dark'), 10);

export const penguin = {
  name: 'penguin',
  top: 0.19,
  calm: 0.4,
  hip: { x: 0.056, y: 0.125, z: -0.008 },
  leg: { upper: 0.08, lower: 0.082, bend: -1, sole: 0.02, thick: 0.026, colour: FOOT },
  toeIn: -0.25,
  neck: [0, 0.19, 0.004],
  shoulder: [0.094, 0.164, 0],
  face: { c: [0, 0.074, 0.004], r: [0.114, 0.108, 0.108], y: 0.092, apart: 36, cheek: '#ff9dbb' },

  seated: { hip: 0.038, ankle: [0.068, 0.036, 0.09] },
  astride: { hip: 0.004, spread: 0.044, lean: 0.04, ankle: [0.148, -0.132, 0.02], knee: [1, 0.3, -0.3] },
  reach: { upper: 0.14, lower: 0.14, thick: 0.027, paw: 0.032, colour: FLIPPER },

  torso: () => [
    ball([0, 0.06, -0.002], [0.114, 0.142, 0.112], COAT),
    ball([0, 0.13, 0], [0.104, 0.11, 0.1], COAT),
    ball([0, 0.07, 0.048], [0.086, 0.128, 0.074], WHITE),
  ],
  head: () => [
    ball([0, 0.074, 0.004], [0.114, 0.108, 0.108], COAT),
    // the mask: two white rounds that meet under the beak
    ...both((s) => ball([0.046 * s, 0.076, 0.064], [0.062, 0.066, 0.056], WHITE)),
    ball([0, 0.04, 0.056], [0.078, 0.048, 0.062], WHITE),
    ball([0, 0.056, 0.126], [0.038, 0.024, 0.05], BEAK),
    ball([0, 0.038, 0.118], [0.026, 0.014, 0.036], FOOT),
  ],
  arm: (s) => mesh([ball([0.016 * s, -0.064, -0.004], [0.022, 0.082, 0.048], FLIPPER, { rot: [0, 0, 0.3 * s] })]),
  tail: { at: [0, -0.02, -0.098], shape: () => [ball([0, 0, -0.022], [0.04, 0.02, 0.048], FLIPPER, { rot: [-0.35, 0, 0] })] },
  foot: () => mesh([
    ball([0, -0.004, 0.044], [0.044, 0.018, 0.046], FOOT),
    ...both((s) => rod([[0, -0.004, 0.02], [0.034 * s, -0.005, 0.088]], 0.015, FOOT, 4)),
  ]),
  wear: {
    cap: () => [
      ball([0, 0.172, 0.01], [0.078, 0.048, 0.078], role('roof1')),
      ball([0, 0.16, 0.084], [0.052, 0.014, 0.038], role('roof1', 'dark')),
    ],
    scarf: () => [
      donut(0.093, 0.03, role('car1'), [0, 0.19, 0.004], [Math.PI / 2, 0, 0], Math.PI * 2, 20),
      rod([[0.044, 0.188, 0.094], [0.062, 0.14, 0.124], [0.07, 0.092, 0.128]], 0.027, role('car1'), 6),
    ],
    pack: () => [
      ball([0, 0.1, -0.116], [0.08, 0.082, 0.046], role('trim')),
      ball([0, 0.076, -0.154], [0.046, 0.032, 0.012], role('trim', 'dark')),
      ...both((s) => strap([[0.05 * s, 0.15, -0.104], [0.08 * s, 0.182, -0.02], [0.09 * s, 0.15, 0.072], [0.094 * s, 0.09, 0.076]])),
    ],
  },
};

export default visitor(penguin);
