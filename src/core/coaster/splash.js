/**
 * @file The splash (docs/loops.md): a stretch where the rails come down to a pond and go through its water, so that it
 * sprays to both sides. Only over water that was drawn and that no boat sails on: for a boat such rails are bank.
 *
 * The heights of a track are laid as if there were no splash. Then the way is brought to the height of a valley round
 * where one comes, and drawn down from there to the water: the rest of the ride stays as it was. What it throws up is
 * drawn in render/sky/spray.js.
 */
import { clamp, length } from './maths.js';
import { RAIL_WIDE, SIZE, STATION } from './rules.js';

/** `low`: the rails of a splash, over the grass; the water lies 0.15 under it. `skim`: rails lower than this have water under them. */
export const SPLASH = { low: 0.125, skim: 0.4 };

/**
 * The shapes of a splash, by the `count` of the piece: a long one, where the water is too small or the room too short for
 * it a short one that goes down and up more steeply, and the glide of a boat (sorts.js). `long`: tiles of the level stretch. `flat`: it is as low
 * as it gets this much before and after that. `run`: tiles in which the way comes down to it, and up again. `wet`: there
 * has to be water this far before and after the stretch.
 */
export const SHAPES = [
  { long: 1.5, flat: 0.5, run: 3.2, wet: 1.4 }, { long: 1, flat: 0.25, run: 2.4, wet: 1 },
  // a flat boat glides over the water for a while
  { long: 2.5, flat: 0.25, run: 3.2, wet: 1.2 },
];
export const shapeOf = ({ count }) => SHAPES[count - 1] ?? SHAPES[0];
/** How far before and after its stretch a splash has the way to itself. */
export const besideOf = ({ flat, run }) => flat + run;
const VALLEY = 1.625; // the height from which it goes down to the water
const EASE = 4; // tiles in which what was there before goes over into that height
const EVERY = 0.5;
const NOTICED = 0.5; // tiles of water that the rails have to cross before a child can mean it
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

/** How many places are dry where a splash of `shape` from `at` needs water. */
export const drySplash = (way, at, field, { long, wet } = SHAPES[0]) => dryBetween(way, at - wet, at + long + wet, field);

/** Every splash as [start, end] of its stretch, and its shape. */
const splashesOf = (pieces) => pieces.filter((one) => one.kind === 'splash').map((one) => {
  const shape = shapeOf(one);
  return { a: one.at, b: one.at + shape.long, beside: besideOf(shape), run: shape.run };
});

/** The stretches of the way, in tiles, over which the rails may be lower than in the station. */
export const dipsOf = (pieces) => splashesOf(pieces).map(({ a, b, beside }) => [a - beside, b + beside]);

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
  return heights(points, apart, (high, s) => splashes.reduce((h, { a, b, beside, run }) => {
    const [u, v] = [a - beside, b + beside];
    const flat = within(s, u, v, clamp(u - from, 0.01, EASE), clamp(to - v, 0.01, EASE));
    const down = ease((s - u) / run) * ease((v - s) / run);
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
    const back = splashes.reduce((most, { a, b, beside }) => Math.max(most, within(s, a - beside, b + beside, EASE, EASE)), 0);
    return high + (laid(s) - high) * back;
  });
}

/**
 * Where a splash could come: tiles along the way to the start of its stretch, the best first. Over water, on free grass
 * where the rails are low, clear of the stretches in `taken`; rather where the way is low already, and near `near`.
 * @param {number[][]} taken [from, to] in tiles @param {number|null} near tiles along the way
 */
export function spotsFor(way, field, { from, to, taken, near = null, shape = SHAPES[0] }) {
  const found = [];
  for (let at = from; at <= to; at += EVERY) {
    const [a, b] = [at - besideOf(shape), at + shape.long + besideOf(shape)];
    if (taken.some(([u, v]) => a < v && b > u) || drySplash(way, at, field, shape)) continue;
    let built = false;
    for (const i of samples(way, a + 0.8, b - 0.8)) built ||= field.floor(way.x[i], way.y[i]) > 0;
    if (built) continue;
    let high = 0;
    let count = 0;
    for (const i of samples(way, a, b)) {
      high += way.h[i];
      count++;
    }
    found.push({ at, worth: high / count + (near === null ? 0 : Math.abs(at + shape.long / 2 - near) * 0.15) });
  }
  found.sort((p, q) => p.worth - q.worth);
  const out = [];
  for (const { at } of found) if (out.every((other) => Math.abs(other - at) >= 1.5)) out.push(at);
  return out;
}

