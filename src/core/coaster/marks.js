/**
 * @file Where the pieces that a child drew come on the way of a track: near the place where the sign was drawn, after the
 * first drop and before the brakes, not over each other, and rather on a straight stretch with room than in a bend.
 */
import { length } from './maths.js';
import { crossings } from './heights.js';
import { busyUnder } from './hill.js';
import { gatesOf } from './piece-posts.js';
import { liftLength } from './profile.js';
import { besideOf, drySplash, shapeOf } from './splash.js';
import { PIECES, curveOf, fitting, footOf, highOf } from './pieces.js';
import { CEILING, DROP, LEVEL_IN, RAIL, STATION, STEP, WALK } from './rules.js';

const GAP = 1; // level tiles between two pieces
const KEEP = 0.6; // what a tile away from where it was drawn costs
export const LOW = WALK + 0.15; // the height of the way under the pieces, over paths too
/** A sign is drawn small beside the rails that it stands for. */
const GROWN = 1.25;

/** Tiles from the top of the lift to where the way is low. */
export const firstDrop = (top) => (top - RAIL) / DROP * 1.45 + 0.5;

/** The lowest lift with which a train gets through all of them. */
export const topOf = (pieces) => Math.min(CEILING, pieces.reduce((top, one) => Math.max(top, LOW + highOf(one) + PIECES[one.kind].give), 0));

/** How long a round has to be for them, with `shed` tiles under the hill of a boat before the lift. */
export const roundFor = (pieces, shed = 0) => STATION + shed + liftLength(topOf(pieces)) + firstDrop(topOf(pieces)) + LEVEL_IN + 1.5
  + pieces.reduce((sum, one) => sum + (one.kind === 'plunge' ? 0 : footOf(one) + GAP), 0);

/**
 * The signs of a line (signs.js) as pieces, with `share`: how far round the closed line each is, 0 to 1.
 * @param {import('./signs.js').Sign[]} signs @param {number} long of the way they were drawn on @param {number} part of the round that this is
 */
export function wantedFor(signs, long, part) {
  return signs.map(({ kind, at, size, count, side }) => ({
    ...fitting({ kind: kind, at: 0, size: size * GROWN, count, side: side > 0 ? -1 : 1 }), share: at / long * part,
  }));
}

/** How many tiles the pieces have to move for a station that lies `turned` round the line: its lift and its brakes have none. */
export function movedBy(wanted, turned, long, top, shed = 0) {
  const liftEnd = STATION + shed + liftLength(top);
  const first = liftEnd + firstDrop(top);
  return wanted.reduce((sum, one) => {
    const share = one.share - turned;
    const want = (share - Math.floor(share)) * long;
    const half = footOf(one) / 2;
    if (one.kind === 'drop' && want < first) return sum + Math.min(Math.abs(want - liftEnd - 1), first + half - want);
    return sum + Math.max(0, first + half - want, want + half - long + LEVEL_IN + 1.2);
  }, 0);
}

/** The same for a train that goes round the other way: its lift may leave more room where the signs are. */
export const reversed = (wanted) => wanted.map((one) => ({ ...one, share: 1 - one.share, side: /** @type {1|-1} */ (-one.side) }));

/**
 * What else to try when the pieces do not all fit, from the most to the least: all of them as small as they come; all but
 * one; and one alone, what turns over first, since that is what a child waits for.
 */
export function lesser(pieces) {
  const small = pieces.map((one) => ({ ...fitting({ ...one, size: PIECES[one.kind].least, count: PIECES[one.kind].counts[0] }), share: one.share }));
  const turning = [...small].sort((a, b) => Number(PIECES[b.kind].over) - Number(PIECES[a.kind].over));
  const sets = [small];
  if (small.length > 2) for (let k = turning.length - 1; k >= 0; k--) sets.push(turning.filter((_, i) => i !== k));
  if (small.length > 1) for (const one of turning) sets.push([one]);
  return sets;
}

const HUNG = new Set(['loop', 'lean', 'serpent', 'curls', 'corkscrew', 'roll']);
/** Whether the gate over a place has a pair of feet on free ground: off the paths, not in or against anything. */
function gated(field, piece, x, y, ux, uy) {
  const foot = (u, v) => !field.walk(u, v) && field.stands(u, v) && field.open(u, v);
  return gatesOf(piece).some((wide) => foot(x - uy * wide, y + ux * wide) && foot(x + uy * wide, y - ux * wide));
}

