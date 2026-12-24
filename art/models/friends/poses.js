/**
 * @file What a friend of Pip does behind a counter and on the path, in numbers only (the form is that of the visitors,
 * ../animals/form.js; docs/postures.md). Paws are at [to the side, height, ahead] from where the friend stands, and
 * render/crowd/friends.js puts what is handed over between them.
 */
import { stance } from '../animals/form.js';

/** The paws while something is held out over the counter, and while it is made ready. */
export const HOLD = Object.freeze({ aside: 0.045, up: 0.35, ahead: 0.215 });
export const READY = Object.freeze({ aside: 0.07, up: 0.315, ahead: 0.15 });

const paws = ({ aside, up, ahead }) => [[-aside, up, ahead], [aside, up, ahead]];

/** The two half way between `a` and `b`. */
function between(a, b) {
  const half = (x, y) => (x + y) / 2;
  const pose = stance();
  pose.lean = half(a.lean, b.lean);
  pose.twist = half(a.twist, b.twist);
  pose.head.nod = half(a.head.nod, b.head.nod);
  pose.paws = a.paws.map((p, i) => p.map((v, k) => half(v, b.paws[i][k])));
  return pose;
}

function held(at, lean, nod) {
  const pose = stance();
  pose.lean = lean;
  pose.head.nod = nod;
  pose.paws = paws(at);
  return pose;
}

/**
 * Serving, in the order it is seen: `r` ready, `d` bent down to what is sold, `s` scooping, `o` held out, and `rd` and
 * `ro` on the way between.
 */
export function serving() {
  const r = held(READY, 0.04, 0.02);
  const d = held({ aside: 0.055, up: 0.24, ahead: 0.13 }, 0.2, 0.22);
  const s = held({ aside: 0.055, up: 0.24, ahead: 0.13 }, 0.2, 0.26);
  s.paws[1] = [0.03, 0.29, 0.14];
  s.twist = 0.14;
  const o = held(HOLD, 0.12, -0.02);
  return { r, rd: between(r, d), d, s, ro: between(r, o), o };
}

/** Sweeping up, to the left (0) or the right (1), with both paws on the broom. */
export function sweep(k) {
  const pose = stance();
  pose.lean = 0.16;
  pose.head.nod = 0.18;
  pose.twist = k ? 0.22 : -0.22;
  const x = k ? 0.028 : -0.028;
  pose.paws = [[x - 0.028, 0.25, 0.12], [x + 0.028, 0.2, 0.15]];
  return pose;
}

/** A yawn: first one paw on its way to the mouth, then the head back and the eyes shut. */
export function yawn(k) {
  const pose = stance();
  pose.eyes = 'shut';
  pose.head.nod = k ? -0.3 : -0.1;
  pose.lean = k ? -0.07 : 0;
  pose.arms.forward = k ? [0.2, 2.3] : [0, 1.3];
  pose.arms.out = k ? [0.5, -0.25] : [0.2, -0.1];
  pose.ears.back = k ? [0.5, 0.5] : [0.2, 0.2];
  return pose;
}

export function wave(k) {
  const pose = stance();
  pose.head.tilt = 0.08;
  pose.arms.forward = [0, 0.25];
  pose.arms.out = [0.05, k ? 2.75 : 2.15];
  return pose;
}

export function look(k) {
  const pose = stance();
  pose.head.turn = k ? -0.34 : 0.34;
  pose.head.nod = -0.06;
  return pose;
}

/**
 * How the animals without a walk of their own go: `reach` how far a foot goes to the front and back, `lift` how high,
 * `roll` the waddle. A penguin waddles, a mole shuffles. Rabbit and duck walk as visitors do (../animals/walks.js).
 */
export const GAITS = Object.freeze({
  hedgehog: { reach: 0.04, lift: 0.016, roll: 0.07 },
  penguin: { reach: 0.028, lift: 0.018, roll: 0.15 },
  mouse: { reach: 0.042, lift: 0.024, roll: 0.035 },
  mole: { reach: 0.032, lift: 0.01, roll: 0.09 },
});

/** The ground that one round of a gait covers, in tiles: the foot that stands stays where it is. */
export const strideOf = (animal) => GAITS[animal].reach * 4;

/** A foot `p` of a round on: ahead -1 to 1 and how high 0 to 1. It stands for one half and swings for the other. */
function step(p) {
  const k = ((p % 1) + 1) % 1;
  return k < 0.5 ? [1 - k * 4, 0] : [(k - 0.5) * 4 - 1, Math.sin((k - 0.5) * 2 * Math.PI)];
}

/** Walking, `p` of one round. */
export function walk(animal, p) {
  const gait = GAITS[animal];
  const pose = stance();
  [0, 1].forEach((i) => {
    const [ahead, up] = step(p + i * 0.5);
    pose.feet.ahead[i] = ahead * gait.reach;
    pose.feet.up[i] = up * gait.lift;
    pose.arms.forward[1 - i] = ahead * 0.45;
  });
  // the body rocks over the foot that stands
  const rock = Math.sin(p * Math.PI * 2);
  pose.roll = rock * gait.roll;
  pose.x = -rock * gait.roll * 0.08;
  pose.y = -0.004 + Math.abs(Math.cos(p * Math.PI * 2)) * 0.008;
  pose.lean = 0.05;
  pose.tail.wag = rock * 0.25;
  return pose;
}