/**
 * Where the rails of a track without a splash cross water that is too small for one: [x, y] of the middle of the widest
 * such crossing after the lift. Null when it has a splash, crosses none, or crosses water that is wide enough.
 * @param {(tx: number, ty: number) => boolean} pond @returns {number[]|null}
 */
export function smallPond(track, pond) {
  if (track.pieces?.some((one) => one.kind === 'splash')) return null;
  const way = track.base ?? track;
  const field = { site: { pond } };
  const need = SHAPES[1].long + 2 * SHAPES[1].wet;
  let most = [0, 0];
  let from = -1;
  for (const i of samples(way, way.lift.to, way.length - STATION)) {
    if (!pondAt(field, way.x[i], way.y[i])) {
      from = -1;
      continue;
    }
    if (from < 0) from = i;
    if (i - from + 1 > most[1] - most[0]) most = [from, i + 1];
  }
  const long = (most[1] - most[0]) * way.step;
  if (long < NOTICED || long >= need) return null;
  const middle = Math.floor((most[0] + most[1]) / 2);
  return [way.x[middle], way.y[middle]];
}

/**
 * Where a lake would give a ferry without a splash one: the lowest place of its rails between its first drop and home.
 * Null when it has a splash. @returns {number[]|null} [x, y]
 */
export function lakePlace(track) {
  if (track.pieces?.some((one) => one.kind === 'splash')) return null;
  const way = track.base ?? track;
  let low = -1;
  for (const i of samples(way, way.lift.to + 4, way.length - STATION - 4)) if (low < 0 || way.h[i] < way.h[low]) low = i;
  return low < 0 ? null : [way.x[low], way.y[low]];
}

/** Whether a track has water under all of its splashes: wherever its rails are lower than a ramp on grass. */
export function pondsFit(track, field) {
  const { n, step, x, y, h, pieces } = track;
  if (!pieces?.some((one) => one.kind === 'splash')) return true;
  for (let i = 0; i < n; i++) if (i * step > STATION && h[i] < SPLASH.skim && !pondAt(field, x[i], y[i])) return false;
  return pieces.every((one) => one.kind !== 'splash' || h[Math.floor((one.from + one.to) / 2)] < SPLASH.skim);
}

/** A boat wants water where it can reach it: after its first drop and before it slows down for home. */
const WET_AFTER = 10; // tiles after the lift
const WET_BEFORE = 9; // and before the end of the way
const WET_LONG = 4; // tiles of water in a row that its glide needs

/**
 * Whether a station at place `i` of a ring with places a tile apart leaves water where the glide of a boat can come.
 * @param {number[][]} ring @param {number} lifted tiles from the start of the station to the end of the lift
 */
export function wetRound(ring, i, lifted, field) {
  const n = ring.length;
  let run = 0;
  for (let s = Math.ceil(lifted + WET_AFTER); s < n - WET_BEFORE; s++) {
    const [x, y] = ring[(i - 2 + s + n) % n];
    run = pondAt(field, x, y) ? run + 1 : 0;
    if (run >= WET_LONG) return true;
  }
  return false;
}

/** As far as a lake may lie from a line for the line to be taken to it, in tiles. */
const THIRSTY = 6;
const INTO = 2; // and so much further, into the water

/**
 * The line of a finger taken to the water beside it: moved as a whole towards the nearest pond within reach, or the
 * same line when it crosses water already, or has none near.
 * @param {[number, number][]} stroke @returns {[number, number][]}
 */
export function thirsty(stroke, field) {
  let best = null;
  let least = THIRSTY;
  for (let ty = 0; ty < SIZE; ty++) {
    for (let tx = 0; tx < SIZE; tx++) {
      if (!field.site.pond?.(tx, ty)) continue;
      for (const [x, y] of stroke) {
        const [dx, dy] = [tx + 0.5 - x, ty + 0.5 - y];
        const far = length(dx, dy);
        if (far < least) {
          least = far;
          best = [dx, dy];
        }
      }
    }
  }
  if (!best || least < 1) return stroke;
  const by = (least + INTO) / least;
  return stroke.map(([x, y]) => [x + best[0] * by, y + best[1] * by]);
}
