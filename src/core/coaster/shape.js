/**
 * @file The measures of the coaster that its models, its track and its show all keep to (docs/rides/coaster.md).
 * In tiles. A car stands with its origin on the middle line of the track, at the height of the middle of the rails.
 */
import { CAR_GAP, HEAD } from './rules.js';
import { TAU } from './maths.js';
import { BESIDE } from '../../shared/seats.js';

/** The rails: this far to each side of the middle line, and this thick. */
export const GAUGE = 0.15;
export const RAIL_HALF = 0.025;
/** The spine lies this far under the rails, and is this thick. */
export const SPINE_UNDER = 0.13;
export const SPINE_HALF = 0.04;

/**
 * A car. `seat`: where the floor of each of the two riders is (`aside` to each side, `up` over the middle of the
 * rails, `ahead` of the middle of the car). `axle`: the wheels are this far before and behind the middle.
 */
export const CAR = Object.freeze({
  half: 0.37,
  long: 0.54,
  seat: Object.freeze({ aside: BESIDE / 2, up: 0.14, ahead: -0.03 }),
  axle: 0.18,
  wheel: 0.052,
});

/**
 * The station, in tiles from the middle of its lot: x along the rail, y across it (positive: the front, towards
 * who waits), heights over the ground. A small step leads from `PLATFORM` to the floor of a car.
 */
export const STATION = Object.freeze({
  platform: 1.5,
  /** Where a platform begins, at both sides of the rail: clear of the cars. */
  edge: 0.385,
  /** The front platform ends here, the back one at minus `back`. */
  front: 0.64,
  back: 0.72,
  /** There the back platform reaches further back, for who works the ride: its middle along x for trains to +x, half as wide. */
  bay: Object.freeze({ x: 1.45, half: 0.25, back: 0.87 }),
  /** The middle of the walk on the front platform. */
  walk: 0.6,
  /** The stairs, in front of that platform: the middle of the treads, and of who walks on them. */
  tread: 0.75,
  climb: 0.72,
  rail: 0.99,
  /**
   * Up from the door to the platform, and down to the exit: x at the ground and at the top. Short and steep: who
   * walks along the platform over them does not meet who is on them.
   */
  up: Object.freeze({ ground: 1.8, top: 0.85 }),
  down: Object.freeze({ top: -0.8, ground: -1.75 }),
  steps: 10,
  /** The posts of the gates stand here, and a gate reaches this far over its row. */
  gate: Object.freeze({ at: 0.41, long: 0.54, height: 0.17 }),
  /** The eaves of the roof. */
  eaves: 2.82,
});

/** Where car `i` stands in a station whose trains go to +x (`dir` 1) or to -x, along x from the middle of the lot. */
export const rowAt = (i, dir) => dir * (HEAD - 2 - i * CAR_GAP);

/**
 * The track `s` tiles from the start of the station into `out`: x, y, height, how far it leans (its tangent).
 * The same as `pointAt` of the rules, without making anything new.
 * @param {import('../../contracts.js').Track} track
 * @param {number[]} out
 */
export function placeAt(track, s, out) {
  const { n, step, x, y, h, bank } = track;
  const at = s / step - n * Math.floor(s / step / n);
  const i = Math.floor(at) % n;
  const j = (i + 1) % n;
  const f = at - Math.floor(at);
  out[0] = x[i] + (x[j] - x[i]) * f;
  out[1] = y[i] + (y[j] - y[i]) * f;
  out[2] = h[i] + (h[j] - h[i]) * f;
  out[3] = bank[i] + (bank[j] - bank[i]) * f;
  return out;
}

/**
 * The same with the way that the rails look there: x, y, height, turn (0 looks to +y), pitch (up above 0) and roll, in
 * radians. Only for a track with pieces, whose rails may stand upright or hang upside down.
 */
export function poseAt(track, s, out) {
  const { n, step, x, y, h, frames } = track;
  const at = s / step - n * Math.floor(s / step / n);
  const i = Math.floor(at) % n;
  const j = (i + 1) % n;
  const f = at - Math.floor(at);
  out[0] = x[i] + (x[j] - x[i]) * f;
  out[1] = y[i] + (y[j] - y[i]) * f;
  out[2] = h[i] + (h[j] - h[i]) * f;
  out[3] = mixed(frames.turn[i], frames.turn[j], f);
  out[4] = mixed(frames.pitch[i], frames.pitch[j], f);
  out[5] = mixed(frames.roll[i], frames.roll[j], f);
  return out;
}

/** Between two angles, the short way round: after a looping the count begins anew. */
function mixed(a, b, f) {
  let by = b - a;
  if (by > 3.2 || by < -3.2) by -= TAU * Math.floor(by / TAU + 0.5);
  return a + by * f;
}
