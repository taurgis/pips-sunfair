/**
 * @file The shapes of a climb: the lift, and the ramps between a valley and a top.
 */
import { LIFT_ROUND, RAIL, STATION, TAN28 } from './rules.js';

/** Length of the lift in the flat, for a top at this height. */
export const liftLength = (top) => (top - RAIL) / TAN28 + LIFT_ROUND;

/** Height of the rail `s` tiles after the start of the station, on the way up to `top`: one even slope, rounded at both ends. */
export function liftAt(s, top) {
  const u = s - STATION;
  const long = liftLength(top);
  if (u <= 0) return RAIL;
  if (u >= long) return top;
  if (u < LIFT_ROUND) return RAIL + TAN28 * u * u / (2 * LIFT_ROUND);
  if (u > long - LIFT_ROUND) return top - TAN28 * (long - u) * (long - u) / (2 * LIFT_ROUND);
  return RAIL + TAN28 * (u - LIFT_ROUND / 2);
}

/** 0 to 1 with a soft start and end and an even slope in between. */
export function ramp(t) {
  const f = 0.3;
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  if (t < f) return t * t / (2 * f * (1 - f));
  if (t > 1 - f) return 1 - (1 - t) * (1 - t) / (2 * f * (1 - f));
  return (t - f / 2) / (1 - f);
}
