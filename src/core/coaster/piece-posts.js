/**
 * @file What holds up the pieces of a coaster under which no post can stand, as for the real ones: a looping and a
 * corkscrew hang in a gate with a beam over their top, a helix lies round a mast with arms. Everything else stands on the
 * posts of supports.js.
 */
import { cos, length, PI, sin } from './maths.js';
import { SPINE } from './rules.js';

const HUNG = new Set(['loop', 'lean', 'serpent', 'curls', 'corkscrew', 'roll', 'helix']);
const WIDE = [1.15, 1.45, 1.8, 2.2, 2.6]; // tiles from the middle of a gate to its posts
const SCREW = [0.7, 1, 1.3, 1.7]; // and for a corkscrew, from where its rails come furthest aside
const LEANING = [2.2, 2.7, 3.2]; // and for a leaning looping, whose top lies over to one side of its legs
/** A leaning looping's gate need not be the same on both sides of its top: the narrowest two widths first. */
const UNEVEN = [1.5, ...LEANING, 3.8].flatMap((a) => [1.5, ...LEANING, 3.8].map((b) => [a, b])).sort((p, q) => p[0] + p[1] - q[0] - q[1]);

/** Tiles from the middle of the way to the posts of a gate, from the narrowest. @param {{ kind: string, size: number }} one */
export const gatesOf = (one) => {
  if (one.kind === 'corkscrew') return SCREW.map((more) => one.size / 2 + more);
  return one.kind === 'lean' ? LEANING : WIDE;
};
/** An arm comes to the spine so far from the side, and a mast's so far from below: a train is narrower and higher. */
const BESIDE = 0.65;
const BELOW = 3.5; // times the way from the rails to the spine

/** The stretches of a track, as sample numbers [from, to], that have posts of their own. */
export const hungOn = (track) => (track.pieces ?? []).filter((one) => HUNG.has(one.kind)).map((one) => {
  if (one.kind !== 'helix') return [one.from + 1, one.to - 1];
  // the way up to a helix stands on posts as any hill does
  let i = one.from;
  while (i < one.to && Math.abs(track.frames.roll[i]) < 0.12) i++;
  return [i, one.to - 3];
});

/** The samples where a piece is at its highest, one for each time that it turns over. */
function topsOf(track, one) {
  const roll = one.kind === 'curls' ? track.frames.pitch : track.frames.roll; // a looping turns over by its slope
  if (one.kind === 'loop' || one.kind === 'lean') return [one.peak];
  if (one.kind === 'serpent') {
    // one over each of its two tops
    const middle = Math.floor((one.from + one.to) / 2);
    const highest = (from, to) => { let best = from; for (let i = from + 1; i <= to; i++) if (track.h[i] > track.h[best]) best = i; return best; };
    return [highest(one.from, middle), highest(middle, one.to)];
  }
  const out = [];
  for (let i = one.from + 1; i <= one.to; i++) {
    const turns = Math.abs(roll[i]) / PI;
    const before = Math.abs(roll[i - 1]) / PI;
    if (Math.floor((turns + 1) / 2) > Math.floor((before + 1) / 2)) out.push(i);
  }
  return out;
}

/**
 * Across a corkscrew at sample `i`: square to its axis, not to the rails, which cross it at a slant at the top. The axis
 * runs from where the rails were last at their lowest to where they are next.
 */
function acrossAxis({ x, y, frames }, i, one) {
  const rolled = (k) => Math.abs(frames.roll[k] - frames.roll[i]);
  let a = i;
  let b = i;
  while (a > one.from && rolled(a) < PI - 0.15) a--;
  while (b < one.to && rolled(b) < PI - 0.15) b++;
  const long = length(x[b] - x[a], y[b] - y[a]) || 1;
  return [(y[b] - y[a]) / long, -(x[b] - x[a]) / long];
}

