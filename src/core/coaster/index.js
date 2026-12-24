/**
 * @file Coaster rules (docs/rides/coaster.md): from one stroke of a finger to a track that could be built and is
 * lovely to ride. The station, the lift, the hills and the way round everything come by themselves.
 *
 * A stroke is tried in turn: as it was drawn, made a little bigger, and last as an oval over the same ground;
 * each from the best places for a station. The first track that passes the whole table is given back.
 */
import { evenly } from './curve.js';
import { makeField } from './field.js';
import { faultsOf } from './check.js';
import { heightsFor } from './heights.js';
import { PI, clamp, length, nearest } from './maths.js';
import { liftLength } from './profile.js';
import { cleanStroke, grow, lengthOf, ovalOf } from './stroke.js';
import { stationStart, stationsFor } from './station.js';
import { marksOf, steer } from './steer.js';
import { COARSE, FINE, plainRounds, roundFor } from './plain.js';
import { siteOf } from './site.js';
import { fromLine, fromPoints } from './track.js';
import { BELOW, BEND_HIGH, BEND_LOW, BRAKE, CEILING, HIGH, RAIL, SHORTEST_STROKE, STATION, STEP, TOP_MAX, TOP_MIN } from './rules.js';

export { fromPoints as readTrack };
export { pointAt, trainAt } from './ride.js';
export { longSpans, supportsOf } from './supports.js';
export { makeField } from './field.js';

const STEERED = 3; // how often the line is followed before a plain round is taken
const TRIES = 60; // how many plain rounds are built before there is no room
const SHORT = 20; // a stroke shorter than this many tiles is not followed

/** The height of the lift that suits a line of this length. */
const topFor = (line) => clamp(2.6 + lengthOf(line, true) / 20, 4, TOP_MAX);

/** True when the brakes have their straight behind the station. */
function roomBehind(station, field, straightIn) {
  field.setHome(station);
  const from = stationStart(station);
  for (let s = 0; s <= straightIn; s += 0.5) if (!field.clear(from.x - station.dir * s, from.y, RAIL)) return false;
  return true;
}

/** The straights that every round from a station has: station and lift, and the brakes at the end. */
function ends(station, top, straightIn) {
  const from = stationStart(station);
  const straight = STATION + liftLength(top) + 0.75;
  const own = [];
  for (let s = 0; s < straight; s += STEP) own.push([from.x + station.dir * s, from.y]);
  const brake = [];
  for (let s = straightIn - STEP; s > 0; s -= STEP) brake.push([from.x - station.dir * s, from.y]);
  return { own, brake };
}

/** A whole round from a way that goes from the end of the lift straight to where the brakes begin. */
function closed(station, top, way, straightIn) {
  const { own, brake } = ends(station, top, straightIn);
  return [...own, ...way, ...brake];
}

/** The ways round from one station, each as a closed line: station, lift, the steered part and the brakes. */
function waysFrom(station, line, field, top, straightIn = BRAKE) {
  const { dir } = station;
  field.setHome(station);
  const from = stationStart(station);
  const straight = STATION + liftLength(top) + 0.75;
  const a = dir > 0 ? 0 : PI;
  const start = { x: from.x + dir * straight, y: from.y, a };
  const goal = { x: from.x - dir * straightIn, y: from.y, a };
  const { own, brake } = ends(station, top, straightIn);
  const history = [...own.filter((_, i) => i % 2 === 0), ...brake].map(([x, y]) => [x, y, dir, 0]);

  // follow the line from the station on, leaving out what the straight already covers
  const round = [...line.slice(station.from), ...line.slice(0, station.from + 1)];
  let first = 0;
  let near = Infinity;
  for (let i = 0; i < Math.floor(round.length * 0.45); i++) {
    const d = length(round[i][0] - start.x, round[i][1] - start.y);
    if (d < near) {
      near = d;
      first = i;
    }
  }
  const marks = marksOf(round.slice(first), field);
  // a mark close by the brakes leaves no room to come in
  while (marks.length > 1 && length(marks[marks.length - 1][0] - goal.x, marks[marks.length - 1][1] - goal.y) < 9) marks.pop();
  const radius = top > HIGH - 0.05 ? BEND_HIGH : BEND_LOW;
  const ceiling = (part) => top * (1 - 0.4 * part) - 0.55;
  return steer({ start, goal, marks, field, radius, history, ceiling }).map((way) => [...own, [start.x, start.y], ...way, ...brake]);
}

/** What grows where the rails come makes way: its tile counts as low. */
function clearing(track, site) {
  const felled = (site.wild ?? []).filter((grows) => {
    for (let i = 0; i < track.n; i++) {
      if (track.h[i] - BELOW < grows.top && Math.abs(track.x[i] - grows.x) < grows.reach && Math.abs(track.y[i] - grows.y) < grows.reach) {
        return true;
      }
    }
    return false;
  });
  if (felled.length) track.data.low = [...new Set([...track.data.low, ...felled.map((grows) => grows.tile)])].sort((a, b) => a - b);
}

/** True when the park takes this track: what it covers low is free. */
function fitsPark(track, station, site) {
  clearing(track, site);
  return !site.fits || site.fits(station.x, station.y, track.data.low);
}

