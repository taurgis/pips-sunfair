/**
 * @file The track of the caterpillar train (docs/rides/caterpillar-train.md): an oval of two straight stretches and two
 * half rounds, 9.7 tiles along the middle line, with one low hump at the back and a station along the front. Pure
 * numbers in tiles from the middle of the ride, shared by the movement and by the model of the rails and platform.
 *
 * `s`: how far along the middle line, from the leftmost point, first towards the child, so that the train runs
 * counterclockwise seen from above. `d`: sideways from the middle line, outward is positive. Both rails lie at a fixed
 * `d`, so they are the same distance apart everywhere.
 */

const PI = Math.PI;

/** The half rounds: their radius, the middle of each, and where the whole oval lies (a little to the back, for the platform). */
export const RADIUS = 0.87;
const HALF_STRAIGHT = 1.06;
export const MIDDLE_Y = -0.14;

const QUARTER = (PI / 2) * RADIUS;
const HALF = PI * RADIUS;
const STRAIGHT = 2 * HALF_STRAIGHT;
/** The length of the middle line. */
export const LENGTH = 2 * STRAIGHT + 2 * HALF;
/** The end of the front half, which is the station. */
export const STATION_END = 2 * QUARTER + STRAIGHT;

/** Half the distance between the two rails. */
export const RAIL = 0.1;
/** The top of a rail above flat ground, and the radius of a wheel. */
export const RAIL_TOP = 0.09;
export const WHEEL = 0.05;

/** The hump: how high, its middle and half its length. It is at the back, clear of the station and the tunnel. */
const HUMP = 0.2;
const HUMP_AT = 8.6;
const HUMP_HALF = 1.0;

const wrap = (s) => ((s % LENGTH) + LENGTH) % LENGTH;

/** How high the track lies at `s`. */
export function lift(s) {
  const from = wrap(s - HUMP_AT + LENGTH / 2) - LENGTH / 2;
  if (Math.abs(from) >= HUMP_HALF) return 0;
  const c = Math.cos((PI / 2) * (from / HUMP_HALF));
  return HUMP * c * c;
}

/** How far something `span` long tips its nose down, 0 to 1 round, from the heights under its back and front. */
export const pitchOf = (back, front, span) => (Math.atan2(back - front, span) / (2 * PI) + 1) % 1;

/**
 * The place at `s`, `d` to the side, and the way it runs there, into `out`: x, y, heading (0 to 1 round; 0 looks
 * to +y, a quarter to +x), height of the track.
 * @param {number} s @param {number} [d] @param {number[]} [out]
 */
export function trackAt(s, d = 0, out = [0, 0, 0, 0]) {
  const t = wrap(s);
  const r = RADIUS + d;
  let x, y, dx, dy;
  if (t < QUARTER) {
    const a = t / RADIUS;
    x = -HALF_STRAIGHT - r * Math.cos(a);
    y = MIDDLE_Y + r * Math.sin(a);
    dx = Math.sin(a);
    dy = Math.cos(a);
  } else if (t < QUARTER + STRAIGHT) {
    x = -HALF_STRAIGHT + (t - QUARTER);
    y = MIDDLE_Y + r;
    dx = 1;
    dy = 0;
  } else if (t < QUARTER + STRAIGHT + HALF) {
    const a = (t - QUARTER - STRAIGHT) / RADIUS;
    x = HALF_STRAIGHT + r * Math.sin(a);
    y = MIDDLE_Y + r * Math.cos(a);
    dx = Math.cos(a);
    dy = -Math.sin(a);
  } else if (t < QUARTER + 2 * STRAIGHT + HALF) {
    x = HALF_STRAIGHT - (t - QUARTER - STRAIGHT - HALF);
    y = MIDDLE_Y - r;
    dx = -1;
    dy = 0;
  } else {
    const a = (t - QUARTER - 2 * STRAIGHT - HALF) / RADIUS;
    x = -HALF_STRAIGHT - r * Math.sin(a);
    y = MIDDLE_Y - r * Math.cos(a);
    dx = -Math.cos(a);
    dy = Math.sin(a);
  }
  out[0] = x;
  out[1] = y;
  out[2] = (((Math.atan2(dx, dy) / (2 * PI)) % 1) + 1) % 1;
  out[3] = lift(t);
  return out;
}
