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
export function boarding(frame, seat, from, t, s) {
  const { at, edge, side } = frame;
  const slot = slotOf(seat);
  const door = DOORS[seat >> 2];
  const [l, w] = chairOf(seat, side);
  const toRow = along(t, [from, at(edge, BACK), at(slot, BACK), at(slot, ROW)]);
  if (toRow[toRow.length - 1][0] > s) return null;
  return toRow.concat(along(s, [at(slot, ROW), at(slot, LANE), at(door, LANE), at(door, DOOR), at(l, w)]));
}

/** How many ticks it takes from the row to the seat. */
export const boardTicks = (frame, seat) => {
  const way = boarding(frame, seat, frame.at(frame.edge, ROW), 0, 100);
  return way[way.length - 1][0] - 100;
};

/**
 * From the seat to the path, standing up at tick `t`. `clear`: the tick at which they are away from the basket.
 * `edge`: the tick at which they are at the end of the platform, the last one before the step onto the path at `to`.
 * @param {ReturnType<typeof frameOf>} frame @param {[number, number]} to
 */
export function leaving(frame, seat, to, t) {
  const { at, edge, side } = frame;
  const door = DOORS[seat >> 2];
  const [l, w] = chairOf(seat, side);
  const out = along(t, [at(l, w), at(door, DOOR), at(door, LANE), at(edge, LANE)]);
  const last = out[out.length - 1][0];
  const clear = along(t, [at(l, w), at(door, DOOR), at(door, LANE)]).length - 1;
  return { way: out.concat(along(last, [at(edge, LANE), to]).slice(1)), edge: last, clear: t + clear };
}

/** Where somebody on a way is at tick `t`; before and after it they stand. Writes into `out`. */
function spot(way, t, out) {
  let low = 0;
  let high = way.length - 1;
  while (low < high) {
    const middle = (low + high + 1) >> 1;
    if (way[middle][0] <= t) low = middle;
    else high = middle - 1;
  }
  const a = way[low];
  const b = way[low + 1];
  const f = b && t > a[0] ? (t - a[0]) / (b[0] - a[0]) : 0;
  out[0] = f ? a[1] + (b[1] - a[1]) * f : a[1];
  out[1] = f ? a[2] + (b[2] - a[2]) * f : a[2];
}

const ONE = [0, 0];
const TWO = [0, 0];

/** Everybody who is, or will be, on a platform. */
export function createPlatforms() {
  /** @type {{ way: Way }[]} */
  const all = [];
  const meets = (way, other) => {
    const [a, b] = [way[0], way[way.length - 1]];
    const [c, d] = [other[0], other[other.length - 1]];
    const last = Math.min(b[0], d[0]);
    let t = Math.max(a[0], c[0]);
    // Two platforms far apart need not be looked at tick by tick.
    if (t > last || Math.abs(a[1] - c[1]) > 8 || Math.abs(a[2] - c[2]) > 8) return false;
    for (; t <= last; t += 0.25) {
      spot(way, t, ONE);
      spot(other, t, TWO);
      if ((ONE[0] - TWO[0]) * (ONE[0] - TWO[0]) + (ONE[1] - TWO[1]) * (ONE[1] - TWO[1]) < CLEAR * CLEAR) return true;
    }
    return false;
  };
  return {
    /** Does somebody who moves like this keep clear of everybody? @param {Way} way */
    fits: (way) => all.every((other) => !meets(way, other.way)),
    /** @param {Way} way @returns {() => void} takes them off again */
    add(way) {
      const one = { way };
      all.push(one);
      return () => {
        const i = all.indexOf(one);
        if (i >= 0) all.splice(i, 1);
      };
    },
  };
}
