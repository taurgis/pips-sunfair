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
