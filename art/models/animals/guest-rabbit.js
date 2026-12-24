/**
 * @file The shy rabbit, a regular guest (design.md section 8). Told from a hundred rabbits by the outline: one ear up
 * and the other folded over, a large bow beside it, and a thick berry-dark scarf wound up over the mouth, whose ends hang
 * to the knees: a dark band across a light figure, also at the farthest size and in grey. Cream where the other rabbits are pink. She holds
 * her paws together and waves with one, close to her cheek.
 */
import { ball, both, donut, mesh, rod } from '../../kit/index.js';
import { stance } from './form.js';
import { rabbit } from './rabbit.js';
import { visitor } from './visitor.js';
import { hop } from './walks.js';

const FUR = '#fff0cf';
const LIMB = '#f2dfc6';
const BELLY = '#fffaf0';
const INNER = '#ffb9c6';
const SCARF = '#6d2a2b';
const SCARF_DARK = '#3b2417';
const BOW = '#2f7de0';
const BOW_DARK = '#3d5a80';

/** Where the paws rest against each other, on the chest: [to the side, height, ahead]. */
const CLASPED = Object.freeze({ aside: 0.022, up: 0.24, ahead: 0.165 });

/** Paws together and the head a little down and aside, standing, waiting and looking. */
function shy(pose, name) {
  if (name !== 'stand' && name !== 'wait' && name !== 'look') return pose;
  const { aside, up, ahead } = CLASPED;
  pose.paws = [[-aside, up, ahead], [aside, up, ahead]];
  pose.elbow = [0.9, -0.7, 0];
  if (name !== 'look') {
    pose.head.nod += 0.1;
    pose.head.tilt += 0.08;
  }
  return pose;
}

/** A small wave with one paw beside the cheek. */
function wave(animal, n) {
  const pose = stance();
  pose.paws = [null, [0.19 + n * 0.03, 0.39 + n * 0.012, 0.1]];
  pose.elbow = [1, -0.6, 0];
  pose.head.tilt = -0.12;
  pose.head.nod = 0.06;
  return pose;
}

export const guestRabbit = {
  ...rabbit,
  name: 'guest-rabbit',
  looks: ['own'],
  top: 0.25,
  walk: (phase) => shy(hop(guestRabbit, phase), 'walk'),
  after: shy,
  postures: { wave: { count: 2, ways: 1, ticks: 1.2 } },
  gestures: { wave },
  reach: { ...rabbit.reach, colour: LIMB },
  leg: { ...rabbit.leg, colour: FUR },

  torso: () => [
    ball([0, 0.056, 0], [0.13, 0.094, 0.114], FUR),
    ball([0, 0.114, 0], [0.1, 0.086, 0.09], FUR),
    ball([0, 0.072, 0.062], [0.08, 0.086, 0.064], BELLY),
  ],
  head: () => [
    ball([0, 0.104, 0.004], [0.152, 0.128, 0.128], FUR),
    ball([0, 0.056, 0.1], [0.062, 0.038, 0.042], BELLY),
  ],
  // the ear at -x stands, a little longer than a rabbit's (no longer: on a stair two pass one over the other);
  // the other folds half way up and sticks out to the side
  ear: {
    at: [0.06, 0.212, -0.014], apart: 0.08, back: 0.05,
    shape: (s) => (s < 0
      ? mesh([ball([0, 0.11, 0], [0.047, 0.132, 0.03], FUR), ball([0, 0.114, 0.022], [0.025, 0.096, 0.014], INNER)])
      : mesh([
        ball([0.004, 0.056, 0], [0.046, 0.074, 0.03], FUR),
        ball([0.038, 0.082, 0.006], [0.043, 0.072, 0.028], FUR, { rot: [0, 0, -2.2] }),
        ball([0.048, 0.078, 0.028], [0.022, 0.048, 0.014], INNER, { rot: [0, 0, -2.2] }),
      ])),
  },
  // a large bow at the foot of the standing ear
  headwear: () => [
    ball([-0.118, 0.222, 0.026], [0.06, 0.05, 0.028], BOW, { rot: [0, 0, -0.42] }),
    ball([-0.022, 0.248, 0.026], [0.06, 0.05, 0.028], BOW, { rot: [0, 0, 0.58] }),
    ball([-0.072, 0.232, 0.05], [0.03, 0.032, 0.024], BOW_DARK),
    donut(0.118, 0.042, SCARF, [0, 0.036, 0.012], [Math.PI / 2, 0, 0], Math.PI * 2, 24),
  ],
  arm: (s) => mesh([ball([0.008 * s, -0.046, 0.008], [0.032, 0.066, 0.038], LIMB, { rot: [0, 0, 0.3 * s] })]),
  flung: (s) => mesh([
    ball([-0.012 * s, -0.09, 0.02], [0.036, 0.11, 0.034], LIMB),
    ball([-0.014 * s, -0.19, 0.024], [0.046, 0.046, 0.038], LIMB),
  ]),
  foot: () => mesh([ball([0, -0.002, 0.034], [0.046, 0.03, 0.07], LIMB)]),
  wear: {
    own: () => [
      donut(0.104, 0.052, SCARF, [0, 0.174, 0.006], [Math.PI / 2, 0, 0], Math.PI * 2, 20),
      // two long ends, one to the front and one over the back
      rod([[0.05, 0.176, 0.108], [0.082, 0.12, 0.134], [0.096, 0.03, 0.14]], 0.033, SCARF, 8),
      rod([[0.07, 0.17, -0.07], [0.1, 0.11, -0.12], [0.11, 0.02, -0.14]], 0.033, SCARF, 8),
      ...both((s) => ball(s > 0 ? [0.096, 0.012, 0.14] : [0.11, 0.004, -0.14], [0.036, 0.03, 0.03], SCARF_DARK)),
    ],
  },
  // on a seat the ends would lie in the bench and in a horse: they are tucked in
  inSeat: {
    ear: {
      at: [0.056, 0.212, -0.014], apart: 0.1, back: 0.1,
      shape: (s) => (s < 0
        ? mesh([ball([0, 0.1, 0], [0.047, 0.122, 0.03], FUR), ball([0, 0.105, 0.022], [0.025, 0.09, 0.014], INNER)])
        : mesh([
          ball([0.002, 0.056, 0], [0.044, 0.074, 0.03], FUR),
          ball([0.036, 0.1, 0.006], [0.038, 0.066, 0.028], FUR, { rot: [0, 0, -1.95] }),
        ])),
    },
    headwear: () => [
      ball([-0.108, 0.232, 0.026], [0.052, 0.042, 0.026], BOW, { rot: [0, 0, -0.42] }),
      ball([-0.028, 0.248, 0.026], [0.052, 0.042, 0.026], BOW, { rot: [0, 0, 0.58] }),
      ball([-0.068, 0.236, 0.046], [0.026, 0.028, 0.022], BOW_DARK),
      donut(0.116, 0.038, SCARF, [0, 0.038, 0.012], [Math.PI / 2, 0, 0], Math.PI * 2, 24),
    ],
    wear: {
      own: () => [
        donut(0.104, 0.048, SCARF, [0, 0.176, 0.006], [Math.PI / 2, 0, 0], Math.PI * 2, 20),
        rod([[0.05, 0.176, 0.098], [0.066, 0.13, 0.118], [0.076, 0.08, 0.12]], 0.03, SCARF, 6),
      ],
    },
  },
};

export default visitor(guestRabbit);
