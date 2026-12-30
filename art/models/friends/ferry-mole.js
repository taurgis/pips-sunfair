/**
 * @file The mole who lives in the hill of the Moon ferry (docs/rides/moon-ferry.md): in a nightshirt and a nightcap, with
 * a lantern in the hand that waves. In the ride along the head, that arm and the lantern are pieces of their own
 * (src/render/along/keeper.js).
 */
import * as THREE from 'three';
import { at, ball, box, cyl, donut, glowing, group, lamp, mesh, nub, rod } from '../../kit/index.js';
import { roundEyes } from '../animals/eyes.js';
import { shaped, stance, turned } from '../animals/form.js';
import { mole } from '../animals/mole.js';
import { KEEPERS, LANTERN } from '../../../src/render/along/keeper.js';
import { SORTS } from '../../../src/core/coaster/sorts.js';
import { inPieces } from './booth.js';

const { shoulder, hand, rest, up, scale, turn } = KEEPERS['ferry-mole'];
const NIGHT = '#5d8fd6';
const SHIRT = '#fff8ea';
const IRON = '#5d3419';

/** A soft cap that hangs over to one side, with a white rim and a tassel. */
const nightcap = () => {
  const y = mole.top - 0.03;
  return [
    donut(0.082, 0.02, SHIRT, [0, y, 0.004], [Math.PI / 2, 0, 0], Math.PI * 2, 18),
    ball([0, y + 0.03, 0.002], [0.08, 0.052, 0.08], NIGHT),
    ball([-0.03, y + 0.078, -0.004], [0.056, 0.044, 0.056], NIGHT, { rot: [0, 0, 0.6] }),
    ball([-0.078, y + 0.086, -0.008], [0.044, 0.027, 0.032], NIGHT, { rot: [0, 0, 0.1] }),
    nub([-0.122, y + 0.072, -0.01], [0.026, 0.026, 0.026], SHIRT),
  ];
};

const sleeper = {
  ...mole,
  arm: (s) => (s > 0 ? mole.flung(s) : mole.arm(s)),
  tuft: nightcap,
  wear: {
    shirt: () => [
      ball([0, 0.052, -0.008], [0.138, 0.096, 0.122], SHIRT),
      ball([0, 0.104, -0.006], [0.116, 0.06, 0.102], SHIRT),
      nub([0, 0.1, 0.1], [0.011, 0.011, 0.008], NIGHT),
      nub([0, 0.062, 0.116], [0.011, 0.011, 0.008], NIGHT),
    ],
  },
};

/** The lantern on its ring, under the hand at [x, height, ahead]. */
const lantern = ([x, y, z]) => mesh([
  rod([[x - 0.022, y - 0.045, z], [x, y, z], [x + 0.022, y - 0.045, z]], 0.006, IRON, 8),
  box(0.075, 0.016, 0.075, 0.004, IRON, [x, y - 0.05, z]),
  nub([x, y - 0.098, z], [0.036, 0.045, 0.036], glowing('#ffd76a')),
  cyl(0.036, 0.038, 0.014, IRON, [x, y - 0.145, z], 8),
]);

/** Where the hand is with the arm so far forward and so far up. */
const handAt = (forward, out) => {
  const from = new THREE.Vector3(...shoulder);
  return new THREE.Vector3(...hand).sub(from).applyEuler(new THREE.Euler(-forward, 0, out, 'YXZ')).add(from).toArray();
};

/** The shape for the ride, arm and lantern hanging straight down as keeper.js turns them. */
export function ferryMoleShape(eyes = roundEyes) {
  return group(inPieces(shaped(sleeper, stance(), 'shirt', eyes)), Object.assign(group(lantern(hand)), { userData: { part: LANTERN } }));
}

/** A picture: the lantern held before them, or swung high. */
const picture = (forward, out) => () => {
  const pose = stance();
  pose.arms.forward = [0, forward];
  pose.arms.out = [0, out];
  const [x, y, z] = handAt(forward, out);
  // where the hand is once the whole figure has turned to who looks at the park
  const [c, s] = [Math.cos(turn * Math.PI * 2), Math.sin(turn * Math.PI * 2)];
  const [px, pz] = [x * c + z * s, z * c - x * s];
  return at(group(turned(sleeper, pose, 'shirt', turn), lantern([px, y, pz]), lamp(px, y - 0.1, pz + 0.1, 0.7)), 0, 0, 0, 0, scale);
};

export default {
  name: 'ferry-mole', set: SORTS.ferry.ride, outline: false,
  frames: { d: picture(rest, 0), w: picture(0, up) },
  shapes: { stand: () => ferryMoleShape() },
};
