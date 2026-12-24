/**
 * @file Everything about a coaster that follows from its saved points: what is drawn, ridden and checked.
 */
import { pack, unpack } from './curve.js';
import { peaks } from './heights.js';
import { nearest } from './maths.js';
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
 * @param {number[]} points x, y and height in sixteenths of a tile, station first
 * @returns {import('../../contracts.js').Track}
 */
export function fromPoints(points) {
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
  const { speed, stalls } = speeds(track);
  track.speed = speed;
  track.stalls = stalls;
  track.time = timetable(speed, step);
  track.seconds = track.time[n];
  track.bank = banks(track);
  track.data.round = roundOf(track.seconds);
  track.data.low = [...tilesUnder(track, RAIL_WIDE)].filter(([, height]) => height < WALK).map(([t]) => t).sort((a, b) => a - b);
  track.room = tilesUnder(track, SIDE);
  const after = peaks(h, Math.ceil(to / step), n - 1);
  track.hills = [Math.round(to / step), ...after].map((i) => ({ s: i * step, x: x[i], y: y[i], height: h[i] }));
  return track;
}

/** A track from a line in the flat and a height for each of its places. */
export function fromLine(xs, ys, hs) {
  return fromPoints(pack(Array.from(xs, (x, i) => [x, ys[i], hs[i]])));
}