/** A gate over sample `i`: its posts beside the piece, a beam over the rails, and arms to the sides of a looping. */
function gate(track, i, one, stands, clear) {
  const { x, y, h, frames, step } = track;
  const screw = one.kind === 'corkscrew';
  const across = screw ? acrossAxis(track, i, one) : [cos(frames.turn[i]), -sin(frames.turn[i])];
  // the cars of a sea serpent are not yet fully upside down at its tops: its beam is higher
  const top = h[i] + SPINE + (one.kind === 'serpent' ? 0.45 : 0.06);
  // the posts of a corkscrew stand outside the whole round of its rails
  const uneven = one.kind === 'lean' || one.kind === 'serpent';
  const pairs = uneven ? UNEVEN : gatesOf(one).map((wide) => [wide, wide]);
  // the gates that can be uneven look first for two feet beside what grows there
  const tried = (grown) => pairs.map((pair) => /** @type {const} */ ([pair, grown]));
  for (const [[left, right], beside] of [...(uneven ? tried(true) : []), ...tried(false)]) {
    const feet = [left, -right].map((far) => [x[i] + across[0] * far, y[i] + across[1] * far]);
    if (beside && !feet.every(clear)) continue;
    if (!feet.every((foot) => stands(i, [...foot, 0], [...foot, top]))) continue;
    // a sea serpent has two tops at one height: the beam over the one may not run into the other
    if (one.kind === 'serpent' && !stands(i, [...feet[0], top], [...feet[1], top])) continue;
    const arms = [];
    if (one.kind === 'loop' || one.kind === 'curls') {
      // to where it goes straight up and straight down
      for (const way of [-1, 1]) {
        let k = i;
        while (k > one.from && k < one.to && Math.abs(sin(frames.pitch[k])) < 0.97) k += way;
        const foot = length(feet[0][0] - x[k], feet[0][1] - y[k]) < length(feet[1][0] - x[k], feet[1][1] - y[k]) ? feet[0] : feet[1];
        // from the side, straight to the spine: a slanting arm would cross the train inside the looping
        const spine = outside(track, k);
        const aside = (foot[0] - spine[0]) * across[0] + (foot[1] - spine[1]) * across[1] < 0 ? -BESIDE : BESIDE;
        const elbow = [spine[0] + across[0] * aside, spine[1] + across[1] * aside, spine[2]];
        arms.push({ from: [...foot, h[k] + 0.2], to: elbow }, { from: elbow, to: spine });
      }
    }
    return { s: i * step, x: x[i], y: y[i], top, kind: 'gate', feet, arms };
  }
  return one.kind === 'serpent' ? masted(track, i, across, stands) : null;
}

/** Where the other half of a sea serpent is in the way of a gate: one mast on the outer side, with an arm to over the top. */
function masted(track, i, across, stands) {
  const { x, y, step } = track;
  const spine = outside(track, i);
  for (const far of LEANING.flatMap((wide) => [wide, -wide])) {
    const foot = [x[i] + across[0] * far, y[i] + across[1] * far];
    const head = [...foot, spine[2]];
    if (!stands(i, [...foot, 0], head) || !stands(i, head, spine)) continue;
    return { s: i * step, x: x[i], y: y[i], top: spine[2], kind: 'mast', feet: [foot], arms: [{ from: head, to: spine }] };
  }
  return null;
}

/** The spine at sample `i`, which lies under the rails, wherever that is: [x, y, height]. */
export function outside(track, i) {
  const { turn, pitch, roll } = track.frames;
  const [st, ct, sp, cp, c, k] = [sin(turn[i]), cos(turn[i]), sin(pitch[i]), cos(pitch[i]), cos(roll[i]), sin(roll[i])];
  return [track.x[i] - SPINE * (-st * sp * c - ct * k), track.y[i] - SPINE * (-ct * sp * c + st * k), track.h[i] - SPINE * cp * c];
}

/** The mast in the middle of a helix, with an arm to its rails every quarter of a round. */
function mast(track, one, stands) {
  const { x, y, h, step, frames } = track;
  const [from, to] = hungOn({ pieces: [one], frames })[0];
  let [cx, cy] = [0, 0];
  for (let i = from; i <= to; i++) {
    cx += x[i] / (to - from + 1);
    cy += y[i] / (to - from + 1);
  }
  const top = h[from];
  const middle = Math.floor((from + to) / 2);
  if (!stands(middle, [cx, cy, 0], [cx, cy, top])) return null;
  const arms = [];
  const every = Math.max(4, Math.floor(3.6 / step));
  for (let i = from + 3; i <= to; i += every) {
    if (h[i] <= 1) continue;
    // to the spine from under the rails, however they lean
    const spine = outside(track, i);
    const rail = [x[i], y[i], h[i]];
    const elbow = spine.map((value, a) => rail[a] + (value - rail[a]) * BELOW);
    arms.push({ from: [cx, cy, elbow[2] - 0.2], to: elbow }, { from: elbow, to: spine });
  }
  return { s: middle * step, x: x[middle], y: y[middle], top, kind: 'mast', feet: [[cx, cy]], arms };
}

/**
 * @param {import('../../contracts.js').Track} track
 * @param {(own: number, a: number[], b: number[]) => boolean} stands whether a post from `a` to `b` can stand there
 * @param {(foot: number[]) => boolean} clear whether nothing grows where a foot comes
 */
export function piecePosts(track, stands, clear) {
  const out = [];
  for (const one of track.pieces ?? []) {
    if (one.kind === 'helix') out.push(mast(track, one, stands));
    else if (HUNG.has(one.kind)) for (const i of topsOf(track, one)) out.push(gate(track, i, one, stands, clear));
  }
  return out;
}
