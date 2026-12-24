/**
 * @file The rabbit, upright as in the first pixel park: a round pink body and head, two long ears with a rosy inside,
 * a warm white muzzle and belly, a pear-shaped body, rosy arms and long hind feet and a white tuft of a tail.
 */
import { ball, both, donut, mesh, rod, role } from '../../kit/index.js';
import { visitor } from './visitor.js';
import { hop } from './walks.js';

const FUR = '#ffd9e4';
/** The head, the same pink as the body: paler turns plain white in the sun. */
const PALE = '#ffd9e4';
/** Arms and feet: a clear step darker than the belly. */
const LIMB = '#ffb1c2';
const BELLY = '#fff8ea';
const NOSE = '#ff7a9d';

/** A strap of the backpack, over one shoulder. */
const strap = (path) => rod(path, 0.017, role('trim', 'dark'), 10);

export const rabbit = {
  name: 'rabbit',
  top: 0.232,
  calm: 0.55,
  hip: { x: 0.068, y: 0.13, z: -0.012 },
  leg: { upper: 0.074, lower: 0.078, bend: 1, sole: 0.03, thick: 0.032, colour: FUR },
  neck: [0, 0.166, 0.006],
  shoulder: [0.105, 0.15, 0.008],
  face: { c: [0, 0.104, 0.004], r: [0.152, 0.128, 0.128], y: 0.118, apart: 40, cheek: '#ff9dbb', nose: { y: 0.078, front: 0.142, colour: NOSE } },

  walk: (phase) => hop(rabbit, phase),
  // from the ankle to the tip of the toes, and where the paws go to eat and to the belly: [to the side, height, ahead]
  toe: 0.1,
  mouth: [0.022, 0.35, 0.17],
  belly: [0.048, 0.19, 0.152],
  // on a bench, and astride (see src/shared/seats.js): hip height, ankles [to each side, height, ahead], joints
  seated: { hip: 0.03, ankle: [0.074, 0.05, 0.11] },
  astride: { hip: 0, spread: 0.04, lean: 0.2, ankle: [0.145, -0.13, 0.028], knee: [1, 0.3, 0.6] },
  // where the paws are with both arms up in a seat
  raised: { aside: 0.12, up: 0.4, ahead: 0.12 },
  // how high the arms are thrown in the two pictures of a cheer, and in which of them it hops
  cheer: [2.05, 2.4],
  cheerHop: 1,
  // the arms that hold a pole
  reach: { upper: 0.13, lower: 0.13, thick: 0.026, paw: 0.032, colour: LIMB },

  torso: () => [
    ball([0, 0.056, 0], [0.13, 0.094, 0.114], FUR),
    ball([0, 0.114, 0], [0.1, 0.086, 0.09], FUR),
    ball([0, 0.072, 0.062], [0.08, 0.086, 0.064], BELLY),
  ],
  head: () => [
    ball([0, 0.104, 0.004], [0.152, 0.128, 0.128], PALE),
    ball([0, 0.056, 0.1], [0.062, 0.038, 0.042], BELLY),
  ],
  ear: {
    at: [0.06, 0.212, -0.014], apart: 0.17, back: 0.05,
    shape: () => mesh([
      ball([0, 0.094, 0], [0.044, 0.112, 0.028], PALE),
      ball([0, 0.096, 0.02], [0.024, 0.08, 0.014], LIMB),
    ]),
  },
  arm: (s) => mesh([ball([0.008 * s, -0.046, 0.008], [0.032, 0.066, 0.038], LIMB, { rot: [0, 0, 0.3 * s] })]),
  flung: (s) => mesh([
    ball([-0.012 * s, -0.09, 0.02], [0.036, 0.11, 0.034], LIMB),
    ball([-0.014 * s, -0.19, 0.024], [0.046, 0.046, 0.038], LIMB),
  ]),
  tail: { at: [0, 0.04, -0.104], shape: () => [ball([0, 0.004, -0.012], [0.05, 0.048, 0.042], '#ffffff')] },
  foot: () => mesh([ball([0, -0.002, 0.034], [0.046, 0.03, 0.07], LIMB)]),
  wear: {
    cap: () => [
      ball([0, 0.224, 0.042], [0.076, 0.048, 0.076], role('roof1')),
      ball([0, 0.214, 0.116], [0.054, 0.014, 0.038], role('roof1', 'dark')),
    ],
    scarf: () => [
      donut(0.092, 0.032, role('car1'), [0, 0.178, 0.006], [Math.PI / 2, 0, 0], Math.PI * 2, 20),
      rod([[0.04, 0.176, 0.098], [0.056, 0.132, 0.124], [0.064, 0.084, 0.128]], 0.027, role('car1'), 6),
    ],
    pack: () => [
      ball([0, 0.098, -0.1], [0.084, 0.088, 0.048], role('trim')),
      ball([0, 0.072, -0.144], [0.048, 0.036, 0.012], role('trim', 'dark')),
      ...both((s) => strap([[0.05 * s, 0.15, -0.092], [0.07 * s, 0.18, -0.008], [0.076 * s, 0.14, 0.08], [0.072 * s, 0.085, 0.092]])),
    ],
  },
};

export default visitor(rabbit);