/**
 * A corkscrew that runs across the screen, as the park is first seen, is seen from its side: it looks like hills. Along
 * either side of a tile it shows its turns. `(1, -1)` lies across the screen.
 */
function sideOn(ax, ay, bx, by) {
  const long = length(bx - ax, by - ay) || 1;
  return 12 * Math.max(0, Math.abs(bx - ax - (by - ay)) / (long * 1.4142) - 0.75);
}

/** What stands in the way of a piece from place `at` on, as a cost. */
function costAt(piece, at, line, field, bends, crossed) {
  const { xs, ys } = line;
  const n = xs.length;
  const curve = curveOf(piece.kind, piece.size, piece.count, piece.side);
  const wide = piece.kind === 'helix';
  let cost = 0;
  const from = Math.floor(at / STEP);
  const to = Math.min(n - 1, Math.floor((at + curve[curve.length - 1].g) / STEP));
  for (let i = from; i <= to; i++) cost += Math.max(0, bends[i] - 0.05) * 0.8 + (crossed[i] ? 1.5 : 0);
  if (piece.kind === 'corkscrew') cost += sideOn(xs[from], ys[from], xs[to], ys[to]);
  // a hill needs free grass all round it
  if (piece.kind === 'tunnel') cost += busyUnder({ n, step: STEP, x: xs, y: ys }, at, at + curve[curve.length - 1].g, field) * 4;
  // a splash needs water under it, and before and after it
  if (piece.kind === 'splash') cost += drySplash({ x: xs, y: ys, step: STEP }, at, field, shapeOf(piece)) * 6;
  if (HUNG.has(piece.kind)) {
    // where each of its tops is, a gate has to stand
    let top = 0;
    for (let k = 1; k < curve.length; k++) if (curve[k].z > curve[top].z) top = k;
    const i = Math.min(n - 2, Math.floor((at + curve[top].g) / STEP));
    const l = length(xs[i + 1] - xs[i], ys[i + 1] - ys[i]) || 1;
    if (!gated(field, piece, xs[i], ys[i], (xs[i + 1] - xs[i]) / l, (ys[i + 1] - ys[i]) / l)) cost += 8;
  }
  for (let k = 0; k < curve.length; k += 14) {
    const p = curve[k];
    const i = Math.min(n - 2, Math.floor((at + p.g) / STEP));
    const dx = xs[i + 1] - xs[i];
    const dy = ys[i + 1] - ys[i];
    const l = length(dx, dy) || 1;
    const f = (at + p.g) / STEP - i;
    const x = xs[i] + dx * f + dy / l * p.l;
    const y = ys[i] + dy * f - dx / l * p.l;
    if (!field.clear(x, y, LOW + p.z)) cost += 6;
    if (!wide) continue;
    // a helix goes far to one side: no other rail may be there
    for (let j = 0; j < n; j += 4) {
      if ((j < from - 6 || j > to + 6) && Math.abs(xs[j] - x) < 1.2 && Math.abs(ys[j] - y) < 1.2) {
        cost += 3;
        break;
      }
    }
  }
  return cost;
}

/**
 * @param {(import('./pieces.js').Piece & { share: number })[]} wanted
 * @param {{ xs: number[], ys: number[] }} line the way, `STEP` apart, from the start of the station
 * @param {number} turned how far round the drawn line the station is, 0 to 1
 * @returns {{ pieces: import('./pieces.js').Piece[], cost: number }|null} null when they do not fit
 */
