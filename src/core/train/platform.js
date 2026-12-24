/**
 * @file A stop seen from its platform, and who is on it. `l` runs along the rails from where the platform begins,
 * `w` from its edge by the train. Somebody on a platform moves along a list of [tick, x, y], one step a tick, and
 * is only let on when that keeps clear of everybody else there.
 */
import { N } from '../../shared/iso.js';
import { BENCH, DIR, PLATFORM, SEATS } from './constants.js';

/**
 * Where on the platform: who gets off walks, who waits stands, who comes in walks. Nobody comes nearer than 0.25
 * to the far edge, or to the far end: somebody may stand right behind it, at the back of a stall.
 */
export const LANE = 0.15;
const ROW = 0.45;
const BACK = 0.75;
/** Where somebody steps through the side of a basket, and where each basket has its door and its middle. */
const DOOR = -0.15;
const DOORS = [3.4, 2.2, 1];
const MIDDLES = [3.8, 2.6, 1.4];
/** Nobody comes nearer than this to somebody else; a body is 0.30. */
const CLEAR = 0.297;
/** The largest step of one tick. */
const STEP = 0.5;

/** A place in the row for each seat: the front of the train first, none nearer than a body. */
const slotOf = (seat) => PLATFORM - 0.25 - (seat * (PLATFORM - 0.7)) / (SEATS - 1);
/** A seat is the train's, so seen from a platform it lies on the other side of the basket when the platform does. */
const chairOf = (seat, side) => [MIDDLES[seat >> 2] + BENCH[seat & 3][1], -0.5 - side * BENCH[seat & 3][0]];

/** @typedef {[number, number, number][]} Way tick, x, y */

/**
 * @param {import('./read.js').Halt} stop
 * `end`: the gate is past the far end of the platform. `edge`: how far along the platform somebody steps on or off it.
 */
export function frameOf(stop) {
  const [a, b] = DIR[stop.dir];
  const [u, v] = DIR[(stop.dir + stop.side * 2 + 8) % 8];
  const ox = (stop.rails[0] % N) + 0.5 - a * 0.5 + u * 0.5;
  const oy = Math.floor(stop.rails[0] / N) + 0.5 - b * 0.5 + v * 0.5;
  /** @returns {[number, number]} */
  const at = (l, w) => [ox + a * l + u * w, oy + b * l + v * w];
  const end = ((stop.gate % N) + 0.5 - ox) * a + (Math.floor(stop.gate / N) + 0.5 - oy) * b > PLATFORM / 2;
  return { at, end, edge: end ? PLATFORM - 0.25 : 0.25, side: stop.side };
}

/** One point a tick from tick `t` along straight bits. @param {number} t @param {[number, number][]} points @returns {Way} */
export function along(t, points) {
  const way = /** @type {Way} */ ([[t, points[0][0], points[0][1]]]);
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1];
    const [bx, by] = points[i];
    const count = Math.max(1, Math.ceil(Math.sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay)) / STEP - 0.001));
    for (let k = 1; k <= count; k++) way.push([++t, ax + ((bx - ax) * k) / count, ay + ((by - ay) * k) / count]);
  }
  return way;
}

/**
 * From the path to the row, there waiting, and from tick `s` into the seat. Null when they are not in the row by then.
 * @param {ReturnType<typeof frameOf>} frame
 * @param {[number, number]} from where they step off the path, at tick `t`
 * @returns {Way|null}
 */
function boarding(frame, seat, from, t, s) {
  const toRow = rowing(frame, seat, from, t);
  return toRow[toRow.length - 1][0] > s ? null : toRow.concat(seating(frame, seat, s));
}

/** From the path, at tick `t`, to the place in the row where this seat is waited for. @returns {Way} */
export const rowing = ({ at, edge }, seat, from, t) => along(t, [from, at(edge, BACK), at(slotOf(seat), BACK), at(slotOf(seat), ROW)]);

