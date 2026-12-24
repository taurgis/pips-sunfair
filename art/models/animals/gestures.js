/**
 * @file The postures on one's feet (docs/postures.md): each is told by its shape. `n` is the first or the second
 * picture of those that have two.
 */
import { stance } from './form.js';

/** Both paws at [to each side of the middle, height, to the front], by the elbows out or as told. */
function hands(pose, [aside, up, ahead], elbow) {
  pose.paws = [[-aside, up, ahead], [aside, up, ahead]];
  if (elbow) pose.elbow = elbow;
}

export const GESTURES = {
  /** In a line: the weight on one leg, then on the other. */
  wait(animal, n) {
    const pose = stance();
    const side = n ? 1 : -1;
    pose.x = 0.014 * side;
    pose.roll = -0.07 * side;
    pose.head.tilt = 0.12 * side;
    pose.feet.side = [0.006, 0.006];
    return pose;
  },
  /** Something new: head up, ears or neck stretched. */
  look() {
    const pose = stance();
    pose.head.nod = -0.3;
    pose.head.drop = -0.014;
    pose.ears.back = [-0.12, -0.12];
    pose.ears.apart = -0.1;
    pose.tail.up = 0.3;
    return pose;
  },
  /** Hungry or thirsty: both paws on the belly, the head a little down. */
  want(animal) {
    const pose = stance();
    // the elbows go out a little, as far as the neighbour allows
    hands(pose, animal.belly, [0.6, -1, 0]);
    pose.head.nod = 0.26;
    pose.lean = 0.14;
    pose.ears.back = [0.3, 0.3];
    return pose;
  },
  /** Toilet: knees together, from one side to the other. */
  wiggle(animal, n) {
    const pose = stance();
    const side = n ? 1 : -1;
    pose.y = -0.014;
    pose.x = 0.014 * side;
    pose.twist = 0.22 * side;
    pose.head.tilt = -0.14 * side;
    pose.knee = [-0.7, 0, animal.leg.bend];
    pose.feet.side = [-0.012, -0.012];
    const [aside, up, ahead] = animal.belly;
    hands(pose, [aside * 0.5, up - 0.04, ahead], [0.35, -1, 0]);
    pose.tail.up = 0.6;
    return pose;
  },
  /** Head and ears down, for three seconds. */
  sad() {
    const pose = stance();
    pose.y = -0.012;
    pose.lean = 0.12;
    pose.head.nod = 0.38;
    pose.head.drop = 0.016;
    pose.ears.back = [1.5, 1.5];
    pose.ears.apart = 0.35;
    pose.arms.forward = [0.15, 0.15];
    pose.tail.up = -0.3;
    pose.eyes = 'shut';
    return pose;
  },
  /** One paw to the mouth, and chewing. */
  eat(animal, n) {
    const pose = stance();
    const [aside, up, ahead] = animal.mouth;
    pose.paws = [null, [aside, up - n * 0.03, ahead]];
    pose.head.nod = n ? 0.16 : 0.02;
    return pose;
  },
  /** Both arms thrown up wide, with a little hop. A bird spreads her wings and flaps. */
  cheer(animal, n) {
    const pose = stance();
    pose.flung = animal.cheer[n];
    const lift = n === animal.cheerHop ? 0.04 : 0;
    pose.y = lift;
    pose.feet.up = [lift, lift];
    pose.head.nod = -0.18;
    pose.ears.back = [-0.1, -0.1];
    return pose;
  },
  /** Too warm: the arms or wings away from the body, puffing. */
  hot(animal, n) {
    const pose = stance();
    // long wings come out less, so that the neighbour keeps her room
    pose.arms.out = [animal.airs ?? 0.4, animal.airs ?? 0.4];
    pose.head.nod = n ? -0.04 : -0.2;
    pose.ears.back = [0.9, 0.9];
    pose.ears.apart = 0.75;
    pose.y = n ? -0.008 : 0;
    pose.eyes = 'shut';
    return pose;
  },
  /** Shaking off the rain. */
  shake(animal, n) {
    const pose = stance();
    const side = n ? 1 : -1;
    pose.roll = 0.07 * side;
    pose.head.turn = -0.45 * side;
    pose.head.tilt = -0.18 * side;
    pose.ears.apart = 0.55 + 0.2 * side;
    pose.ears.back = [0.3 - 0.4 * side, 0.3 + 0.4 * side];
    pose.arms.out = [Math.min(0.28, animal.airs ?? 0.28), Math.min(0.28, animal.airs ?? 0.28)];
    pose.tail.wag = 0.7 * side;
    pose.eyes = 'shut';
    return pose;
  },
};
