/**
 * @file Coaster rules (docs/rides/coaster.md): from one stroke of a finger to a track that could be built and is
 * lovely to ride. The station, the lift, the hills and the way round everything come by themselves.
 *
 * The line is first made a smooth closed curve (ring.js). That curve is scaled and moved a little to where it
 * fits, pieces that still lie where no track can be step aside, and a station comes on a straight piece of it
 * (fit.js). Heights come last (heights.js). Only when none of that passes the table comes a plain round where
 * the line was drawn (plain.js). The planning is a generator, so that a screen can do it in small steps.
 */
import { evenly } from './curve.js';
import { makeField } from './field.js';
import { faultsSteps } from './check.js';
import { costsOf, placesFor, pushed, stationed, stationsOn, unlike } from './fit.js';
import { heightsFor } from './heights.js';
import { clamp, nearest, whole } from './maths.js';
import { bareAt, endsAt, opened, roomAt, shifted, tightAt } from './mend.js';
import { liftLength } from './profile.js';
import { middleOf, moved, ringOf } from './ring.js';
import { cleanStroke, lengthOf } from './stroke.js';
import { stationStart } from './station.js';
import { COARSE, FINE, WIDE, plainRounds, roundFor } from './plain.js';
import { siteOf } from './site.js';
import { fromPoints, lineSteps, lowOf, remember } from './track.js';
import { BELOW, CEILING, LIFT_ROUND, RAIL, SHORTEST_STROKE, STATION, STEP, TAN28, TOP_MAX, TOP_MIN } from './rules.js';

export { fromPoints as readTrack };
export { frontAfter, frontAt, pointAt, trainAt } from './ride.js';
export { longSpans, supportsOf } from './supports.js';
export { makeField } from './field.js';

const MENDS = 4; // how often a curve is mended before it is given up
const ATTEMPTS = 24; // how many stations and hills are tried before a plain round is taken
const PLACES = 10; // how many places and sizes of the curve are looked at for a station
const LIKE = 2; // tiles: a curve that has gone further than this from the line, on average, is not that line
const SOFT = 6; // places to each side whose middle a softened line takes
const SOFT_ATTEMPTS = 10; // tries for the softened line: it costs the same again, and most lines that fit fit early
const NEAR = 3; // tiles from the middle of the line to the middle of a plain round
const TRIES = 40; // how many plain rounds are built before there is no room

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
export function fitsPark(track, station, site) {
  clearing(track, site);
  return !site.fits || site.fits(station.x, station.y, track.data.low);
}

/**
 * A way as samples along the flat, with the heights it can have, or what stands in their way.
 *
 * @yields {void}
 */
function* sampled(way, top, field, pulls) {
  const line = evenly(way, STEP);
  const xs = line.map((p) => p[0]);
  const ys = line.map((p) => p[1]);
  return { xs, ys, hs: yield* heightsFor(xs, ys, top, field, pulls) };
}

/**
 * The track over a way when it keeps the table and the park takes it; else `why` not, and the track it was.
 *
 * @yields {void}
 */
function* judged(way, station, top, field, pulls = []) {
  const { xs, ys, hs } = yield* sampled(way, top, field, pulls);
  if (typeof hs === 'string') return { why: hs, track: null };
  yield;
  const track = yield* lineSteps(xs, ys, hs);
  yield;
  const faults = yield* faultsSteps(track, field);
  yield;
  if (faults.length) return { why: faults[0], track };
  return { why: fitsPark(track, station, field.site) ? '' : 'park', track };
}

/**
 * The track over a way, mended where it does not pass: only the piece at fault moves. Gives the track and how to
 * build it again with other hills, or null.
 * @yields {void}
 */
function* mended(way, station, top, field, notes) {
  let now = way;
  let aside = [];
  const rounds = [];
  let last = '';
  for (let k = 0; k <= MENDS; k++) {
    const { why, track } = yield* judged(shifted(now, aside), station, top, field);
    last = why;
    if (!why) {
      // a pulled hill is mended the same way
      const again = function* (other, pulls) {
        const seen = yield* judged(shifted(rounds.reduce(opened, way), aside), station, other, field, pulls);
        return seen.why ? null : seen.track;
      };
      return { track, again };
    }
    if (why === 'park') break;
    // without heights, only the low ends can say where they are in the way
    const tight = track ? tightAt(track) : [];
    const room = track ? roomAt(track, field) : why.endsWith('-blocked') ? endsAt(shifted(now, aside), field, top) : [];
    const off = !track || tight.length || room.length ? [] : bareAt(track, field);
    if (!tight.length && !room.length && !off.length) break;
    if (tight.length) {
      now = opened(now, tight);
      rounds.push(tight);
    }
    aside = [...aside, ...room, ...off];
    yield;
  }
  notes.push(last);
  return null;
}

