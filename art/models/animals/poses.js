/**
 * @file The postures that are the same for every animal that walks upright: numbers only, from its measures. A seated
 * figure has its seat at y = 0 (src/shared/seats.js): that is where it sits, not where its feet are.
 */
import { ROUND, STRADDLE } from '../../../src/shared/seats.js';
import { stance } from './form.js';

/** Puts both ankles at [to each side of the middle, height, to the front], and says where the joints go. */
function ankles(animal, pose, [aside, up, ahead], knee) {
  const { hip, leg } = animal;
  pose.feet.side = [aside - hip.x, aside - hip.x];
  pose.feet.up = [up - leg.sole, up - leg.sole];
  pose.feet.ahead = [ahead - hip.z, ahead - hip.z];
  pose.knee = knee;
}

/** On a bench or side by side: legs to the front, paws on the knees. */
export function sit(animal) {
  const pose = stance();
  pose.y = animal.seated.hip - animal.hip.y;
  ankles(animal, pose, animal.seated.ankle, [0.3, 1, 0.1 * animal.leg.bend]);
  pose.arms.forward = [0.7, 0.7];
  pose.tail.up = 0.5;
  // somebody may sit `BESIDE` away: ears that are wide stand up (`seatEars` of the animal)
  pose.ears.apart = animal.seatEars ?? 0;
  return pose;
}

/** Puts both paws at [to each side of the middle, height, to the front]. */
function hands(pose, { aside, up, ahead }) {
  pose.paws = [-1, 1].map((s) => [aside * s, up, ahead]);
}

/** On a round bench: sitting, both paws on the wheel. */
export function hold(animal) {
  const pose = sit(animal);
  hands(pose, ROUND.paw);
  return pose;
}

/** Where the paws go with both arms up, if the animal does not say. */
const RAISED = Object.freeze({ aside: 0.12, up: 0.4, ahead: 0.12 });

/** In a seat with both arms up, for the steep part. */
export function armsUp(animal) {
  const pose = sit(animal);
  hands(pose, animal.raised ?? RAISED);
  // up past the front of the head: to the side there is a neighbour
  pose.elbow = [0.3, 0, 1];
  pose.head.nod = -0.15;
  return pose;
}

/** Astride: legs round the horse, both paws on the pole. */
export function straddle(animal) {
  const pose = stance();
  const { astride } = animal;
  pose.y = astride.hip - animal.hip.y;
  pose.spread = astride.spread;
  pose.lean = astride.lean;
  pose.head.nod = -astride.lean;
  ankles(animal, pose, astride.ankle, astride.knee);
  hands(pose, STRADDLE.paw);
  pose.ears.apart = animal.seatEars ?? 0;
  pose.tail.up = 0.5;
  return pose;
}

/** How far ahead of the hips the ankles lie on a slide, and how far the body leans back. */
const SLIDING = Object.freeze({ reach: 0.135, lean: 0.32 });

/**
 * Down a slide, on a leaf or a mat: leaning back with the legs stretched out and the toes up. Paws reach out in front,
 * ears and wings are blown back.
 */
export function slide(animal) {
  const pose = stance();
  const { hip, leg } = animal;
  pose.y = animal.seated.hip - hip.y;
  ankles(animal, pose, [hip.x + 0.006, leg.sole + 0.012, hip.z + SLIDING.reach], [0.2, 1, 0.1 * leg.bend]);
  pose.feet.point = [-0.6, -0.6];
  pose.lean = -SLIDING.lean;
  pose.head.nod = SLIDING.lean * 0.7;
  // a bird's joint bends to the back: its arms are wings, which the wind takes along
  const wings = leg.bend < 0;
  pose.arms.forward = wings ? [-0.8, -0.8] : [1.15, 1.15];
  pose.arms.out = wings ? [0.75, 0.75] : [0.35, 0.35];
  pose.ears.back = [0.75, 0.75];
  pose.ears.apart = animal.seatEars ?? 0.12;
  pose.tail.up = 0.5;
  return pose;
}
