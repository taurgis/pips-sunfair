/** @file The giant elephant: asleep it breathes, awake it gets up, blinks, plays and carries six. */
import { group, seat, turns } from '../../kit/index.js';
import { elephantBody } from './elephant-body.js';
import { POSES } from './elephant-poses.js';
import { TURN } from './giant.js';

const SCALE = 3;
const SEATS = [
  [-0.22, 1.56, -0.42],
  [0.22, 1.56, -0.42],
  [-0.27, 1.57, -0.12],
  [0.27, 1.57, -0.12],
  [0, 1.61, -0.26],
  [0, 1.57, 0.06],
];

/** A pose, scaled and turned as all giants are; with seats when somebody rides. */
function show(pose, ridden = false) {
  const inner = group(elephantBody(pose));
  inner.scale.setScalar(SCALE);
  inner.rotation.y = TURN;
  const riders = group(...(ridden ? SEATS.map((p) => seat(p[0] * SCALE, p[1] * SCALE, p[2] * SCALE, 0, 'sit')) : []));
  riders.rotation.y = TURN;
  return group(inner, riders);
}

/** The ride: it sways and breathes, p from 0 to 1. */
function riding(p) {
  const c = -0.9 + 1.8 * p;
  return show({ breath: 0.5 + c * 0.4, ear: 0.3 + c * 0.3, sway: c * 0.16, droop: c * 0.08 }, true);
}

const named = (names) => Object.fromEntries(names.map((name) => [name, () => show(POSES[name])]));

export default [
  { name: 'elephant-asleep', set: 'elephant-asleep', sketch: true, casts: true, ride: { big: 9 }, frames: named(['s0', 's1', 's2', 's3']) },
  {
    name: 'elephant',
    ride: { big: 9 },
    set: 'elephant-awake',
    sketch: true,
    casts: true,
    frames: { e: () => show(), ...turns(4, riding), ...named(['w0', 'w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'b', 'i1', 'i2', 'i3']) },
  },
];
