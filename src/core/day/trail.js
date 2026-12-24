/**
 * @file Where somebody is, kept as keys: a tick and a place. Between two keys the body moves evenly,
 * before the first and after the last it stands. A leg is one of these with what it is for.
 */
import { STEP } from './constants.js';
import { xOf, yOf } from './cells.js';

/** @returns a body without any leg. */
export const newBody = () => ({ legs: [], moods: [] });

/** Ends the last leg at tick t and begins one that starts where the body stands. */
export function begin(body, kind, t, more = {}) {
  const last = body.legs[body.legs.length - 1];
  const keys = [];
  if (last) {
    last.to = t;
    const n = last.keys.length;
    if (last.cells && t >= last.cellsAt) {
      const c = last.cells[Math.min(t - last.from, last.cells.length - 1)];
      keys.push(t, xOf(c), yOf(c));
    } else if (n) keys.push(t, last.keys[n - 2], last.keys[n - 1]);
  }
  const leg = { kind, from: t, to: t, keys, ...more };
  body.legs.push(leg);
  return leg;
}

/** The body is at (x, y) at tick t. A body that stood still until then starts moving one tick before. */
export function key(leg, t, x, y) {
  const keys = leg.keys;
  const n = keys.length;
  if (n) {
    const at = keys[n - 3];
    if (at === t) {
      keys[n - 2] = x;
      keys[n - 1] = y;
      return;
    }
    if (at < t - 1) keys.push(t - 1, keys[n - 2], keys[n - 1]);
  }
  keys.push(t, x, y);
}

/** Forgets every key after tick t. */
export function forget(leg, t) {
  const keys = leg.keys;
  let n = keys.length;
  while (n && keys[n - 3] > t) n -= 3;
  keys.length = n;
}

/** Where a leg has the body at a whole tick. */
export function spotAt(leg, t, out) {
  const keys = leg.keys;
  let i = keys.length - 3;
  while (i > 0 && keys[i] > t) i -= 3;
  const j = i + 3;
  if (j >= keys.length || t <= keys[i]) {
    out.x = keys[i + 1];
    out.y = keys[i + 2];
    return out;
  }
  const k = (t - keys[i]) / (keys[j] - keys[i]);
  out.x = keys[i + 1] + (keys[j + 1] - keys[i + 1]) * k;
  out.y = keys[i + 2] + (keys[j + 2] - keys[i + 2]) * k;
  return out;
}

/** The place of every tick along a way of straight bits, no step longer than `STEP`. The first is left out. */
export function stepsAlong(points) {
  const out = [];
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1];
    const [bx, by] = points[i];
    const length = Math.sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay));
    if (length < 0.001) continue;
    const count = Math.ceil(length / STEP - 0.001);
    for (let k = 1; k <= count; k++) out.push(k === count ? [bx, by] : [ax + ((bx - ax) * k) / count, ay + ((by - ay) * k) / count]);
  }
  return out;
}
