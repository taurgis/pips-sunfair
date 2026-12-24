/**
 * @file How far the feet of a rider have gone, and whether they get on at all: from the places that the ride's own
 * show gives, so that a step follows the ground at whatever pace a ride walks them, and who waits stands.
 */

import { movingOf } from '../rides/form.js';

/** @typedef {import('../../contracts/picture.js').RideShow} RideShow */

/** Ticks between two places that are measured, and how far ahead tells whether somebody moves. */
const STEP = 0.5;
const AHEAD = 0.05;
/**
 * Ticks before and after a round in which somebody can still be on their way. The way off is measured from the end of
 * the round, not through the whole ride: a sun that is dragged to any moment has little to measure then.
 */
const EARLY = 4;
const LATE = 24;
/** Less than this between now and a moment later is standing. */
const STILL = 0.002;

export function createFeet() {
  /** number of the walk → the ground covered by every sample, filled as far as it was asked */
  const walks = new Map();
  /** number of the seat → whether they are on their feet as the ride comes to rest, so that one walk goes through it */
  const through = new Map();

  const rider = (look, seat, round, t, nth, calm) => /** @type {NonNullable<RideShow['rider']>} */ (look.rider)(seat, round, t, nth, calm);

  function walkOf(look, seat, round, nth, calm, off) {
    const key = (nth * 64 + seat) * 4 + (off ? 2 : 0) + (calm ? 1 : 0);
    let walk = walks.get(key);
    if (walk) return walk;
    const base = off ? movingOf(round)[1] : round.from - EARLY;
    const at = rider(look, seat, round, base, nth, calm);
    walk = { base, sum: new Float32Array(Math.ceil((round.to + LATE - base) / STEP) + 1), upto: 0, x: at[0], y: at[1], height: at[2], on: at[4] };
    walks.set(key, walk);
    return walk;
  }

  /** Measures on up to sample `last`. Only what is walked counts, not what a seat carries somebody. */
  function measure(walk, last, look, seat, round, nth, calm) {
    while (walk.upto < last) {
      const k = ++walk.upto;
      // By number, not taken apart into names: that would make something new for every sample.
      const at = rider(look, seat, round, walk.base + k * STEP, nth, calm);
      const x = at[0];
      const y = at[1];
      const height = at[2];
      const on = at[4];
      walk.sum[k] = walk.sum[k - 1] + (on || walk.on ? Math.hypot(x - walk.x, y - walk.y, height - walk.height) : 0);
      walk.x = x;
      walk.y = y;
      walk.height = height;
      walk.on = on;
    }
  }

  /** Whether the way at `t` is measured by itself from the end of the ride. */
  function off(look, seat, round, t, nth, calm) {
    const end = movingOf(round)[1];
    if (t < end) return false;
    const key = (nth * 64 + seat) * 2 + (calm ? 1 : 0);
    let on = through.get(key);
    if (on === undefined) through.set(key, on = Boolean(rider(look, seat, round, end, nth, calm)[4]));
    return !on;
  }

  return {
    /** The ground that the feet of seat `seat` of this round have covered by `t`, in tiles. */
    far(look, seat, round, t, nth, calm) {
      const walk = walkOf(look, seat, round, nth, calm, off(look, seat, round, t, nth, calm));
      const end = walk.sum.length - 1;
      const s = Math.max(0, Math.min(end, (t - walk.base) / STEP));
      const i = Math.min(end - 1, Math.floor(s));
      measure(walk, i + 1, look, seat, round, nth, calm);
      return walk.sum[i] + (walk.sum[i + 1] - walk.sum[i]) * (s - i);
    },
    /** Whether somebody who is at x, y, height at `t` gets on from there. */
    moves(look, seat, round, t, nth, calm, x, y, height) {
      const next = rider(look, seat, round, t + AHEAD, nth, calm);
      return Math.hypot(next[0] - x, next[1] - y, next[2] - height) > STILL;
    },
  };
}
