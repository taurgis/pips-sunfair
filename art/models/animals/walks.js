/**
 * @file The two ways in which the first visitors get along, as poses for any moment of a round (`phase` 0 to 1). A
 * foot on the ground moves back under the body exactly as fast as the body goes on, so that it stands still in the
 * park. A rabbit on two legs hops with both feet at once; a duck waddles: its body goes over the foot that stands.
 * Lengths of a round: `WALK` in src/render/crowd/looks.js.
 */
import { WALK } from '../../../src/render/crowd/looks.js';
import { stance } from './form.js';

const TAU = Math.PI * 2;
const smooth = (u) => u * u * (3 - 2 * u);

/** Raises the heel by `angle` with the toes staying where they are, `toe` in front of the ankle. */
function heel(pose, i, angle, toe) {
  pose.feet.point[i] = angle;
  pose.feet.up[i] += toe * Math.sin(angle);
  pose.feet.ahead[i] += toe * (1 - Math.cos(angle));
}

/** One hop: on the ground for the first 0.4 of it, landing and pushing off; then through the air. */
export function hop(animal, phase) {
  const down = 0.4;
  const reach = down * WALK[animal.name].stride;
  const pose = stance();
  if (phase < down) {
    const s = phase / down;
    const squat = Math.sin(Math.PI * s);
    pose.y = -0.02 * squat;
    pose.lean = 0.1 + 0.08 * squat;
    pose.head.nod = -0.06 * squat;
    pose.ears.back = [-0.08 * squat, -0.08 * squat];
    pose.arms.forward = [0.3, 0.3];
    for (const i of [0, 1]) {
      pose.feet.ahead[i] = reach * (0.5 - s);
      // lands on the toes, then pushes off over them
      heel(pose, i, s < 0.2 ? 0.25 * (1 - s / 0.2) : 0.5 * Math.max(0, (s - 0.65) / 0.35), animal.toe);
    }
    return pose;
  }
  const u = (phase - down) / (1 - down);
  const air = Math.sin(Math.PI * u);
  const high = 0.05 * 4 * u * (1 - u);
  pose.y = high;
  pose.lean = 0.1 + 0.06 * air;
  pose.ears.back = [0.5 * air, 0.42 * air];
  pose.arms.forward = [0.3 + 0.5 * air, 0.3 + 0.5 * air];
  pose.tail.up = 0.4 * air;
  for (const i of [0, 1]) {
    pose.feet.ahead[i] = reach * (smooth(u) - 0.5);
    pose.feet.up[i] = high + 0.022 * air;
    heel(pose, i, 0.5 - 0.25 * smooth(u), animal.toe);
  }
  return pose;
}

/** Two steps: each foot is on the ground for 0.62 of the round, the second half a round after the first. */
export function waddle(animal, phase) {
  const down = 0.62;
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
    pose.feet.up[i] = 0.034 * Math.sin(Math.PI * u);
    pose.feet.point[i] = 0.4 * Math.sin(Math.PI * u);
  }
  // 1 while the body is over the foot at -x, -1 over the other one
  const over = Math.cos(TAU * (phase - down / 2));
  pose.x = -0.012 * over;
  pose.roll = 0.09 * over;
  pose.twist = 0.08 * Math.sin(TAU * phase);
  pose.y = 0.006 * Math.cos(2 * TAU * (phase - down / 2)) - 0.005;
  pose.head.tilt = -0.06 * over;
  pose.head.nod = 0.05 * Math.cos(2 * TAU * phase);
  pose.arms.out = [0.1 + 0.08 * Math.max(0, -over), 0.1 + 0.08 * Math.max(0, over)];
  pose.tail.wag = 0.3 * Math.sin(TAU * phase);
  return pose;
}
