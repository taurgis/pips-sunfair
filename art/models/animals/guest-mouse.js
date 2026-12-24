/**
 * @file The mouse in the raincoat, a regular guest (design.md section 8). Told from a hundred mice by the outline: a
 * coat like a bell down to the ankles, a hood with a tall point that her round ears come out of, and rubber boots.
 * Under it she is the same mouse. She takes quicker, smaller steps, the coat swinging.
 */
import { ball, cone, cyl, donut, mesh, rod } from '../../kit/index.js';
import { patter } from './gaits.js';
import { stance } from './form.js';
import { mouse } from './mouse.js';
import { visitor } from './visitor.js';

const PALE = '#c8d0e2';
const PINK = '#ff9fb4';
const INNER = '#ffc3d0';
const WHITE = '#fff8ea';
const COAT = '#ffd23e';
const SEAM = '#f0b566';
const BOOT = '#3f8f5a';
const BUTTON = '#2f4767';

const coat = (bottom, wide) => [
  cyl(0.072, wide, 0.12 - bottom, COAT, [0, (0.12 + bottom) / 2, 0], 20),
  donut(wide - 0.006, 0.012, SEAM, [0, bottom + 0.006, 0], [Math.PI / 2, 0, 0], Math.PI * 2, 24),
  ball([0, 0.112, 0], [0.084, 0.052, 0.08], COAT),
  ball([0, 0.086, 0.088], [0.016, 0.016, 0.012], BUTTON),
  ball([0, 0.04, (wide + 0.072) / 2 + 0.004], [0.016, 0.016, 0.012], BUTTON),
];

/** A wave from high up beside the hood. */
function wave(animal, n) {
  const pose = stance();
  pose.paws = [null, [0.18 + n * 0.035, 0.33 + n * 0.01, 0.1]];
  pose.elbow = [1, -0.4, 0];
  pose.head.tilt = -0.1;
  return pose;
}

/** In a puddle, both feet at once: down with the knees bent, then up with the feet drawn in and the arms wide. */
function jump(animal, n) {
  const pose = stance();
  const up = n ? 0.06 : -0.018;
  pose.y = up;
  pose.feet.up = [Math.max(0, up), Math.max(0, up)];
  pose.knee = [-0.6, 0, animal.leg.bend];
  pose.arms.out = n ? [1, 1] : [0.4, 0.4];
  pose.head.nod = n ? -0.15 : 0.12;
  pose.tail.up = n ? 0.7 : 0.1;
  return pose;
}

export const guestMouse = {
  ...mouse,
  name: 'guest-mouse',
  looks: ['own'],
  top: 0.34,
  // the coat takes the body along from side to side
  walk: (phase) => {
    const pose = patter(guestMouse, phase);
    pose.lean = 0.08;
    pose.roll = 0.07 * Math.cos(Math.PI * 2 * phase);
    pose.arms.out = [0.25, 0.25];
    return pose;
  },
  postures: { wave: { count: 2, ways: 1, ticks: 1 } },
  gestures: { wave, cheer: jump },
  leg: { ...mouse.leg, thick: 0.028, colour: BOOT },
  reach: { ...mouse.reach, thick: 0.03, colour: COAT, hand: PINK },
  shoulder: [0.092, 0.122, 0.012],

  torso: () => [ball([0, 0.05, -0.004], [0.09, 0.08, 0.085], PALE)],
  head: () => [
    ball([0, 0.092, 0.006], [0.122, 0.108, 0.11], PALE),
    ball([0, 0.058, 0.11], [0.052, 0.04, 0.06], WHITE),
    ball([0, 0.07, 0.162], [0.032, 0.03, 0.028], PINK),
  ],
  // the hood sits behind the face and ends in a point that stands up and leans back
  headwear: () => [
    ball([0, 0.104, -0.026], [0.132, 0.124, 0.112], COAT),
    cone(0.08, 0.2, COAT, [0, 0.278, -0.052], 16),
    donut(0.108, 0.016, SEAM, [0, 0.096, 0.052], [0.12, 0, 0], Math.PI * 2, 24),
  ],
  ear: {
    at: [0.098, 0.17, -0.02], apart: 0.9, back: 0.02,
    shape: () => mesh([ball([0, 0.066, 0], [0.09, 0.09, 0.022], '#b9c2d6'), ball([0, 0.066, 0.016], [0.062, 0.062, 0.013], INNER)]),
  },
  arm: (s) => mesh([
    ball([0.012 * s, -0.034, 0.01], [0.036, 0.056, 0.038], COAT, { rot: [0, 0, 0.42 * s] }),
    ball([0.034 * s, -0.082, 0.014], [0.022, 0.024, 0.022], PINK),
  ]),
  flung: (s) => mesh([
    ball([0.004 * s, -0.072, 0.024], [0.036, 0.084, 0.038], COAT),
    ball([0.006 * s, -0.15, 0.028], [0.036, 0.038, 0.032], PINK),
  ]),
  // out of the back of the coat
  tail: {
    at: [0, 0.01, -0.105],
    shape: () => [rod([[0, 0, 0], [0.03, -0.012, -0.05], [0.092, 0.004, -0.06], [0.132, 0.06, -0.036], [0.124, 0.12, -0.02]], 0.017, PINK, 14)],
  },
  foot: () => mesh([
    ball([0, 0, 0.026], [0.042, 0.03, 0.064], BOOT),
    cyl(0.032, 0.034, 0.05, BOOT, [0, 0.03, 0], 12),
    donut(0.032, 0.008, '#8bd3a0', [0, 0.056, 0], [Math.PI / 2, 0, 0], Math.PI * 2, 12),
  ]),
  wear: { own: () => coat(-0.048, 0.126) },
  // on a seat the coat is tucked up, or it would hang through the bench and the horse
  inSeat: {
    ear: { at: [0.1, 0.17, -0.02], apart: 0.72, back: 0.02, shape: () => mouse.ear.shape() },
    wear: { own: () => coat(0.008, 0.098) },
    // and the tail comes round closer, clear of the back of a wagon
    tail: { at: [0, 0.01, -0.09], shape: () => [rod([[0, 0, 0], [0.03, -0.008, -0.04], [0.072, 0.006, -0.048], [0.096, 0.052, -0.03]], 0.017, PINK, 14)] },
  },
};

export default visitor(guestMouse);