export function placed(wanted, line, turned, top, field, keep = KEEP) {
  const n = line.xs.length;
  const long = n * STEP;
  const liftEnd = STATION + (field.shed ?? 0) + liftLength(top);
  const first = liftEnd + firstDrop(top);
  const last = long - LEVEL_IN - 1.2;
  const there = wanted.map((one) => {
    const share = one.share - turned;
    return { ...one, want: (share - Math.floor(share)) * long };
  }).sort((a, b) => a.want - b.want);
  // a point drawn where the train comes off the lift is the first drop itself, made steep
  const plunge = there.find((one) => one.kind === 'plunge')
    ?? there.find((one) => one.kind === 'drop' && Math.abs(one.want - liftEnd - 1) < first + footOf(one) / 2 - one.want);
  const rest = there.filter((one) => one !== plunge);
  const pads = rest.map(padOf);
  const feet = rest.map((one, k) => footOf(one) + 2 * pads[k]);
  let after = feet.reduce((sum, foot) => sum + foot + GAP, 0);
  if (first + after > last + GAP) return null;
  const bends = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i - 4 + n) % n, (i + 4) % n];
    const cross = (line.xs[i] - line.xs[a]) * (line.ys[b] - line.ys[i]) - (line.ys[i] - line.ys[a]) * (line.xs[b] - line.xs[i]);
    bends[i] = Math.abs(cross) / (STEP * STEP * STEP * 64);
  }
  const crossed = new Uint8Array(n);
  for (const pair of crossings(line.xs, line.ys)) for (const i of pair) crossed[i] = 1;
  const pieces = plunge ? [fitting({ ...plunge, kind: 'plunge', at: liftEnd })] : [];
  let cost = 0;
  let begin = first;
  rest.forEach((one, k) => {
    after -= feet[k] + GAP;
    const end = last - after - feet[k];
    let best = null;
    for (let at = begin; at <= end + 1e-9; at += 0.5) {
      const here = Math.abs(at + feet[k] / 2 - one.want) * keep + costAt(one, at + pads[k], line, field, bends, crossed);
      if (!best || here < best.cost) best = { at, cost: here };
    }
    best ??= { at: begin, cost: 99 };
    cost += best.cost;
    pieces.push(fitting({ ...one, at: best.at + pads[k] }));
    begin = best.at + feet[k] + GAP;
  });
  return { pieces, cost };
}

/**
 * The level stretches that the pieces lie over: from a little before each to a little after it. The way of a splash is
 * drawn down after the heights are laid (splash.js); a boat has a valley all the way there first, so that its long
 * glide comes down gently wherever the water is.
 */
export const levelsOf = (pieces, sort = null) => pieces.filter((one) => one.kind !== 'plunge' && (sort?.dark || one.kind !== 'splash'))
  .map((one) => {
    const beside = one.kind === 'splash' ? besideOf(shapeOf(one)) : 0.5;
    return { from: one.at - beside, to: one.at + footOf(one) + beside, ...(one.kind === 'tunnel' && { low: RAIL }) };
  });

/** The tiles of the way that a piece has to itself before and after its own. */
const padOf = (piece) => (piece.kind === 'splash' ? besideOf(shapeOf(piece)) - GAP / 2 : 0);

// How many tries each turn of the search gets: near the line, anywhere on it, with smaller or fewer pieces, and for hills
const TRIES_NEAR = 6;
const TRIES_WIDE = 60;
const TRIES_LESS = 30;
const HILL_ATTEMPTS = 5; // where all of them are hills: hardly worth waiting for
const MANY_SIGNS = 4; // a line with this many is more a scribble than a drawing: nothing is looked for far and wide
/**
 * And no more work than this for one line, in steps of the planner: a child is waiting, and with the plain way that
 * may still come after it this is about 3 s on an old iPad. A line with three pieces or more is large, and so is its plain way.
 */
const BUDGET = 18_000;
const BUDGET_MANY = 7000;

/**
 * What is tried for the pieces of a line, in this order, each as `[pieces, look, attempts]`: all of them near the line;
 * then all of them anywhere on it and all of them small (with one piece in that order, with more the other way round);
 * and only then fewer. A drawn piece counts for more than the exact line.
 * @param {any[]} all @param {boolean} waited whether a child waits for one of them
 * @returns {[any[], 'near'|'wide', number][]}
 */
export function turnsFor(all, waited) {
  if (!waited) return [[all, 'near', HILL_ATTEMPTS]];
  const [small, ...fewer] = lesser(all);
  const soft = /** @type {[any[], 'near', number]} */ ([small, 'near', TRIES_LESS]);
  const wide = /** @type {[any[], 'wide', number][]} */ (all.length < MANY_SIGNS ? [[all, 'wide', TRIES_WIDE]] : []);
  const then = all.length === 1 ? [...wide, soft] : [soft, ...wide];
  return [[all, 'near', TRIES_NEAR], ...then, ...fewer.map((pieces) => /** @type {[any[], 'near', number]} */ ([pieces, 'near', TRIES_LESS]))];
}

/**
 * A search that gives up, with null, once all the searching for these pieces has taken its budget of steps: steps and
 * not milliseconds, so that a line gives the same coaster on every device.
 * @template T
 * @param {Generator<void, T>} search @param {any[]} all the pieces of the line
 * @param {{ steps: number }} count kept over the searches for one line
 * @returns {Generator<void, T|null>}
 * @yields {void}
 */
export function* within(search, all, count) {
  const most = all.length > 2 ? BUDGET_MANY : BUDGET;
  for (let got = search.next(); ; got = search.next()) {
    if (got.done) return got.value;
    if (++count.steps > most) return null;
    yield got.value;
  }
}
