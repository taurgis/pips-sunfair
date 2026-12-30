/**
 * @file The mole, upright: the lowest and widest of the six, a velvet coat of blue violet without a neck or ears to see,
 * a paler belly, a long pale snout with a large pink nose, two broad pink digging hands held out to the front with
 * their claws, short pink feet and a stub of a tail.
 */
import { ball, both, donut, mesh, rod, role } from '../../kit/index.js';
import { visitor } from './visitor.js';
import { trot } from './gaits.js';

const VELVET = '#6a6fc0';
const PALE = '#a9adf0';
const HAND = '#ffb1c2';
const NOSE = '#ff7f9c';

const strap = (path) => rod(path, 0.017, role('trim', 'dark'), 10);

export const mole = {
  name: 'mole',
  top: 0.19,
  calm: 0.45,
  hip: { x: 0.07, y: 0.092, z: -0.01 },
  leg: { upper: 0.074, lower: 0.078, bend: 1, sole: 0.022, thick: 0.034, colour: VELVET },
  toeIn: -0.3,
  neck: [0, 0.128, 0.008],
  shoulder: [0.092, 0.122, 0.036],
  face: { c: [0, 0.078, 0.002], r: [0.126, 0.104, 0.108], y: 0.104, apart: 30, cheek: '#ff9dbb', round: 32, low: -0.014 },

  walk: (phase) => trot(mole, phase),
  // where the paws go to eat and to the belly: [to the side, height, ahead]
  mouth: [0.04, 0.24, 0.19],
  belly: [0.05, 0.15, 0.155],
  // where the hands are with both arms up in a seat
  raised: { aside: 0.15, up: 0.34, ahead: 0.12 },
  // how high the hands are thrown in the two pictures of a cheer, and in which of them it hops
  cheer: [1.95, 2.3],
  cheerHop: 1,
  seated: { hip: 0.03, ankle: [0.078, 0.042, 0.1] },
  astride: { hip: 0, spread: 0.042, lean: 0, ankle: [0.15, -0.126, 0.028], knee: [1, 0.3, 0.6] },
  reach: { upper: 0.12, lower: 0.12, thick: 0.03, paw: 0.038, colour: VELVET, hand: HAND },

  torso: () => [
    ball([0, 0.056, -0.01], [0.128, 0.102, 0.112], VELVET),
    ball([0, 0.1, -0.008], [0.108, 0.078, 0.094], VELVET),
    ball([0, 0.018, 0.064], [0.05, 0.04, 0.054], PALE),
  ],
  head: () => [
    ball([0, 0.078, 0.002], [0.126, 0.104, 0.108], VELVET),
    ball([0, 0.056, 0.098], [0.064, 0.046, 0.064], PALE),
    ball([0, 0.072, 0.154], [0.046, 0.038, 0.036], NOSE),
  ],
  // the hand: a broad pink spade held up and out in front of the chest, with the dark coat between it and the belly
  arm: (s) => mesh([
    ball([-0.004 * s, 0.01, 0.03], [0.03, 0.03, 0.046], VELVET),
    ball([0.018 * s, 0.014, 0.084], [0.038, 0.048, 0.028], HAND, { rot: [-0.15, 0.55 * s, 0.75 * s] }),
    ball([0.036 * s, -0.014, 0.094], [0.022, 0.016, 0.018], '#fff8ea', { rot: [0, 0, 0.75 * s] }),
  ]),
  // thrown up: a longer arm with the whole spade at its end, claws outward
  flung: (s, claws = true) => mesh([
    ball([0.006 * s, -0.06, 0.02], [0.03, 0.072, 0.03], VELVET),
    ball([0.012 * s, -0.14, 0.03], [0.038, 0.052, 0.026], HAND),
    ...(claws ? [ball([0.014 * s, -0.19, 0.032], [0.026, 0.016, 0.018], '#fff8ea')] : []),
  ]),
  tail: { at: [0, 0.026, -0.116], shape: () => [ball([0, 0.006, -0.012], [0.026, 0.024, 0.034], HAND, { rot: [0.5, 0, 0] })] },
  foot: () => mesh([ball([0, -0.002, 0.038], [0.044, 0.024, 0.056], '#e88fa2')]),
  wear: {
    cap: () => [
      ball([0, 0.176, 0.006], [0.07, 0.044, 0.07], role('roof1')),
      ball([0, 0.166, 0.076], [0.046, 0.014, 0.034], role('roof1', 'dark')),
    ],
    scarf: () => [
      donut(0.102, 0.03, role('car1'), [0, 0.132, 0.008], [Math.PI / 2, 0, 0], Math.PI * 2, 20),
      rod([[0.046, 0.128, 0.104], [0.062, 0.086, 0.128], [0.068, 0.044, 0.126]], 0.027, role('car1'), 6),
    ],
    pack: () => [
      ball([0, 0.086, -0.122], [0.082, 0.078, 0.044], role('trim')),
      ball([0, 0.064, -0.16], [0.046, 0.03, 0.012], role('trim', 'dark')),
      ...both((s) => strap([[0.05 * s, 0.13, -0.114], [0.084 * s, 0.15, -0.026], [0.088 * s, 0.116, 0.072], [0.084 * s, 0.062, 0.08]])),
    ],
  },
};

export default visitor(mole);
