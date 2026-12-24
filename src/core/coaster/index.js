/**
 * @file Coaster rules (docs/rides/coaster.md): from one stroke of a finger to a track that could be built and is
 * lovely to ride. The station, the lift, the hills and the way round everything come by themselves.
 *
 * The track takes the shape of the line: it is changed only as far as the table asks (shape.js), with the station
 * where the line lies best (follow.js). Only when that cannot be built comes a plain round near the line
 * (plain.js). The first track that passes the whole table is given back.
 */
import { evenly } from './curve.js';
import { makeField } from './field.js';
import { faultsOf } from './check.js';
import { BAND, band, following } from './follow.js';
import { heightsFor } from './heights.js';
import { clamp, nearest } from './maths.js';
import { bareAt, opened, shifted, tightAt } from './mend.js';
import { liftLength } from './profile.js';
import { makeShores } from './shape.js';
import { cleanStroke, grow, lengthOf } from './stroke.js';
import { stationStart } from './station.js';
import { COARSE, FINE, WIDE, plainRounds, roundFor } from './plain.js';
import { siteOf } from './site.js';
import { fromLine, fromPoints } from './track.js';
import { BELOW, CEILING, LIFT_ROUND, RAIL, SHORTEST_STROKE, STATION, STEP, TAN28, TOP_MAX, TOP_MIN } from './rules.js';

export { fromPoints as readTrack };
export { pointAt, trainAt } from './ride.js';
export { longSpans, supportsOf } from './supports.js';
export { makeField } from './field.js';

const MENDS = 6; // how often a round is mended before it is given up
const FOLLOWS = 4; // how many rounds of the line's shape are built before a plain round is taken
const FULL = 50; // tiles: a line shorter than this is made this long
const TRIES = 60; // how many plain rounds are built before there is no room

/** The height of the lift that suits a line of this length. */
const topFor = (line) => clamp(2.6 + lengthOf(line, true) / 20, 4, TOP_MAX);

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

/** A way as samples along the flat, with the heights it can have; `hs` is null when no heights fit. */
function sampled(way, top, field, pulls) {
  const line = evenly(way, STEP);
  const xs = line.map((p) => p[0]);
  const ys = line.map((p) => p[1]);
  return { xs, ys, hs: heightsFor(xs, ys, top, field, pulls) };
}

/** The track over these samples when it keeps the table and the park takes it, or null. */
function passing({ xs, ys, hs }, station, field) {
  if (!hs) return null;
  const track = fromLine(xs, ys, hs);
  return !faultsOf(track, field).length && fitsPark(track, station, field.site) ? track : null;
}

/** The first track over these ways that passes, or null. */
function built(ways, station, top, field, pulls) {
  for (const way of ways) {
    const track = passing(sampled(way, top, field, pulls), station, field);
    if (track) return track;
  }
  return null;
}

/**
 * The track over a way of the line's shape. Where only a support has nowhere to stand, the way moves off its
 * path and is tried again. Null when that does not help either.
 * @param {(top: number) => number[][]|null} way
 */
function mended(way, station, top, field) {
  let settled = way(top);
  let bare = [];
  const rounded = [];
  for (let k = 0; settled && k <= MENDS; k++) {
    const samples = sampled(shifted(settled, bare), top, field, []);
    const track = passing(samples, station, field);
    if (track) {
      // a pulled hill is mended the same way
      const again = (other, pulls) => {
        const changed = way(other);
        return changed && built([shifted(rounded.reduce(opened, changed), bare)], station, other, field, pulls);
      };
      return { track, again };
    }
    const { xs, ys, hs } = samples;
    // supports and bends can only be asked of a track that has its heights
    if (!hs) break;
    const drawn = fromLine(xs, ys, hs);
    const tight = tightAt(drawn);
    const off = tight.length ? [] : bareAt(drawn, field);
    if (!tight.length && !off.length) break;
    if (tight.length) {
      settled = opened(settled, tight);
      rounded.push(tight);
    }
    bare = [...bare, ...off];
  }
  return null;
}

/**
 * The track as it was asked, with the hills pulled as far towards `high` as the rules allow.
 * @param {(top: number, pulls: number[]) => import('../../contracts.js').Track|null} again the track for another height
 */
function pulled(asIs, station, field, top, high, again) {
  if (!high.some((v) => v)) return asIs;
  for (const part of [1, 0.66, 0.33]) {
    const wanted = clamp(top + (high[0] ?? 0) * part, TOP_MIN - 0.2, Math.min(CEILING, high[0] > 0 ? CEILING : top));
    field.setHome(station);
    const track = again(wanted, high.map((v) => (v ?? 0) * part));
    if (track) return track;
  }
  return asIs;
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
  // first with a hill worth riding; where that finds no room, with the lowest; and at last anywhere
  const looks = [[wanted, COARSE], [wanted, FINE], [TOP_MIN, COARSE], [TOP_MIN, FINE], [TOP_MIN, WIDE]];
  for (const [hill, look] of /** @type {[number, typeof FINE][]} */ (looks)) {
    let tries = 0;
    field.setHome(null);
    for (const { station, shape, way } of plainRounds(line, field, hill, look)) {
      if (tries >= TRIES) break;
      field.setHome(station);
      if (!field.site.lot(station.x, station.y)) continue;
      tries++;
      const track = built([closed(station, station.top, way, 1)], station, station.top, field, []);
      if (track) {
        const again = (other, pulls) => built([closed(station, other, roundFor(station, other, shape), 1)], station, other, field, pulls);
        return pulled(track, station, field, station.top, high, again);
      }
    }
  }
  return null;
}

/** True when a track with the shape of the line can be built, not only a plain round near it: for measuring. */
export function followsLine(stroke, site) {
  const line = cleanStroke(stroke, site, SHORTEST_STROKE);
  return !!line && !!followed(line, makeField(site), []);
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
  // the line's own shape first; a plain round near it only when the shape cannot be built
  const last = followed(line, field, high) ?? anywhere(line, field, high);
  return last ? answer(last, site) : { ok: false, why: 'no-room' };
}

/** A track with the shape of the line, or null. */
function followed(line, field, high) {
  const shores = makeShores(field);
  // a short line is made a little bigger first, so that its coaster is a ride and not a flat loop
  const least = Math.max(1, FULL / lengthOf(line, true));
  // as drawn; a little bigger; and with only the large movements of the line
  for (const [grown, calm] of [[least, 3], [least * 1.3, 3], [least * 1.15, 40]]) {
    let tries = 0;
    const ring = band(grown === 1 ? line : grow(line, grown, field.site), calm);
    const long = ring.length * BAND;
    // a first hill worth riding, but never a lift that takes most of the round
    const wanted = clamp(nearest((2.6 + long / 20) * 4) / 4, TOP_MIN, Math.max(TOP_MIN, RAIL + (0.4 * long - LIFT_ROUND) * TAN28));
    for (const { station, way } of following(ring, field, wanted, shores)) {
      for (const top of wanted > TOP_MIN ? [wanted, TOP_MIN] : [TOP_MIN]) {
        if (tries++ >= FOLLOWS) break;
        const at = { ...station, top };
        const found = mended(way, at, top, field);
        if (found) return pulled(found.track, at, field, top, high, found.again);
      }
    }
  }
  return null;
}