/** From the row into the seat, from tick `s` on. */
export function seating({ at, side }, seat, s) {
  const slot = slotOf(seat);
  const door = DOORS[seat >> 2];
  const [l, w] = chairOf(seat, side);
  return along(s, [at(slot, ROW), at(slot, LANE), at(door, LANE), at(door, DOOR), at(l, w)]);
}

/** How many ticks it takes from the row to the seat. */
export const boardTicks = (frame, seat) => {
  const way = boarding(frame, seat, frame.at(frame.edge, ROW), 0, 100);
  return way[way.length - 1][0] - 100;
};

/**
 * From the seat to the path, standing up at tick `t`. `clear`: the tick at which they are away from the basket.
 * `edge`: the last tick at the end of the platform before the step onto the path at `to`: when they are there, or
 * `dep` when that is later, for somebody who waits there until the path is free.
 * @param {ReturnType<typeof frameOf>} frame @param {[number, number]} to
 */
export function leaving(frame, seat, to, t, dep = 0) {
  const { at, edge, side } = frame;
  const door = DOORS[seat >> 2];
  const [l, w] = chairOf(seat, side);
  const out = along(t, [at(l, w), at(door, DOOR), at(door, LANE), at(edge, LANE)]);
  const last = Math.max(out[out.length - 1][0], dep);
  if (last > out[out.length - 1][0]) out.push([last, ...at(edge, LANE)]);
  const clear = along(t, [at(l, w), at(door, DOOR), at(door, LANE)]).length - 1;
  return { way: out.concat(along(last, [at(edge, LANE), to]).slice(1)), edge: last, clear: t + clear };
}

/** A way, with the box round all its points and how far it has been looked along. */
function boxed(way) {
  const one = { way, k: 0, x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  for (const [, x, y] of way) {
    one.x0 = Math.min(one.x0, x);
    one.x1 = Math.max(one.x1, x);
    one.y0 = Math.min(one.y0, y);
    one.y1 = Math.max(one.y1, y);
  }
  return one;
}

/** Where somebody on a way is at tick `t`, which only goes up between two calls; writes into `out`. */
function spot(one, t, out) {
  const { way } = one;
  while (one.k < way.length - 1 && way[one.k + 1][0] <= t) one.k++;
  const a = way[one.k];
  const b = way[one.k + 1];
  const f = b && t > a[0] ? (t - a[0]) / (b[0] - a[0]) : 0;
  out[0] = f ? a[1] + (b[1] - a[1]) * f : a[1];
  out[1] = f ? a[2] + (b[2] - a[2]) * f : a[2];
}

const ONE = [0, 0];
const TWO = [0, 0];

/** Do two come nearer than a body while both are on their way? */
function meets(one, other) {
  const last = Math.min(one.way[one.way.length - 1][0], other.way[other.way.length - 1][0]);
  let t = Math.max(one.way[0][0], other.way[0][0]);
  if (t > last) return false;
  // Who never comes near the other's part of a platform need not be looked at tick by tick.
  if (one.x0 - other.x1 >= CLEAR || other.x0 - one.x1 >= CLEAR || one.y0 - other.y1 >= CLEAR || other.y0 - one.y1 >= CLEAR) return false;
  one.k = 0;
  other.k = 0;
  for (; t <= last; t += 0.25) {
    spot(one, t, ONE);
    spot(other, t, TWO);
    if ((ONE[0] - TWO[0]) * (ONE[0] - TWO[0]) + (ONE[1] - TWO[1]) * (ONE[1] - TWO[1]) < CLEAR * CLEAR) return true;
  }
  return false;
}

/** Everybody who is, or will be, on a platform. */
export function createPlatforms() {
  /** @type {ReturnType<typeof boxed>[]} */
  const all = [];
  return {
    /** Does somebody who moves like this keep clear of everybody? @param {Way} way */
    fits(way) {
      const one = boxed(way);
      return all.every((other) => !meets(one, other));
    },
    /** @param {Way} way @returns {() => void} takes them off again */
    add(way) {
      const one = boxed(way);
      all.push(one);
      return () => {
        const i = all.indexOf(one);
        if (i >= 0) all.splice(i, 1);
      };
    },
  };
}
