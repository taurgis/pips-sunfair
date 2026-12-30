/**
 * @file The ground under the hill of a tunnel (docs/loops.md). A hill lies only on free grass: nothing that was put
 * down is ever under one, and no other stretch of rails runs through it. What grows by itself makes way, as under
 * low rails, and comes back when the hill goes. The picture of the hill is render/track/tunnel.js.
 */
import { length } from './maths.js';
import { SIZE, STATION, STEP, WALK } from './rules.js';

/** Tiles to each side of the rails that a hill takes, and past each end of its piece. */
export const HILL = { wide: 1.85, past: 0.45 };
/** The hill right after the station of a boat (sorts.js), with the boathouse: as wide as the station. */
export const SHED = { wide: 1, past: 0.45 };
/** Where that hill lies over the way, in tiles, as the stretch of a piece. */
export const shedSpan = (shed) => [STATION + 0.5, STATION + shed - 0.5];
/** Other rails come no nearer than this to the middle of a hill, unless they pass over it. */
const APART_HILL = { side: 2.6, high: 4 };
const EVERY = 0.75; // tiles between two places of the ground that are looked at
const ROOF_RAILS = WALK + 0.3; // rails higher than this would take who rides through the roof

/** @typedef {{ n: number, step: number, x: ArrayLike<number>, y: ArrayLike<number>, h?: ArrayLike<number> }} Way */

/** The places of the ground under a hill over the way from `from` to `to` tiles. @returns {[number, number][]} */
export function groundOf(way, from, to, hill = HILL) {
  const { n, step, x, y } = way;
  const out = /** @type {[number, number][]} */ ([]);
  for (let s = from - hill.past; s <= to + hill.past + 1e-9; s += EVERY) {
    const i = ((Math.round(s / step) % n) + n) % n;
    const [a, b] = [(i - 2 + n) % n, (i + 2) % n];
    const long = length(x[b] - x[a], y[b] - y[a]) || 1;
    const [ux, uy] = [(x[b] - x[a]) / long, (y[b] - y[a]) / long];
    for (let k = -3; k <= 3; k++) {
      const w = k / 3 * hill.wide;
      out.push([x[i] - uy * w, y[i] + ux * w]);
    }
  }
  return out;
}

/** How many of those places are not free grass: a path, a thing, a ride, the sea, a cloud. */
export function busyUnder(way, from, to, field, hill = HILL) {
  const taken = ([x, y]) => !field.open(x, y) || field.walk(x, y) || field.top(x, y) > 0 || field.site.wet?.(Math.floor(x), Math.floor(y));
  return groundOf(way, from, to, hill).filter(taken).length;
}

/** Whether the hill after a station at `station` would lie on anything: looked at before there is a track. */
export function shedBusy({ x, y, dir }, shed, field) {
  const start = dir > 0 ? x : x + STATION;
  const n = Math.ceil((STATION + shed + 2) / STEP);
  const way = { n, step: STEP, x: Float64Array.from({ length: n }, (_, i) => start + dir * i * STEP), y: new Float64Array(n).fill(y + 1) };
  return busyUnder(way, ...shedSpan(shed), field, SHED) > 0;
}

/** Whether the hill after the station of a whole track lies on free grass, with no other stretch of it running through. */
export function shedFree(track, field) {
  if (!track.shed) return true;
  const [from, to] = shedSpan(track.shed);
  return !busyUnder(track, from, to, field, SHED) && !crossesHill(track, Math.round(from / track.step), Math.round(to / track.step));
}

/** Whether other rails of the same track run through the hill over samples `from` to `to`. */
export function crossesHill(way, from, to) {
  const { n, step, x, y, h } = way;
  const margin = Math.ceil((HILL.past + APART_HILL.side + 0.5) / step);
  for (let j = 0; j < n; j += 2) {
    if (j > from - margin && j < to + margin) continue;
    if (h && h[j] > APART_HILL.high) continue;
    for (let i = from; i <= to; i += 4) {
      if (length(x[i] - x[j], y[i] - y[j]) < APART_HILL.side) return true;
    }
  }
  return false;
}

const tunnelsOf = (track) => (track.pieces ?? []).filter((one) => one.kind === 'tunnel');

/** The tiles under the hills of a track: nothing is put down on them, and nothing grows there. */
export function hillTiles(track) {
  const tiles = new Set();
  const places = tunnelsOf(track).flatMap((one) => groundOf(track, one.from * track.step, one.to * track.step));
  if (track.shed) places.push(...groundOf(track, ...shedSpan(track.shed), SHED));
  for (const [x, y] of places) if (x >= 0 && y >= 0 && x < SIZE && y < SIZE) tiles.add(Math.floor(y) * SIZE + Math.floor(x));
  return [...tiles];
}

/** Whether the rails under a hill stay low: its roof is over who rides only then. */
const lowUnder = ({ h, n }, from, to) => Array.from({ length: to - from + 1 }, (_, k) => h[(from + k) % n]).every((high) => high < ROOF_RAILS);

/** Whether every hill of a track lies on free grass with no rails through it, and low rails in it. */
export const hillsFree = (track, field) => tunnelsOf(track).every((one) => lowUnder(track, one.from, one.to)
  && !busyUnder(track, one.from * track.step, one.to * track.step, field) && !crossesHill(track, one.from, one.to));