/**
 * The track as it was asked, with the hills pulled as far towards `high` as the rules allow.
 * @param {(top: number, pulls: number[]) => Generator<any, any>} again the track for another height
 * @yields {void}
 */
function* pulled(asIs, station, field, top, high, again) {
  if (!high.some((v) => v)) return asIs;
  for (const part of [1, 0.66, 0.33]) {
    const wanted = clamp(top + (high[0] ?? 0) * part, TOP_MIN - 0.2, Math.min(CEILING, high[0] > 0 ? CEILING : top));
    field.setHome(station);
    const track = yield* again(wanted, high.map((v) => (v ?? 0) * part));
    if (track) return track;
  }
  return asIs;
}

/** The lift that a curve of this length is given first: worth riding, but never most of the round. */
const liftFor = (long) => clamp(nearest((2.6 + long / 20) * 4) / 4, TOP_MIN, Math.max(TOP_MIN, RAIL + (0.4 * long - LIFT_ROUND) * TAN28));

/**
 * Every station on every good place of the curve of a line, the best first. A place where the station, its brakes
 * and its lift lie free counts for much more than a small move or a small change of size.
 * @yields {void}
 */
function* optionsFor(base, field, notes) {
  const costs = costsOf(field);
  yield;
  const options = [];
  for (const place of yield* placesFor(base, costs, PLACES)) {
    const ring = yield* pushed(place.ring, costs);
    const shape = moved(base, place.times, place.dx, place.dy);
    if (unlike(ring, shape) > LIKE) {
      notes.push('no-land');
      continue;
    }
    const wanted = liftFor(lengthOf(ring, true));
    const stations = yield* stationsOn(ring, field, TOP_MIN, 3);
    if (!stations.length) notes.push('no-station');
    // a child sees at once that the coaster is smaller than the line: that counts for more than a place to the side
    const size = place.times < 1 ? (1 - place.times) * 40 : (place.times - 1) * 20;
    const away = (Math.abs(place.dx) + Math.abs(place.dy)) * 0.6;
    for (const station of stations) options.push({ ring, shape, wanted, station, rank: station.score + place.cost * 3 + size + away });
    yield;
  }
  return options.sort((a, b) => a.rank - b.rank);
}

/**
 * A track with the shape of the line, or null. `notes` gets what stood in the way of each try.
 *
 * @yields {void}
 */
function* followed(base, field, high, notes, attempts = ATTEMPTS) {
  let tries = 0;
  for (const { ring, shape, wanted, station } of yield* optionsFor(base, field, notes)) {
    field.setHome(station);
    const way = yield* stationed(ring, station);
    if (unlike(way, shape) > LIKE) {
      notes.push('station-bends-it');
      continue;
    }
    for (const top of wanted > TOP_MIN ? [wanted, TOP_MIN] : [TOP_MIN]) {
      if (tries++ >= attempts) return null;
      const at = { ...station, top };
      field.setHome(at);
      const found = yield* mended(way, at, top, field, notes);
      if (found) return yield* pulled(found.track, at, field, top, high, found.again);
    }
  }
  return null;
}

/**
 * The shape of the line, or else the same with its small wiggles taken out.
 *
 * @yields {void}
 */
function* shaped(stroke, field, high, notes) {
  const base = ringOf(stroke);
  if (!base) return null;
  const first = yield* followed(base, field, high, notes);
  if (first) return first;
  // only where there is room for a station at all: where there is none, softening does not help
  if (!notes.some((note) => note !== 'no-land' && note !== 'no-station')) return null;
  notes.push('softened');
  return yield* followed(softened(base), field, high, notes, SOFT_ATTEMPTS);
}

/**
 * When nothing follows the line: the plain round most like it that passes, where the line was drawn.
 *
 * @yields {void}
 */
