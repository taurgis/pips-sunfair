/**
 * @file How hedgehog, penguin, mouse and mole walk, as poses for any moment of a round (`phase` 0 to 1) of two steps.
 * A foot on the ground moves back under the body exactly as fast as the body goes on, so that it stands still in the
 * park. Lengths of a round: `WALK` in src/render/crowd/looks.js; what was looked up: docs/research/movement.md.
 */
import { WALK } from '../../../src/render/crowd/looks.js';
import { stance } from './form.js';

const TAU = Math.PI * 2;
const smooth = (u) => u * u * (3 - 2 * u);

/**
 * The legs of two steps: each foot is on the ground for `down` of the round, the second half a round after the first.
 * `lift` and `point`: how high a foot comes on its way forward, and how far its toes hang.
 */
function legs(animal, phase, { down, lift, point }) {
  const reach = down * WALK[animal.name].stride;
  const pose = stance();
  for (const i of [0, 1]) {
    const q = (phase + i * 0.5) % 1;
    if (q < down) {
      pose.feet.ahead[i] = reach * (0.5 - q / down);
      continue;
    }
    const u = (q - down) / (1 - down);
    pose.feet.ahead[i] = reach * (smooth(u) - 0.5);
    pose.feet.up[i] = lift * Math.sin(Math.PI * u);
    pose.feet.point[i] = point * Math.sin(Math.PI * u);
  }
  return pose;
}

/** 1 while the body is over the foot at -x, -1 over the other one. */
const overOne = (phase, down) => Math.cos(TAU * (phase - down / 2));
/** 1 in the middle of each of the two steps, -1 as a foot comes down. */
const twice = (phase, down) => Math.cos(2 * TAU * (phase - down / 2));
/** 1 where the leg at -x is furthest to the front, -1 where the other one is. */
const forwardOne = (phase) => Math.cos(TAU * phase);

/** A hedgehog: short stiff-legged steps close to the ground, the body carried over each leg, the snout going along. */
export function trundle(animal, phase) {
  const down = 0.64;
  const pose = legs(animal, phase, { down, lift: 0.022, point: 0.2 });
  const over = overOne(phase, down);
  pose.x = -0.006 * over;
  pose.roll = 0.04 * over;
  pose.twist = 0.1 * forwardOne(phase);
  pose.y = 0.007 * twice(phase, down) - 0.003;
  pose.lean = 0.1;
  pose.head.nod = -0.06 + 0.07 * twice(phase, down);
  pose.head.turn = -0.08 * forwardOne(phase);
  pose.arms.forward = [-0.3 * forwardOne(phase), 0.3 * forwardOne(phase)];
  pose.tail.wag = 0.3 * forwardOne(phase);
  return pose;
}

/** A penguin: rocking from foot to foot, the head held level, the flippers a little away to keep the balance. */
export function rock(animal, phase) {
  const down = 0.66;
  const pose = legs(animal, phase, { down, lift: 0.024, point: 0.3 });
  const over = overOne(phase, down);
  pose.x = -0.014 * over;
  pose.roll = 0.11 * over;
  pose.twist = 0.1 * forwardOne(phase);
  pose.y = 0.006 * twice(phase, down) - 0.006;
  pose.head.tilt = -0.12 * over;
  pose.head.turn = -0.1 * forwardOne(phase);
  pose.arms.out = [0.12 + 0.12 * Math.max(0, -over), 0.12 + 0.12 * Math.max(0, over)];
  pose.arms.forward = [-0.1, -0.1];
  pose.tail.wag = 0.45 * over;
  return pose;
}

/** A mouse: quick little steps with a bounce in each, leaning into them, ears forward and the tail going behind. */
export function patter(animal, phase) {
  const down = 0.54;
  const pose = legs(animal, phase, { down, lift: 0.032, point: 0.5 });
  const two = twice(phase, down);
  pose.y = 0.012 * two - 0.008;
  pose.lean = 0.18;
  pose.twist = 0.12 * forwardOne(phase);
  pose.head.nod = -0.14 + 0.05 * two;
  pose.ears.back = [0.12 - 0.12 * two, 0.12 - 0.12 * two];
  pose.arms.forward = [0.45 - 0.55 * forwardOne(phase), 0.45 + 0.55 * forwardOne(phase)];
  pose.tail.wag = 0.5 * forwardOne(phase);
  pose.tail.up = 0.15 + 0.15 * two;
  return pose;
}

/** A mole: a heavy trot, coming down hard on each foot, its broad hands going forward with the other foot. */
export function trot(animal, phase) {
  const down = 0.56;
  const pose = legs(animal, phase, { down, lift: 0.028, point: 0.25 });
  const two = twice(phase, down);
  const over = overOne(phase, down);
  pose.y = 0.014 * two - 0.008;
  // short legs far bent: the knees go out to the side, as a mole's do, and not down into the ground
  pose.knee = [1, 0.3, 0.6];
  pose.x = -0.008 * over;
  pose.roll = 0.05 * over;
  pose.lean = 0.2 - 0.05 * two;
  pose.head.nod = -0.12 - 0.08 * two;
  pose.arms.forward = [0.2 - 0.55 * forwardOne(phase), 0.2 + 0.55 * forwardOne(phase)];
  pose.arms.out = [0.08, 0.08];
  pose.tail.wag = 0.5 * forwardOne(phase);
  return pose;
}
