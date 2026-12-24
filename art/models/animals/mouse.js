/**
 * @file The mouse, upright: the smallest body, a large head with a pointed white muzzle and a pink nose, two large round
 * ears that are pink inside, pink hands and long pink hind feet, and a long pink tail that curls up behind.
 */
import { ball, both, donut, mesh, rod, role } from '../../kit/index.js';
import { visitor } from './visitor.js';
import { patter } from './gaits.js';

const FUR = '#b9c2d6';
const PALE = '#c8d0e2';
const PINK = '#ff9fb4';
const INNER = '#ffc3d0';
const WHITE = '#fff8ea';

const strap = (path) => rod(path, 0.017, role('trim', 'dark'), 10);

export const mouse = {
  name: 'mouse',
  top: 0.212,
  calm: 0.45,
  hip: { x: 0.056, y: 0.11, z: -0.01 },
  leg: { upper: 0.074, lower: 0.078, bend: 1, sole: 0.022, thick: 0.025, colour: FUR },
  neck: [0, 0.14, 0.008],
  shoulder: [0.086, 0.122, 0.012],
  face: { c: [0, 0.092, 0.006], r: [0.122, 0.108, 0.11], y: 0.106, apart: 39, cheek: '#ff9dbb', round: 30, low: 0.004 },

  walk: (phase) => patter(mouse, phase),
  // where the paws go to eat and to the belly: [to the side, height, ahead]
  mouth: [0.022, 0.29, 0.19],
  belly: [0.05, 0.158, 0.14],
  // where the paws are with both arms up in a seat
  raised: { aside: 0.14, up: 0.36, ahead: 0.13 },
  // how high the arms are thrown in the two pictures of a cheer, and in which of them it hops
  cheer: [1.9, 2.25],
  cheerHop: 1,
  // in a seat the big ears stand up, so that two fit side by side
  seatEars: -0.85,
  seated: { hip: 0.028, ankle: [0.07, 0.045, 0.1] },
  astride: { hip: 0, spread: 0.044, lean: 0.02, ankle: [0.147, -0.128, 0.028], knee: [1, 0.3, 0.6] },
  reach: { upper: 0.13, lower: 0.13, thick: 0.023, paw: 0.031, colour: PINK },

  torso: () => [
    ball([0, 0.05, -0.004], [0.104, 0.086, 0.096], FUR),
    ball([0, 0.104, 0], [0.076, 0.072, 0.072], FUR),
    ball([0, 0.064, 0.05], [0.064, 0.078, 0.052], WHITE),
  ],
  head: () => [
    ball([0, 0.092, 0.006], [0.122, 0.108, 0.11], PALE),
    ball([0, 0.058, 0.11], [0.052, 0.04, 0.06], WHITE),
    ball([0, 0.07, 0.162], [0.032, 0.03, 0.028], PINK),
  ],
  ear: {
    at: [0.104, 0.16, -0.022], apart: 0.86, back: 0.05,
    shape: () => mesh([
      ball([0, 0.062, 0], [0.09, 0.09, 0.022], FUR),
      ball([0, 0.062, 0.016], [0.062, 0.062, 0.013], INNER),
    ]),
  },
  arm: (s) => mesh([ball([0.008 * s, -0.042, 0.01], [0.027, 0.054, 0.03], PINK, { rot: [0, 0, 0.34 * s] })]),
  // thrown up, an arm is longer, so that it shows past the big head
  flung: (s) => mesh([
    ball([0.004 * s, -0.072, 0.024], [0.026, 0.084, 0.028], PINK),
    ball([0.006 * s, -0.15, 0.028], [0.036, 0.038, 0.032], PINK),
  ]),
  tail: {
    at: [0, 0.028, -0.09],
    shape: () => [rod([[0, 0, 0], [0.03, -0.018, -0.054], [0.092, 0.004, -0.06], [0.13, 0.07, -0.03], [0.118, 0.13, -0.014]], 0.017, PINK, 14)],
  },
  foot: () => mesh([ball([0, -0.002, 0.032], [0.036, 0.024, 0.064], PINK)]),
  wear: {
    cap: () => [
      ball([0, 0.198, 0.03], [0.058, 0.042, 0.062], role('roof1')),
      ball([0, 0.186, 0.092], [0.042, 0.014, 0.032], role('roof1', 'dark')),
    ],
    scarf: () => [
      donut(0.076, 0.029, role('car1'), [0, 0.146, 0.008], [Math.PI / 2, 0, 0], Math.PI * 2, 20),
      rod([[0.036, 0.144, 0.084], [0.05, 0.104, 0.104], [0.058, 0.062, 0.106]], 0.025, role('car1'), 6),
    ],
    pack: () => [
      ball([0, 0.092, -0.092], [0.072, 0.074, 0.042], role('trim')),
      ball([0, 0.07, -0.126], [0.042, 0.03, 0.012], role('trim', 'dark')),
      ...both((s) => strap([[0.042 * s, 0.13, -0.084], [0.058 * s, 0.154, -0.008], [0.06 * s, 0.12, 0.062], [0.056 * s, 0.07, 0.078]])),
    ],
  },
};

export default visitor(mouse);
