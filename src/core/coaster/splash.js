/**
 * @file The splash (docs/loops.md): a stretch where the rails come down to a pond and go through its water, so that it
 * sprays to both sides. Only over water that was drawn and that no boat sails on: for a boat such rails are bank.
 *
 * The heights of a track are laid as if there were no splash. Then the way is brought to the height of a valley round
 * where one comes, and drawn down from there to the water: the rest of the ride stays as it was. What it throws up is
 * drawn in render/sky/spray.js.
 */
import { clamp } from './maths.js';
import { RAIL_WIDE, SIZE, STATION } from './rules.js';

/**
 * `long`: tiles of the level stretch. `low`: its rails, over the grass; the water lies 0.15 under the grass. `skim`:
 * rails lower than this have water under them. `run`: tiles in which the way comes down to the water, and up again.
 */
export const SPLASH = { long: 1.5, low: 0.125, skim: 0.4, run: 3.2 };

const FLAT = 0.5; // it is as low as it gets this much before and after its stretch
/** How far before and after its stretch a splash has the way to itself. */
export const BESIDE = FLAT + SPLASH.run;
const VALLEY = 1.625; // the height from which it goes down to the water
const EASE = 4; // tiles in which what was there before goes over into that height
const WET = 1.4; // and there has to be water this far before and after it
const EVERY = 0.5;
const AROUND = [[-RAIL_WIDE, -RAIL_WIDE], [RAIL_WIDE, -RAIL_WIDE], [-RAIL_WIDE, RAIL_WIDE], [RAIL_WIDE, RAIL_WIDE]];

/** Whether there is water here for rails to come down to: under them and under both ends of their ties. */
export const pondAt = ({ site }, x, y) => AROUND.every(([a, b]) => site.pond?.(Math.floor(x + a), Math.floor(y + b)) === true);

/** Whether any such water is within `reach` tiles. */
export function pondNear({ site }, x, y, reach = 4) {
  for (let v = Math.floor(y - reach); v <= y + reach; v++) {
    for (let u = Math.floor(x - reach); u <= x + reach; u++) if (u >= 0 && v >= 0 && u < SIZE && v < SIZE && site.pond?.(u, v)) return true;
  }
  return false;
}

/**
 * The samples of a way from `from` to `to` tiles along it, round its end.
 * @yields {number}
 */
function* samples({ x, step }, from, to) {
  for (let i = Math.floor(from / step); i <= to / step; i++) yield ((i % x.length) + x.length) % x.length;
}

/** How many places of a way, between `from` and `to` tiles along it, have no water under them. */
export function dryBetween(way, from, to, field) {
  let dry = 0;
  for (const i of samples(way, from, to)) if (!pondAt(field, way.x[i], way.y[i])) dry++;
  return dry;
}

/** How many places are dry where a splash from `at` needs water. */
export const drySplash = (way, at, field) => dryBetween(way, at - WET, at + SPLASH.long + WET, field);

const splashesOf = (pieces) => pieces.filter((one) => one.kind === 'splash').map((one) => [one.at, one.at + SPLASH.long]);

/** The stretches of the way, in tiles, over which the rails may be lower than in the station. */
export const dipsOf = (pieces) => splashesOf(pieces).map(([a, b]) => [a - BESIDE, b + BESIDE]);

const ease = (t) => {
  const u = clamp(t, 0, 1);
  return u * u * (3 - 2 * u);
};

/** 1 from `a` to `b`, going over into 0 in `left` tiles before and `right` tiles after. */
const within = (s, a, b, left, right) => ease((s - a + left) / left) * ease((b + right - s) / right);

/** `points` with the height of each, in tiles, changed by `to`. */
const heights = (points, apart, to) => points.map((value, i) => (i % 3 === 2 ? Math.round(to(value / 16, (i - 2) / 3 * apart) * 16) : value));

/**
 * The saved points with their heights drawn down to the water at each splash.
 * @param {number[]} points x, y, height in sixteenths @param {number} apart tiles from one point to the next
 * @param {number} from the end of the lift, and `to` where the brakes begin, in tiles: nothing changes outside
 */
export function dipped(points, pieces, apart, { from, to }) {
  const splashes = splashesOf(pieces);
  if (!splashes.length) return points;
  return heights(points, apart, (high, s) => splashes.reduce((h, [a, b]) => {
    const [u, v] = [a - BESIDE, b + BESIDE];
    const flat = within(s, u, v, clamp(u - from, 0.01, EASE), clamp(to - v, 0.01, EASE));
    const down = ease((s - u) / SPLASH.run) * ease((v - s) / SPLASH.run);
    const level = h + (VALLEY - h) * flat;
    return level + (SPLASH.low - level) * down;
  }, high));
}

/**
 * The saved points with the heights of `laid` where a splash of `gone` was: what was there before it is not in them.
 * @param {(s: number) => number} laid the height as it would be laid at `s` tiles along the way
 */
export function restored(points, gone, apart, laid) {
  const splashes = splashesOf(gone);
  if (!splashes.length) return points;
  return heights(points, apart, (high, s) => {
    const back = splashes.reduce((most, [a, b]) => Math.max(most, within(s, a - BESIDE, b + BESIDE, EASE, EASE)), 0);
    return high + (laid(s) - high) * back;
  });
}

/**
 * Where a splash could come: tiles along the way to the start of its stretch, the best first. Over water, on free grass
 * where the rails are low, clear of the stretches in `taken`; rather where the way is low already, and near `near`.
 * @param {number[][]} taken [from, to] in tiles @param {number|null} near tiles along the way
 */
export function spotsFor(way, field, { from, to, taken, near = null }) {
  const found = [];
  for (let at = from; at <= to; at += EVERY) {
    const [a, b] = [at - BESIDE, at + SPLASH.long + BESIDE];
    if (taken.some(([u, v]) => a < v && b > u) || drySplash(way, at, field)) continue;
    let built = false;
    for (const i of samples(way, a + 0.8, b - 0.8)) built ||= field.floor(way.x[i], way.y[i]) > 0;
    if (built) continue;
    let high = 0;
    let count = 0;
    for (const i of samples(way, a, b)) {
      high += way.h[i];
      count++;
    }
    found.push({ at, worth: high / count + (near === null ? 0 : Math.abs(at + SPLASH.long / 2 - near) * 0.15) });
  }
  found.sort((p, q) => p.worth - q.worth);
  const out = [];
  for (const { at } of found) if (out.every((other) => Math.abs(other - at) >= 1.5)) out.push(at);
  return out;
}

/** Whether a track has water under all of its splashes: wherever its rails are lower than a ramp on grass. */
export function pondsFit(track, field) {
  const { n, step, x, y, h, pieces } = track;
  if (!pieces?.some((one) => one.kind === 'splash')) return true;
  for (let i = 0; i < n; i++) if (i * step > STATION && h[i] < SPLASH.skim && !pondAt(field, x[i], y[i])) return false;
  return pieces.every((one) => one.kind !== 'splash' || h[Math.floor((one.from + one.to) / 2)] < SPLASH.skim);
}
