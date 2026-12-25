/**
 * @file What holds up the pieces of a coaster under which no post can stand, as for the real ones: a looping and a
 * corkscrew hang in a gate with a beam over their top, a helix lies round a mast with arms. Everything else stands on the
 * posts of supports.js.
 */
import { cos, length, PI, sin } from './maths.js';
import { SPINE } from './rules.js';

const HUNG = new Set(['loop', 'curls', 'corkscrew', 'roll', 'helix']);
const WIDE = [1.15, 1.45, 1.8, 2.2, 2.6]; // tiles from the middle of a gate to its posts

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
  if (one.kind === 'loop') return [one.peak];
  const out = [];
  for (let i = one.from + 1; i <= one.to; i++) {
    const turns = Math.abs(roll[i]) / PI;
    const before = Math.abs(roll[i - 1]) / PI;
    if (Math.floor((turns + 1) / 2) > Math.floor((before + 1) / 2)) out.push(i);
  }
  return out;
}

/** A gate over sample `i`: its posts beside the piece, a beam over the rails, and arms to the sides of a looping. */
function gate(track, i, one, stands) {
  const { x, y, h, frames, step } = track;
  const across = [cos(frames.turn[i]), -sin(frames.turn[i])];
  const top = h[i] + SPINE + 0.06;
  for (const wide of WIDE) {
    const feet = [1, -1].map((side) => [x[i] + across[0] * wide * side, y[i] + across[1] * wide * side]);
    if (!feet.every((foot) => stands(i, [...foot, 0], [...foot, top]))) continue;
    const arms = [];
    if (one.kind === 'loop' || one.kind === 'curls') {
      // to where it goes straight up and straight down
      for (const way of [-1, 1]) {
        let k = i;
        while (k > one.from && k < one.to && Math.abs(sin(frames.pitch[k])) < 0.97) k += way;
        const foot = length(feet[0][0] - x[k], feet[0][1] - y[k]) < length(feet[1][0] - x[k], feet[1][1] - y[k]) ? feet[0] : feet[1];
        arms.push({ from: [...foot, h[k] + 0.2], to: outside(track, k) });
      }
    }
    return { s: i * step, x: x[i], y: y[i], top, kind: 'gate', feet, arms };
  }
  return null;
}

/** The spine at sample `i`, which lies under the rails, wherever that is. */
function outside(track, i) {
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
  for (let i = from + 3; i <= to; i += every) if (h[i] > 1) arms.push({ from: [cx, cy, h[i] - SPINE - 0.35], to: outside(track, i) });
  return { s: middle * step, x: x[middle], y: y[middle], top, kind: 'mast', feet: [[cx, cy]], arms };
}

/**
 * @param {import('../../contracts.js').Track} track
 * @param {(own: number, a: number[], b: number[]) => boolean} stands whether a post from `a` to `b` can stand there
 */
export function piecePosts(track, stands) {
  const out = [];
  for (const one of track.pieces ?? []) {
    if (one.kind === 'helix') out.push(mast(track, one, stands));
    else if (HUNG.has(one.kind)) for (const i of topsOf(track, one)) out.push(gate(track, i, one, stands));
  }
  return out;
}
