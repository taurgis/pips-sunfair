/**
 * @file The postures that are the same for every animal that walks upright: numbers only, from its measures. A seated
 * figure has its seat at y = 0 (src/shared/seats.js): that is where it sits, not where its feet are.
 */
import { STRADDLE } from '../../../src/shared/seats.js';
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
  const { aside, up, ahead } = STRADDLE.paw;
  pose.paws = [-1, 1].map((s) => [aside * s, up, ahead]);
  pose.tail.up = 0.5;
  return pose;
}
