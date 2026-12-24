/**
 * @file The old mole, a regular guest (design.md section 8). Told from a hundred moles by the outline: a straw hat as
 * flat and wide as a mushroom, a walking stick, and a white moustache that sticks out at both sides. His coat has gone
 * grey. He walks as old legs do: short low steps, and the stick goes forward with the foot on the other side.
 */
import { ball, both, cyl, mesh, nub, rod } from '../../kit/index.js';
import { WALK } from '../../../src/render/crowd/looks.js';
import { stance } from './form.js';
import { trot } from './gaits.js';
import { mole } from './mole.js';
import { visitor } from './visitor.js';

const VELVET = '#8595ae';
const PALE = '#a9b7cc';
const HAND = '#ffb1c2';
const NOSE = '#ff7f9c';
const WHITE = '#ffffff';
const STRAW = '#f0cf8a';
const BAND = '#9e5c3a';
const VEST = '#4f9a86';
const WOOD = '#8a5a34';

/** Where the stick is held and where it stands: from the middle to the side, the height and to the front. */
export const STICK = Object.freeze({ long: 0.2, hand: [0.122, 0.182, 0.11], tip: [0.126, 0.006, 0.142] });
/** Set down beside him while both paws are busy: it leans on his side. */
const LEANING = Object.freeze({ tip: [0.166, 0.006, -0.03], top: [0.112, 0.198, -0.03] });

/** The stick in his right hand with its end at `tip`: it keeps its length, so the hand goes where it must. */
export function lean(pose, tip = STICK.tip) {
  const [x, y, z] = STICK.hand;
  const d = [x - tip[0], y - tip[1], z - tip[2]];
  const k = STICK.long / Math.hypot(...d);
  const top = [tip[0] + d[0] * k, tip[1] + d[1] * k, tip[2] + d[2] * k];
  pose.paws = [pose.paws?.[0] ?? null, top];
  pose.elbow = [-0.5, -0.9, 0];
  pose.stick = { tip, top };
  return pose;
}

/** What each posture does with the stick. */
function withStick(pose, name) {
  if (name === 'cheer') return pose;
  if (name === 'eat' || name === 'want' || name === 'wiggle') pose.stick = { ...LEANING };
  else lean(pose);
  return pose;
}

/** Old legs: each foot stays long on the ground, and the stick moves with the foot on the other side. */
function shuffle(phase) {
  const pose = trot(guestMole, phase);
  pose.lean = 0.2;
  pose.y *= 0.5;
  pose.head.nod = -0.1;
  const down = 0.7;
  const reach = down * WALK['guest-mole'].stride;
  for (const i of [0, 1]) {
    const q = (phase + i * 0.5) % 1;
    const u = q < down ? 0 : (q - down) / (1 - down);
    pose.feet.ahead[i] = q < down ? reach * (0.5 - q / down) : reach * (u * u * (3 - 2 * u) - 0.5);
    pose.feet.up[i] = q < down ? 0 : 0.018 * Math.sin(Math.PI * u);
    pose.feet.point[i] = q < down ? 0 : 0.2 * Math.sin(Math.PI * u);
  }
  const [x, y, z] = STICK.tip;
  lean(pose, [x, y + pose.feet.up[0] * 1.4, z + pose.feet.ahead[0]]);
  return pose;
}

/** A slow wave with the free hand, high beside the brim. */
function wave(animal, n) {
  const pose = stance();
  pose.paws = [[-0.175 - n * 0.02, 0.33 + n * 0.012, 0.09], null];
  pose.elbow = [1, -0.5, 0];
  pose.head.nod = n ? 0.14 : 0.04;
  return pose;
}

const stickOf = ({ tip, top }) => {
  const [x, y, z] = top;
  return [
    rod([tip, top], 0.018, WOOD, 6),
    // the crook
    rod([top, [x, y + 0.03, z + 0.006], [x, y + 0.036, z + 0.038], [x, y + 0.012, z + 0.05]], 0.019, WOOD, 8),
    nub(tip, [0.022, 0.012, 0.022], '#5b3a22'),
  ];
};

export const guestMole = {
  ...mole,
  name: 'guest-mole',
  looks: ['own'],
  top: 0.232,
  walk: shuffle,
  after: withStick,
  postures: { wave: { count: 2, ways: 1, ticks: 1.6 } },
  gestures: { wave },
  prop: stickOf,
  leg: { ...mole.leg, colour: VELVET },
  reach: { ...mole.reach, colour: VELVET, hand: HAND },

  torso: () => [
    ball([0, 0.056, -0.01], [0.126, 0.102, 0.11], VELVET),
    ball([0, 0.1, -0.008], [0.106, 0.078, 0.092], VELVET),
    ball([0, 0.018, 0.064], [0.05, 0.04, 0.054], PALE),
  ],
  head: () => [
    ball([0, 0.078, 0.002], [0.126, 0.104, 0.108], VELVET),
    ball([0, 0.056, 0.098], [0.064, 0.046, 0.064], PALE),
    ball([0, 0.072, 0.154], [0.046, 0.038, 0.036], NOSE),
  ],
  // a white moustache that droops out to both sides, and white brows
  headwear: () => [
    ...both((s) => [
      ball([0.07 * s, 0.038, 0.128], [0.062, 0.024, 0.024], WHITE, { rot: [0, 0, -0.45 * s] }),
      ball([0.116 * s, 0.008, 0.112], [0.028, 0.03, 0.02], WHITE),
      ball([0.052 * s, 0.138, 0.094], [0.03, 0.012, 0.016], WHITE, { rot: [0, 0, -0.3 * s] }),
    ]),
    // the hat: a wide flat brim, tipped back so that his eyes show, a low crown and a band
    cyl(0.156, 0.156, 0.018, STRAW, [0, 0.176, -0.012], 24),
    cyl(0.074, 0.088, 0.058, STRAW, [0, 0.212, -0.014], 20),
    cyl(0.087, 0.09, 0.022, BAND, [0, 0.194, -0.014], 20),
  ],
  arm: (s) => mole.arm(s),
  flung: (s) => mesh([
    ball([0.006 * s, -0.06, 0.02], [0.03, 0.072, 0.03], VELVET),
    ball([0.012 * s, -0.14, 0.03], [0.038, 0.052, 0.026], HAND),
    // in his right hand the stick goes up with it
    ...(s > 0 ? [rod([[0.012, -0.08, 0.04], [0.03, -0.27, 0.05]], 0.018, WOOD, 6), nub([0.031, -0.275, 0.05], [0.026, 0.02, 0.026], '#5b3a22')] : []),
  ]),
  tail: mole.tail,
  foot: mole.foot,
  wear: {
    own: () => [
      ball([0, 0.066, -0.012], [0.133, 0.07, 0.117], VEST),
      ball([0, 0.082, 0.106], [0.014, 0.014, 0.01], STRAW),
      ball([0, 0.048, 0.106], [0.014, 0.014, 0.01], STRAW),
    ],
  },
  inSeat: {},
};

export default visitor(guestMole);
