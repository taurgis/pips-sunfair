/**
 * @file Everything about a coaster that follows from its saved points: what is drawn, ridden and checked.
 */
import { pack, unpack } from './curve.js';
import { peaks } from './heights.js';
import { nearest, whole } from './maths.js';
import { pieced } from './pieced.js';
import { readPiece } from './pieces.js';
import { banks, roundOf, speeds, timetable } from './ride.js';
import { BRAKE, RAIL_WIDE, SIDE, SIZE, STATION, WALK } from './rules.js';

/** The end of the lift: the first highest place after the station. */
function liftOf(h, step) {
  const from = Math.ceil(STATION / step);
  let high = h[from];
  for (let i = from; i < h.length && h[i] > high - 0.1; i++) high = Math.max(high, h[i]);
  let i = from;
  while (h[i] < high - 0.02) i++;
  return { from: STATION, to: i * step, top: h[i] };
}

/** For each tile within `half` of the middle of the track, the lowest the rail comes there. */
function tilesUnder(track, half) {
  const low = new Map();
  for (let i = 0; i < track.n; i++) {
    const x = track.x[i];
    const y = track.y[i];
    for (let v = Math.floor(y - half); v <= Math.floor(y + half); v++) {
      for (let u = Math.floor(x - half); u <= Math.floor(x + half); u++) {
        if (u < 0 || v < 0 || u >= SIZE || v >= SIZE) continue;
        const t = v * SIZE + u;
        low.set(t, Math.min(low.get(t) ?? Infinity, track.h[i]));
      }
    }
  }
  return low;
}

/**
 * The track of saved points. `data.round` and `data.low` are filled in here when the track is new.
 * @param {number[]|Saved} saved x, y and height in sixteenths of a tile, station first, and the pieces
 * @returns {import('../../contracts.js').Track}
 */
export const fromPoints = (saved) => whole(readSteps(saved));

/** @typedef {{ points: number[], pieces?: string[] }} Saved */

/**
 * The same in small steps, for a track that is planned while a finger waits, all but the tiles that it covers:
 * most tries of a line are given up before anybody asks for those.
 * @param {number[]} points
 * @returns {Generator<void, import('../../contracts.js').Track>}
 * @yields {void}
 */
function* pointSteps(points) {
  const { n, step, x, y, h } = unpack(points);
  const long = n * step;
  const { from, to, top } = liftOf(h, step);
  const dir = x[Math.ceil(2 / step)] > x[0] ? 1 : -1;
  const start = nearest(x[0]);
  const track = {
    data: { points, round: 0, low: [] },
    station: { x: dir > 0 ? start : start - STATION, y: nearest(y[0]) - 1, dir: /** @type {1|-1} */ (dir) },
    n, step, length: long, x, y, h, top,
    lift: { from, to },
    brakes: { from: long - BRAKE, to: long },
    speed: null, stalls: false, time: null, seconds: 0, bank: null, hills: [], room: null,
  };
  yield;
  const { speed, stalls } = speeds(track);
  track.speed = speed;
  track.stalls = stalls;
  track.time = timetable(speed, step);
  track.seconds = track.time[n];
  yield;
  track.bank = banks(track);
  track.data.round = roundOf(track.seconds);
  yield;
  const after = peaks(h, Math.ceil(to / step), n - 1);
  track.hills = [Math.round(to / step), ...after].map((i) => ({ s: i * step, x: x[i], y: y[i], height: h[i] }));
  return track;
}

/** Tiles where a track is too low to walk under. */
export const lowOf = (track) => [...tilesUnder(track, RAIL_WIDE)].filter(([, height]) => height < WALK).map(([t]) => t).sort((a, b) => a - b);

/** The last tracks that were read, by their points: the park, the rails and the train all ask for the same one. */
const known = new Map();
const KEPT = 8;

/** What tells one saved track from another. @param {number[]|Saved} saved */
export const keyOf = (saved) => (Array.isArray(saved) ? saved.join() : [saved.points.join(), ...(saved.pieces ?? [])].join('|'));

/** Keeps a track that was worked out, so that reading its points costs nothing. Nobody changes a track that is read. */
export function remember(saved, track) {
  const key = keyOf(saved);
  known.delete(key);
  known.set(key, track);
  if (known.size > KEPT) known.delete(known.keys().next().value);
  return track;
}

/**
 * A saved track, in small steps.
 * @param {number[]|Saved} saved
 * @returns {Generator<void, import('../../contracts.js').Track>}
 * @yields {void}
 */
export function* readSteps(saved) {
  const kept = known.get(keyOf(saved));
  if (kept) return kept;
  const { points, pieces = [] } = Array.isArray(saved) ? { points: saved } : saved;
  return remember(saved, yield* pieceSteps(yield* pointSteps(points), pieces.map(readPiece).filter((one) => one !== null)));
}

/**
 * A plain track with its pieces, and the tiles that it covers: the same track when there are none.
 * @yields {void}
 */
export function* pieceSteps(plain, pieces) {
  yield;
  const track = pieces.length ? pieced(plain, pieces) : plain;
  yield;
  track.data.low = lowOf(track);
  yield;
  track.room = tilesUnder(track, SIDE);
  return track;
}

/**
 * A track from a line in the flat and a height for each of its places, without the tiles that it covers.
 * @yields {void}
 */
export function* lineSteps(xs, ys, hs) {
  const points = pack(Array.from(xs, (x, i) => [x, ys[i], hs[i]]));
  yield;
  return yield* pointSteps(points);
}
