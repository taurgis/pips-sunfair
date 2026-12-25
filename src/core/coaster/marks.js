/**
 * @file Where the pieces that a child drew come on the way of a track: near the place where the sign was drawn, after the
 * first drop and before the brakes, not over each other, and rather on a straight stretch with room than in a bend.
 */
import { length } from './maths.js';
import { crossings } from './heights.js';
import { liftLength } from './profile.js';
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

/** How long a round has to be for them. */
export const roundFor = (pieces) => STATION + liftLength(topOf(pieces)) + firstDrop(topOf(pieces)) + LEVEL_IN + 1.5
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
export function movedBy(wanted, turned, long, top) {
  const liftEnd = STATION + liftLength(top);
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

const HUNG = new Set(['loop', 'corkscrew', 'roll']);
const GATES = [1.15, 1.45, 1.8, 2.2, 2.6];

/** Whether the gate over a place has a pair of feet on free ground: off the paths, not in or against anything. */
function gated(field, x, y, ux, uy) {
  const foot = (u, v) => !field.walk(u, v) && field.stands(u, v) && field.open(u, v);
  return GATES.some((wide) => foot(x - uy * wide, y + ux * wide) && foot(x + uy * wide, y - ux * wide));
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
  if (HUNG.has(piece.kind)) {
    // where each of its tops is, a gate has to stand
    let top = 0;
    for (let k = 1; k < curve.length; k++) if (curve[k].z > curve[top].z) top = k;
    const i = Math.min(n - 2, Math.floor((at + curve[top].g) / STEP));
    const l = length(xs[i + 1] - xs[i], ys[i + 1] - ys[i]) || 1;
    if (!gated(field, xs[i], ys[i], (xs[i + 1] - xs[i]) / l, (ys[i + 1] - ys[i]) / l)) cost += 8;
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
  const liftEnd = STATION + liftLength(top);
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
  const feet = rest.map(footOf);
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
      const here = Math.abs(at + feet[k] / 2 - one.want) * keep + costAt(one, at, line, field, bends, crossed);
      if (!best || here < best.cost) best = { at, cost: here };
    }
    best ??= { at: begin, cost: 99 };
    cost += best.cost;
    pieces.push(fitting({ ...one, at: best.at }));
    begin = best.at + feet[k] + GAP;
  });
  return { pieces, cost };
}

/** The level stretches that the pieces lie over: from a little before each to a little after it. */
export const levelsOf = (pieces) => pieces.filter((one) => one.kind !== 'plunge')
  .map((one) => ({ from: one.at - 0.5, to: one.at + footOf(one) + 0.5 }));
