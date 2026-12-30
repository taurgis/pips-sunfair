/**
 * @file The table of docs/rides/coaster.md, held against a finished track. A track that breaks any line of it
 * is never given back. Gives the names of the lines that are broken.
 */
import { atan, length, radians, whole } from './maths.js';
import { crossings, peaks } from './heights.js';
import { shedFree } from './hill.js';
import { curvature } from './ride.js';
import { longSpans, supportsOf } from './supports.js';
import {
  APART, BRAKE, HIGH, LIFT_ROUND, NEAR, RADIUS_HIGH, RADIUS_LOW, RAIL, ROLL_MAX, STATION, TAN40,
} from './rules.js';

const LIFT_LEAST = 0.4877; // 26 degrees
const LIFT_MOST = 0.5774; // 30 degrees

function slopeFaults(track, faults) {
  const { n, step, x, y, h, lift } = track;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const s = i * step;
    const slope = (h[j] - h[i]) / (length(x[j] - x[i], y[j] - y[i]) || 1);
    if (Math.abs(slope) > TAN40) faults.add('steep');
    const even = s > lift.from + LIFT_ROUND + 0.8 && s < lift.to - LIFT_ROUND - 0.8;
    if (even && (slope < LIFT_MOST && slope > LIFT_LEAST) === false) faults.add('lift');
    if (s > STATION && s < lift.to - 0.5 && slope < -0.01) faults.add('lift');
  }
}

/** The station is level and straight along x, and the last tiles before it are level. */
function endFaults(track, faults, dips) {
  const { n, step, y, h } = track;
  const long = n * step;
  for (let i = 0; i < n; i++) {
    const s = i * step;
    // the hill of a boat is part of the station: as straight and as level
    if (s <= STATION + (track.shed ?? 0) - 0.5 && (Math.abs(h[i] - RAIL) > 0.02 || Math.abs(y[i] - y[0]) > 0.02)) faults.add('station');
    if (s >= long - BRAKE && Math.abs(h[i] - RAIL) > 0.02) faults.add('brakes');
    if (h[i] < RAIL - 0.02 && !dips.some(([from, to]) => s > from && s < to)) faults.add('ground');
  }
}

/**
 * @param {import('../../contracts.js').Track} track
 * @param {ReturnType<import('./field.js').makeField>} field
 */
export const faultsOf = (track, field) => whole(faultsSteps(track, field));

/**
 * The same in small steps, for a track that is planned while a finger waits. `first`: only the first that is found,
 * which is all that a try needs to know; `posts` false: what holds it up is looked at later, with its pieces in it.
 * @param {import('../../contracts.js').Track} track
 * @param {ReturnType<import('./field.js').makeField>} field
 *   `dips`: stretches, in tiles, where the way may be lower than the station: down to the water of a splash.
 * @param {{ first?: boolean, posts?: boolean, dips?: number[][] }} [how]
 * @returns {Generator<void, string[]>}
 * @yields {void}
 */
export function* faultsSteps(track, field, { first: one = false, posts = true, dips = [] } = {}) {
  const faults = new Set();
  const enough = () => one && faults.size > 0;
  const { n, step, x, y, h, bank } = track;
  slopeFaults(track, faults);
  endFaults(track, faults, dips);
  if (!shedFree(track, field)) faults.add('shed');
  if (enough()) return [...faults];
  yield;
  const bend = curvature(x, y);
  const roll = radians(ROLL_MAX) * step;
  for (let i = 0; i < n; i++) {
    if (i % 64 === 63) yield;
    const radius = h[i] > HIGH ? RADIUS_HIGH : RADIUS_LOW;
    if (Math.abs(bend[i]) > 1 / radius) faults.add('bend');
    if (Math.abs(bank[i]) > TAN40 + 1e-6) faults.add('bank');
    if (Math.abs(atan(bank[(i + 1) % n]) - atan(bank[i])) > roll) faults.add('roll');
    if (!field.clear(x[i], y[i], h[i] + 0.01)) faults.add('room');
    if (enough()) return [...faults];
  }
  yield;
  const crossed = crossings(x, y);
  yield;
  for (const [i, j] of crossed) {
    if (length(x[i] - x[j], y[i] - y[j]) < NEAR && Math.abs(h[i] - h[j]) < APART) faults.add('crossing');
  }
  if (enough()) return [...faults];
  const first = Math.ceil(track.lift.to / step);
  const tops = peaks(h, first, n - 1);
  let last = track.top;
  for (const i of tops) {
    if (h[i] > last - 0.05) faults.add('hills');
    last = h[i];
  }
  if (track.stalls) faults.add('stalls');
  yield;
  if (posts && !faults.size && longSpans(track, supportsOf(track, field), field).length) faults.add('supports');
  return [...faults];
}
