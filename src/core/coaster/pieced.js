/**
 * @file A track with pieces of real coasters in it (docs/loops.md): made from the plain track of the saved points and the
 * saved pieces, and held against the rules that a piece has of its own.
 */
import { hillsFree } from './hill.js';
import { atan, cos, length, sin } from './maths.js';
import { crossings } from './heights.js';
import { keptOf } from './sorts.js';
import { PIECES, footOf, packPiece } from './pieces.js';
import { banks, roundOf, speeds, timetable } from './ride.js';
import { pondsFit } from './splash.js';
import { APART, BRAKE, NEAR } from './rules.js';
import { longSpans, supportsOf } from './supports.js';
import { woven } from './weave.js';

const LEAST_OVER = 1.3; // tiles a second: slower than this a train does not go over the top of a looping
const HANDLE_OVER = 1.9; // how far over the rails the handle of a tunnel is
const SHARP = 0.955; // the cosine of 0.3 radians: a sharper bend from one sample to the next shows as a corner

/**
 * @param {import('../../contracts.js').Track} base the plain track
 * @param {import('./pieces.js').Piece[]} pieces by their place, a `plunge` first
 */
export function pieced(base, pieces) {
  const level = pieces.filter((one) => one.kind !== 'plunge').map((one) => [one.at, one.at + footOf(one)]);
  const flat = new Float64Array(base.n);
  const made = woven({ ...base, bank: flat }, pieces);
  const n = made.x.length;
  const track = {
    ...base, n, length: n * base.step,
    x: Float64Array.from(made.x), y: Float64Array.from(made.y), h: Float64Array.from(made.h),
    brakes: { from: n * base.step - BRAKE, to: n * base.step },
    frames: { turn: Float64Array.from(made.turn), pitch: Float64Array.from(made.pitch), roll: Float64Array.from(made.roll) },
    pieces: made.places, base,
  };
  const { speed, stalls } = speeds(track);
  track.speed = speed;
  track.stalls = stalls;
  track.time = timetable(speed, base.step);
  track.seconds = track.time[n];
  // the plain way leans for the speed that the train has now, and stands level where a piece begins
  const fast = new Float64Array(base.n).fill(speed[n - 1]);
  made.from.forEach((i, k) => {
    if (i >= 0) fast[i] = speed[k];
  });
  const lean = banks({ ...base, speed: fast }, (s) => level.some(([a, b]) => s > a - 0.3 && s < b + 0.3));
  track.bank = new Float64Array(n);
  made.from.forEach((i, k) => {
    if (i < 0) return;
    track.bank[k] = lean[i];
    track.frames.roll[k] = atan(lean[i]);
  });
  const at = new Map(made.from.map((i, k) => [i, k]));
  track.hills = base.hills.map((hill) => ({ ...hill, i: at.get(Math.round(hill.s / base.step)) ?? -1 }))
    .filter((hill) => hill.i >= 0).map(({ i, ...hill }) => ({ ...hill, s: i * base.step }));
  // a piece has its handle at its top, as a hill has; the steep first drop shares that of the lift
  const [lift, ...later] = track.hills;
  const own = made.places.filter((one) => one.kind !== 'plunge').map(({ from, to, peak, index, kind }) => {
    // a tunnel is level under its hill: its handle is on the top of that, over its middle
    // a splash is level: the handle of it, as of a tunnel, is over its middle
    const [at, over] = kind === 'tunnel' || kind === 'splash' ? [Math.round((from + to) / 2), kind === 'tunnel' ? HANDLE_OVER : 0] : [peak, 0];
    return { s: at * base.step, x: track.x[at], y: track.y[at], height: track.h[at] + over, piece: index, kind };
  });
  track.hills = [lift, ...[...later, ...own].sort((a, b) => a.s - b.s)];
  track.data = { points: base.data.points, pieces: pieces.map(packPiece), round: roundOf(track.seconds), low: [], ...keptOf(base.data) };
  return track;
}

/** Whether a piece has not all the gates that it hangs in, or a stretch beside it has too few posts. */
const unheld = (track, posts, field) => longSpans(track, posts, field).length > 0
  || track.pieces.some((one) => ['loop', 'lean', 'serpent', 'curls', 'corkscrew', 'roll', 'helix'].includes(one.kind)
    && !posts.some((post) => (post.kind === 'gate' || post.kind === 'mast') && post.s >= one.from * track.step && post.s <= one.to * track.step));

/** The way of the train and out of the floor of a car at sample `i`, as the frame of the rails says (render/track/frame.js). */
function frameOf({ frames }, i) {
  const [t, p, r] = [frames.turn[i], frames.pitch[i], frames.roll[i]];
  const [st, ct, sp, cp, c, k] = [sin(t), cos(t), sin(p), cos(p), cos(r), sin(r)];
  return [[st * cp, sp, ct * cp], [-st * sp * c - ct * k, cp * c, -ct * sp * c + st * k]];
}

/** Whether the rails of a piece bend or twist from one sample to the next so much that a corner shows. */
function sharp(track, { from, to }) {
  let last = frameOf(track, from);
  for (let i = from + 1; i <= to; i++) {
    const here = frameOf(track, i);
    if (here.some((v, row) => v[0] * last[row][0] + v[1] * last[row][1] + v[2] * last[row][2] < SHARP)) return true;
    last = here;
  }
  return false;
}

/**
 * What is wrong with the pieces of a track whose plain way is right: the first that is found.
 * @returns {Generator<void, string[]>}
 * @yields {void}
 */
export function* pieceFaults(track, field) {
  const faults = new Set();
  const { n, step, x, y, h, speed, pieces } = track;
  const own = new Int16Array(n).fill(-1);
  pieces.forEach((one, k) => own.fill(k, one.from + 1, one.to + 1));
  for (let i = 0; i < n; i++) {
    if (i % 64 === 63) yield;
    if (own[i] >= 0 && !field.clear(x[i], y[i], h[i] + 0.08)) return ['piece-room'];
  }
  yield;
  for (const [i, j] of crossings(x, y)) {
    if (own[i] === own[j]) continue;
    // where a piece begins and ends the way is near itself: that is its own shape
    const [a, b] = [own[i], own[j]].map((k, q) => (k >= 0 ? [pieces[k].from, pieces[k].to] : [[i, j][q], [i, j][q]]));
    if (Math.min(Math.abs(a[1] - b[0]), Math.abs(b[1] - a[0])) * step < 3.5) continue;
    if (length(x[i] - x[j], y[i] - y[j]) < NEAR && Math.abs(h[i] - h[j]) < APART) faults.add('piece-crossing');
  }
  yield;
  if (!hillsFree(track, field) || !pondsFit(track, field)) faults.add('piece-room');
  if (track.stalls) faults.add('piece-stalls');
  for (const one of pieces) if (PIECES[one.kind].over && speed[one.peak] < LEAST_OVER) faults.add('piece-slow');
  // laid on a bend of the way, a looping that leans out sideways can come to a corner: then it leans the other way
  if (pieces.some((one) => (one.kind === 'lean' || one.kind === 'serpent') && sharp(track, one))) faults.add('piece-sharp');
  if (!faults.size && unheld(track, supportsOf(track, field), field)) faults.add('piece-supports');
  return [...faults];
}
