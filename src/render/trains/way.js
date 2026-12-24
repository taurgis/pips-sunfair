/**
 * @file Where the parts of a train lie on its line (core/train/): each axle with its middle on the line, turned along
 * it, so that its two wheels are on the two rails in every bend, and each unit between its own axles. Pure numbers.
 */
import { CAR, CARS, ENGINE, pointAt } from '../../core/train/index.js';
import { TRAIN } from './numbers.js';

const TAU = Math.PI * 2;
/** The top of the rails above the ground: the wheels roll on it, and the models count their heights from it. */
export const RAIL = 0.07;
/** How high the floor of a platform lies above the ground. */
export const DECK = 0.16;

/** The turn of a part that looks along [dx, dy]: 0 looks to +y, a quarter to +x. */
export const turnOf = (dx, dy) => (Math.atan2(dx, dy) / TAU + 1) % 1;

/** How far behind the front of the train the middle of each unit is: the kettle and the three baskets. */
export const BEHIND = Object.freeze([ENGINE / 2, ...Array.from({ length: CARS }, (_, n) => ENGINE + CAR * n + CAR / 2)]);

/** The axles of a unit, ahead of its middle: first the two that carry it, then the small ones of the kettle. */
export const AXLES = Object.freeze([
  Object.freeze([...TRAIN.engine.big, ...TRAIN.engine.small]),
  Object.freeze([...TRAIN.basket.axles]),
]);

const BACK = { x: 0, y: 0 };
const AHEAD = { x: 0, y: 0 };

/** The point of the line at `s` and the way the line runs there, up the line. Writes into `out`. */
export function onLine(line, s, out) {
  pointAt(line, s - 0.06, BACK);
  pointAt(line, s + 0.06, AHEAD);
  const dx = AHEAD.x - BACK.x;
  const dy = AHEAD.y - BACK.y;
  const long = Math.sqrt(dx * dx + dy * dy) || 1;
  pointAt(line, s, out);
  out.dx = dx / long;
  out.dy = dy / long;
  return out;
}

const ONE = { x: 0, y: 0, dx: 1, dy: 0 };
const TWO = { x: 0, y: 0, dx: 1, dy: 0 };

/**
 * A unit of a train whose front is at `head`: its middle between its two carrying axles, so that it follows its own
 * wheels round a bend, and the way it looks. Writes into `out`.
 * @param {number} n 0 the kettle, 1 to 3 the baskets
 */
export function unitAt(line, head, n, out) {
  const s = head - BEHIND[n];
  const [front, back] = AXLES[n ? 1 : 0];
  onLine(line, s + front, ONE);
  onLine(line, s + back, TWO);
  const dx = ONE.x - TWO.x;
  const dy = ONE.y - TWO.y;
  const long = Math.sqrt(dx * dx + dy * dy) || 1;
  out.x = (ONE.x + TWO.x) / 2;
  out.y = (ONE.y + TWO.y) / 2;
  out.dx = dx / long;
  out.dy = dy / long;
  out.s = s;
  return out;
}

/** The place [across, ahead] of a unit in the park. `across` counts to the left of the way it looks. */
export function place(unit, across, ahead, out) {
  out.x = unit.x + unit.dx * ahead + unit.dy * across;
  out.y = unit.y + unit.dy * ahead - unit.dx * across;
  return out;
}

/** How far a wheel of radius `r` has turned when the train has gone `far` tiles, in turns from 0 to 1. */
export const rolled = (far, r) => {
  const turns = far / (TAU * r);
  return turns - Math.floor(turns);
};