/** The first track over these ways that passes, or null. */
function built(ways, station, top, field, pulls) {
  if (!ways.length) globalThis.T?.('noway');
  for (const way of ways) {
    const line = evenly(way, STEP);
    const xs = line.map((p) => p[0]);
    const ys = line.map((p) => p[1]);
    const hs = heightsFor(xs, ys, top, field, pulls);
    if (!hs) continue;
    const track = fromLine(xs, ys, hs);
    if (!faultsOf(track, field).length && fitsPark(track, station, field.site)) return track;
  }
  return null;
}

/**
 * The track as it was asked, with the hills pulled as far towards `high` as the rules allow.
 * @param {(top: number) => number[][][]} again the ways for a lift of another height
 */
function pulled(asIs, station, field, top, high, again) {
  if (!high.some((v) => v)) return asIs;
  for (const part of [1, 0.66, 0.33]) {
    const wanted = clamp(top + (high[0] ?? 0) * part, TOP_MIN - 0.2, Math.min(CEILING, high[0] > 0 ? CEILING : top));
    field.setHome(station);
    const track = built(again(wanted), station, wanted, field, high.map((v) => (v ?? 0) * part));
    if (track) return track;
  }
  return asIs;
}

/** Lift heights and lengths of straight before the station, in the order in which they are tried. */
const chances = (top) => [[top, BRAKE], [Math.min(TOP_MAX, top + 2), 1], ...(top > TOP_MIN + 0.4 ? [[TOP_MIN, BRAKE]] : []), [top, 1]];

/**
 * What to try, in order: the line that was drawn first, then what still looks most like it.
 * @yields {{ line: number[][], reach: number, most: number }}
 */
function* shapes(line, site) {
  yield { line, reach: 4, most: 4 };
  yield { line: grow(line, 1.3, site), reach: 6, most: 3 };
  yield { line: ovalOf(line, site), reach: 8, most: 4 };
  yield { line: ovalOf(line, site, -1), reach: 8, most: 4 };
  yield { line, reach: 16, most: 8 };
}

/** What the park needs at the top, and the whole track for whoever draws it. */
function answer(track, site) {
  clearing(track, site);
  const { x, y, dir } = track.station;
  return { ok: /** @type {const} */ (true), ...track.data, station: { x, y, dir }, track };
}

/** When nothing follows the line: the plain round most like it that passes, wherever on the island that is. */
function anywhere(line, field, high) {
  const wanted = nearest(topFor(line) * 4) / 4;
  // first with a hill worth riding; where that finds no room, with the lowest
  for (const [hill, look] of [wanted, TOP_MIN].flatMap((top) => [COARSE, FINE].map((look) => /** @type {const} */ ([top, look])))) {
    let tries = 0;
    field.setHome(null);
    for (const { station, shape, way } of plainRounds(line, field, hill, look)) {
      if (tries >= TRIES) break;
      field.setHome(station);
      if (!field.site.lot(station.x, station.y)) continue;
      tries++;
      const track = built([closed(station, station.top, way, 1)], station, station.top, field, []);
      if (track) return pulled(track, station, field, station.top, high, (other) => [closed(station, other, roundFor(station, other, shape), 1)]);
    }
  }
  return null;
}

/** The last question of a park and its answer. */
let asked = { key: '', answer: /** @type {any} */ (null) };

/**
 * @param {[number, number][]} stroke where the finger went, in tiles
 * @param {import('../../contracts.js').Park|import('../../contracts.js').TrackSite} park the park, or what it looks like to a track
 * @param {number[]} [high] how far each hill is pulled up (or down), in tiles; the first is the top of the lift
 * @returns {import('../../contracts.js').Tracked}
 */
export function trackOf(stroke, park, high = []) {
  if (!('state' in park)) return planned(stroke, park, high);
  // The park asks first whether a line can be built and then builds it: the same question twice in a row.
  const { island, open, rides, things, paths } = park.state;
  const key = JSON.stringify([stroke, high, island, open, rides, things, [...paths]]);
  if (key !== asked.key) asked = { key, answer: planned(stroke, siteOf(park), high) };
  return asked.answer;
}

/** @returns {import('../../contracts.js').Tracked} */
function planned(stroke, site, high) {
  const field = makeField(site);
  const line = cleanStroke(stroke, site, SHORTEST_STROKE);
  if (!line) return { ok: false, why: 'too-short' };
  // A short line has no shape to follow: a plain round near it is what it means, and is found much sooner.
  const short = lengthOf(stroke) < SHORT;
  const last = (short && anywhere(line, field, high)) || followed(line, field, high) || (!short && anywhere(line, field, high));
  return last ? answer(last, site) : { ok: false, why: 'no-room' };
}

/** A track that follows the line, or null. */
function followed(line, field, high) {
  let tries = 0;
  for (const shape of shapes(line, field.site)) {
    if (shape.line.length < 8) continue; // a line that nearly all lay where nothing can come
    const wanted = nearest(topFor(shape.line) * 4) / 4;
    field.setHome(null);
    for (const station of stationsFor(shape.line, field, wanted, shape.reach, shape.most)) {
      for (const [top, straightIn] of chances(station.top)) {
        if (!roomBehind(station, field, straightIn)) continue;
        if (tries++ >= STEERED) return null;
        const track = built(waysFrom(station, shape.line, field, top, straightIn), station, top, field, []);
        if (track) return globalThis.T?.('FOLLOWED'), pulled(track, station, field, top, high, (other) => waysFrom(station, shape.line, field, other));
      }
    }
  }
  return null;
}