function* plain(line, field, high) {
  const wanted = nearest(topFor(line) * 4) / 4;
  const near = (look) => ({ ...look, away: NEAR });
  // first with a hill worth riding; where that finds no room, with the lowest; and only then further off
  const looks = [[wanted, near(COARSE)], [TOP_MIN, near(FINE)], [TOP_MIN, COARSE], [TOP_MIN, WIDE]];
  for (const [hill, look] of /** @type {[number, typeof FINE][]} */ (looks)) {
    let tries = 0;
    field.setHome(null);
    const rounds = yield* plainRounds(line, field, hill, look);
    for (const { station, shape, way } of rounds) {
      if (tries >= TRIES) break;
      field.setHome(station);
      if (!field.site.lot(station.x, station.y)) continue;
      tries++;
      const seen = yield* judged(closed(station, station.top, way, 1), station, station.top, field);
      if (seen.why) continue;
      const again = function* (other, pulls) {
        const changed = yield* judged(closed(station, other, roundFor(station, other, shape), 1), station, other, field, pulls);
        return changed.why ? null : changed.track;
      };
      return yield* pulled(seen.track, station, field, station.top, high, again);
    }
  }
  return null;
}

/** What the park needs at the top, and the whole track for whoever draws it. */
function answer(track, site) {
  // as it will be read from its points: who lays it has it at once
  remember(track.data.points, { ...track, data: { ...track.data, low: lowOf(track) } });
  clearing(track, site);
  const { x, y, dir } = track.station;
  return { ok: /** @type {const} */ (true), ...track.data, station: { x, y, dir }, track };
}

/** Runs a planner to its end. */
/**
 * The planning of one line in small steps: call `next` until it is done; its value is then the answer of
 * `trackOf`. Each step is a few milliseconds at most.
 * @param {[number, number][]} stroke
 * @param {import('../../contracts.js').TrackSite} site
 * @param {number[]} [high]
 * @returns {Generator<void, import('../../contracts.js').Tracked>}
 * @yields {void}
 */
export function* trackSteps(stroke, site, high = []) {
  const field = makeField(site);
  yield;
  const line = cleanStroke(stroke, site, SHORTEST_STROKE);
  if (!line) return { ok: false, why: 'too-short' };
  yield;
  // the line's own shape first; a plain round only when that cannot be built
  const last = (yield* shaped(stroke, field, high, [])) ?? (yield* plain(line, field, high));
  return last ? answer(last, site) : { ok: false, why: 'no-room' };
}

/**
 * True when a track with the shape of the line can be built, not only a plain round: for measuring. `notes` gets
 * what stood in the way of each try.
 */
export function followsLine(stroke, site, notes = []) {
  return !!cleanStroke(stroke, site, SHORTEST_STROKE) && !!whole(shaped(stroke, makeField(site), [], notes));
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
  if (!('state' in park)) return whole(trackSteps(stroke, park, high));
  return whole(trackWork(stroke, park, high));
}

/**
 * The same as `trackOf` for a park, in small steps. The answer is kept: the park asks first whether a line can be
 * built and then builds it, the same question twice in a row.
 * @param {[number, number][]} stroke @param {import('../../contracts.js').Park} park @param {number[]} [high]
 * @returns {Generator<void, import('../../contracts.js').Tracked>}
 * @yields {void}
 */
export function* trackWork(stroke, park, high = []) {
  const { island, open, rides, things, paths, trains } = park.state;
  const key = JSON.stringify([stroke, high, island, open, rides, things, [...paths], trains ?? []]);
  if (key !== asked.key) {
    const site = siteOf(park);
    yield;
    const answer = yield* trackSteps(stroke, site, high);
    asked = { key, answer };
  }
  return asked.answer;
}

/** Every place in the middle of its neighbours, `SOFT` to each side, at about the size that the curve had. */
function softened(ring) {
  const n = ring.length;
  const out = ring.map((_, i) => {
    let x = 0;
    let y = 0;
    for (let j = -SOFT; j <= SOFT; j++) {
      const p = ring[((i + j) % n + n) % n];
      x += p[0];
      y += p[1];
    }
    return [x / (2 * SOFT + 1), y / (2 * SOFT + 1)];
  });
  const grow = Math.min(1.5, lengthOf(ring, true) / lengthOf(out, true));
  const [mx, my] = middleOf(out);
  return out.map(([x, y]) => [mx + (x - mx) * grow, my + (y - my) * grow]);
}
