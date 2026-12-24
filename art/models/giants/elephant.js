/**
 * @file The giant elephant (docs/rides/elephant.md). Asleep she lies on her belly under her cloud, four pictures of
 * slow breathing with a twitch of an ear. Awake she is a ride: the tower, the stairs, the slide and the fence are a
 * picture; she herself is drawn live from the shapes of her pieces, as shared/elephant/rig.js places them,
 * also while she gets up.
 */
import { both, group, lamp, ringRim, seat } from '../../kit/index.js';
import RIDE from '../../../src/shared/catalog/rides/elephant.js';
import { rig } from '../../../src/shared/elephant/rig.js';
import { asleep } from '../../../src/shared/elephant/wake.js';
import { BASKET, elephant } from '../../../src/render/rides/elephant.js';
import { AT } from '../../../src/shared/elephant/park.js';
import { lotOf } from '../../../src/render/rides/form.js';
import { around, booth } from '../rides/form.js';
import { bodyShape, legShape, tailShape } from './elephant-body.js';
import { eyesShape, earsShape, jawShape, skullShape, trunkShape } from './elephant-head.js';
import { bridgeShape, dropShape, saddleShape, sprayShape } from './elephant-saddle.js';
import { slide, tower } from './elephant-tower.js';

const legs = Object.fromEntries(['front', 'hind'].flatMap((which) => ['upper', 'lower', 'foot'].map((part) =>
  [`${which}${part[0].toUpperCase()}${part.slice(1)}`, () => legShape(which, part)])));

/** Every piece of her, by the name that the rig gives it. */
export const PIECES = {
  body: () => bodyShape(false),
  bodyLie: () => bodyShape(true),
  head: skullShape,
  eyesOpen: () => eyesShape('open'),
  eyesHalf: () => eyesShape('half'),
  eyesShut: () => eyesShape('shut'),
  jaw: jawShape,
  earLeft: () => earsShape(1),
  earRight: () => earsShape(-1),
  ...Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`trunk${i}`, () => trunkShape(i)])),
  ...legs,
  tail: tailShape,
  saddle: saddleShape,
  drop: dropShape,
  spray: sprayShape,
  bridge: bridgeShape,
};

const made = new Map();
/** A piece, built once and then copied. */
function piece(name) {
  if (!made.has(name)) made.set(name, PIECES[name]());
  return made.get(name).clone(true);
}

/** The elephant of one posture as one object, at her place in the lot. */
export function elephantOf(posture, x = AT.x, y = AT.y) {
  const placed = rig(posture).parts.map(({ shape, x: px, y: py, z, turn, pitch, roll }) => {
    const g = group(piece(shape));
    g.rotation.set(pitch, turn, roll, 'YXZ');
    g.position.set(px, py, z);
    return g;
  });
  const whole = group(...placed);
  whole.position.set(x, 0, y);
  return group(whole);
}

/** What never moves. `rimmed`: with the edge of the fence for a theme to hang a string from. */
const standing = () => {
  const { left, right, front } = lotOf(RIDE);
  /* The lanterns at the corners of the basket glow from here: what is drawn live gives no halo of its own. */
  const lights = both((s) => [BASKET.front, BASKET.back].map((z) => lamp(AT.x + BASKET.half * s, BASKET.floor + 1.04, AT.y + z, 0.6))).flat();
  const rings = [left + 0.6, right - 0.6].map((x) => ringRim(0.32, 0.36, 6, x, front - 0.1));
  return group(around(RIDE), booth(RIDE), tower(), slide(), ...rings, ...lights);
};

/** Where the fourteen sit, in the model. */
const seats = () => Array.from({ length: RIDE.seats }, (_, n) => {
  const [x, y, height, turn] = elephant.carry(n, 0, 0);
  return seat(x, height, y, turn, 'sit');
});

const sleeping = (i) => () => elephantOf(asleep(i));

export default [
  {
    name: 'elephant-asleep', set: 'elephant-asleep', sketch: true, casts: true, ride: { big: 9 },
    frames: { s0: sleeping(0), s1: sleeping(1), s2: sleeping(2), s3: sleeping(3) },
  },
  {
    /* `e` is the whole ride, for its shadow, its outline and its picture in a list; the park draws `stand`. */
    name: 'elephant', set: 'elephant-awake', casts: true, ride: { big: 6 },
    frames: {
      e: () => group(standing(), elephantOf({ saddle: 0 }), ...seats()),
      stand: () => group(standing()),
    },
    shapes: { e: () => standing() },
  },
  /* In the set of the sleeping giant: she is drawn from these shapes before her area opens, and the awake set then needs no second copy. */
  { name: 'elephant-parts', set: 'elephant-asleep', live: true, outline: false, ride: { big: 6 }, frames: {}, shapes: PIECES },
];
