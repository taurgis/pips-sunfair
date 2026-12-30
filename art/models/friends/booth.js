/**
 * @file The friend of Pip who works a ride: the mole, with an apron and a flat cap with a badge, on a crate behind the
 * counter of the booth, or nobody would see more of them than the cap. One paw lies on the counter; the other waves as
 * the ride sets off. In the ride along the head and that arm are pieces of their own (src/render/along/keeper.js).
 */
import * as THREE from 'three';
import { box, cyl, group, mesh, nub, paintFlat, role } from '../../kit/index.js';
import { roundEyes } from '../animals/eyes.js';
import { shaped, stance, turned } from '../animals/form.js';
import { mole } from '../animals/mole.js';
import { inApron } from './friends.js';
import { ARM, HEAD, KEEPERS } from '../../../src/render/along/keeper.js';

const { feet: [, CRATE, BACK], rest: REST, up: UP, wag: WAG } = KEEPERS['booth-friend'];
const WOOD = '#c78d5c';

/** The peak of the cap: half a flat disc that dips a little to the front. */
const peak = (y, colour) => paintFlat(
  new THREE.CylinderGeometry(0.07, 0.074, 0.013, 14, 1, false, -Math.PI / 2, Math.PI).scale(1, 1, 0.72).rotateX(0.2).translate(0, y, 0.062),
  colour,
);

/** A cap that no visitor wears: a stiff band, a flat top wider than it, a peak and a badge. */
const cap = () => {
  const y = mole.top - 0.022;
  return [
    cyl(0.078, 0.082, 0.034, role('car2', 'dark'), [0, y + 0.006, 0.002], 14),
    cyl(0.104, 0.08, 0.03, role('car2'), [0, y + 0.036, 0.002], 14),
    cyl(0.094, 0.104, 0.012, role('car2'), [0, y + 0.057, 0.002], 14),
    peak(y - 0.004, role('car2', 'dark')),
    nub([0, y + 0.034, 0.1], [0.018, 0.02, 0.01], '#ffd23e'),
  ];
};

/** Both arms are the long ones of a cheer. No claws: at rest on the counter they looked like a loose white shard. */
const keeper = {
  ...inApron(mole, cap),
  arm: (s) => mole.flung(s, false),
  // The booth is hardly deeper than the belly: no tail that goes through its back.
  tail: null,
};

const crate = () => mesh([
  box(0.2, CRATE - 0.016, 0.18, 0.008, WOOD, [0, (CRATE - 0.008) / 2, BACK]),
  box(0.22, 0.014, 0.2, 0.004, '#e2ab74', [0, CRATE - 0.007, BACK]),
]);

/** Both paws on the counter, or the right one up. `out`: how far up from hanging down. */
function pose(out = 0) {
  const p = stance();
  p.arms.forward = [REST, out ? 0 : REST];
  p.arms.out = [0, out];
  if (out) p.head.tilt = 0.08;
  return p;
}

const onCrate = (figure) => {
  figure.position.set(0, CRATE, BACK);
  return group(crate(), figure);
};

/** Marks the arm and the head of a figure as pieces that keeper.js moves, and the feet, which walk elsewhere, as none. */
export function inPieces(figure) {
  for (const [name, part] of [['foot0', undefined], ['foot1', undefined], ['arm1', ARM], ['skull', HEAD]]) {
    figure.getObjectByName(name).userData.part = part;
  }
  return figure;
}

/** The shape for the ride: arm and head are pieces, the feet none. The arm hangs straight down, as keeper.js turns it. */
export function keeperShape(eyes = roundEyes) {
  const p = pose();
  p.arms.forward[1] = 0;
  const figure = shaped(keeper, p, 'apron', eyes);
  return onCrate(inPieces(figure));
}

/** In eight directions: `d` both paws on the counter, `w` and `v` waving, one way and the other. */
const frames = Object.fromEntries([['d', 0], ['w', UP - WAG], ['v', UP + WAG]].flatMap(([name, out]) =>
  Array.from({ length: 8 }, (_, i) => [`${name}${i}`, () => onCrate(turned(keeper, pose(out), 'apron', i / 8))])));

export default {
  name: 'booth-friend', set: 'common', outline: false, frames,
  shapes: { stand: () => keeperShape() },
  ride: { big: 0.6 },
};
