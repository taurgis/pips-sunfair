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
import { stationed, unlike } from './fit.js';
import { heightsFor } from './heights.js';
import { clamp, nearest, whole } from './maths.js';
import { bareAt, dryAt, endsAt, opened, roomAt, shifted, tightAt } from './mend.js';
import { clearing, fitsPark } from './fits.js';
import { LIKE, optionsFor } from './options.js';
import { liftLength } from './profile.js';
import { drawnPart, moved, ringOf, softened, spaced } from './ring.js';
import { cleanStroke, lengthOf } from './stroke.js';
import { stationStart } from './station.js';
import { COARSE, FINE, WIDE, plainRounds, roundFor } from './plain.js';
import { siteOf } from './site.js';
import { SORTS } from './sorts.js';
import { fromPoints, lineSteps, lowOf, pieceSteps, remember } from './track.js';
import { levelsOf, placed, roundFor as longFor, topOf, turnsFor, wantedFor, within } from './marks.js';
import { pieceFaults } from './pieced.js';
import { splashed } from './refit.js';
import { thirsty } from './splash.js';
import { readSigns } from './signs.js';
import { CEILING, SHORTEST_STROKE, STATION, STEP, TOP_MAX, TOP_MIN } from './rules.js';

/** @typedef {import('./sorts.js').Sort} Sort */

export { fromPoints as readTrack };
export { SORTS, sortFor, sortOf } from './sorts.js';
export { keyOf } from './track.js';
export { frontAfter, frontAt, pointAt, trainAt } from './ride.js';
export { nextPiece } from './refit.js';
export { lakePlace, smallPond } from './splash.js';
export { plainWay, standing } from './standing.js';
export { longSpans, supportsOf } from './supports.js';
export { makeField } from './field.js';

const MENDS = 4; // how often a curve is mended before it is given up
const ATTEMPTS = 24; // how many stations and hills are tried before a plain round is taken
const PIECE_MENDS = 2; // with pieces more hardly ever helps, and each costs a try
const SOFT_ATTEMPTS = 10; // tries for the softened line: it costs the same again, and most lines that fit fit early
const NEAR = 3; // tiles from the middle of the line to the middle of a plain round
const TRIES = 40; // how many plain rounds are built before there is no room

/** The height of the lift that suits a line of this length. */
const topFor = (line) => clamp(2.6 + lengthOf(line, true) / 20, 4, TOP_MAX);

/** The straights that every round from a station has: station and lift, and the brakes at the end. */
function ends(station, top, straightIn) {
  const from = stationStart(station);
  const straight = STATION + (station.shed ?? 0) + liftLength(top) + 0.75;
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

/**
 * A way as samples along the flat, with the heights it can have, or what stands in their way.
 *
 * @yields {void}
 */
function* sampled(way, top, field, pulls, asked) {
  const line = evenly(way, STEP);
  const xs = line.map((p) => p[0]);
  const ys = line.map((p) => p[1]);
  const pieces = asked ? placed(asked.pieces, { xs, ys }, asked.turned, top, field)?.pieces : [];
  if (!pieces) return { xs, ys, pieces: [], hs: 'pieces' };
  return { xs, ys, pieces, hs: yield* heightsFor(xs, ys, top, field, pulls, levelsOf(pieces)) };
}

/**
 * The track over a way when it keeps the table and the park takes it; else `why` not, and the track it was.
 *
 * @yields {void}
 */
function* judged(way, station, top, field, pulls = [], asked = null) {
  const { xs, ys, hs, pieces } = yield* sampled(way, top, field, pulls, asked);
  if (typeof hs === 'string') return { why: hs, track: null };
  yield;
  const base = yield* lineSteps(xs, ys, hs, field.shed ? { sort: /** @type {'ferry'} */ (field.sort.name), shed: field.shed } : undefined);
  yield;
  // what holds it up is looked at with its pieces in it
  const faults = yield* faultsSteps(base, field, { first: true, posts: !pieces.length });
  yield;
  if (faults.length) return { why: faults[0], track: base };
  // the saved points round the way off a little: the pieces come where they were planned on it
  const times = base.length / (xs.length * STEP);
  const track = yield* pieceSteps(base, pieces.map((one) => ({ ...one, at: Math.floor(one.at * times * 16 + 0.5) / 16 })));
  if (pieces.length) {
    const wrong = yield* pieceFaults(track, field);
    if (wrong.length) return { why: wrong[0], track: wrong[0] === 'piece-supports' ? base : null };
  }
  return { why: fitsPark(track, station, field.site) ? '' : 'park', track };
}

/**
 * The track over a way, mended where it does not pass: only the piece at fault moves. Gives the track and how to
 * build it again with other hills, or null.
 * @yields {void}
 */
function* mended(way, station, top, field, notes, asked) {
  const begin = STATION + field.shed;
  const open = (from, tight) => opened(from, tight, begin);
  const laid = (from, aside) => shifted(from, aside, begin);
  let now = way;
  let aside = [];
  const rounds = [];
  let last = '';
  for (let k = 0; k <= (asked ? PIECE_MENDS : MENDS); k++) {
    const { why, track } = yield* judged(laid(now, aside), station, top, field, [], asked);
    last = why;
    if (!why) {
      // a pulled hill is mended the same way
      const again = function* (other, pulls) {
        const seen = yield* judged(laid(rounds.reduce(open, way), aside), station, other, field, pulls, asked);
        return seen.why ? null : seen.track;
      };
      return { track, again };
    }
    if (why === 'park') break;
    // without heights, only the low ends can say where they are in the way
    const tight = track ? tightAt(track) : [];
    const room = track ? roomAt(track, field) : why.endsWith('-blocked') ? endsAt(laid(now, aside), field, top) : [];
    const off = !track || tight.length || room.length ? [] : bareAt(track, field);
    if (!tight.length && !room.length && !off.length) break;
    if (tight.length) {
      now = open(now, tight);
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

/** Whether a child waits for one of these: a looping, a corkscrew, a snail, a steep drop. */
const waitedFor = (pieces) => pieces.some(({ kind }) => kind !== 'hops');

/**
 * A track with the shape of the line, or null. `notes` gets what stood in the way of each try.
 *
 * @yields {void}
 */
function* followed(base, field, high, notes, attempts = ATTEMPTS, asWanted = [], look = 'plain') {
  let tries = 0;
  const least = asWanted.length ? Math.max(TOP_MIN, topOf(asWanted)) : TOP_MIN;
  for (let handful = 0; ; handful++) {
    const options = yield* optionsFor(base, field, notes, asWanted, waitedFor(asWanted), look, handful);
    if (!options) return null;
    for (const { ring, shape, wanted, station, pieces } of options) {
      field.setHome(station);
      const way = yield* stationed(ring, station);
      if (unlike(way, shape) > LIKE) {
        notes.push('station-bends-it');
        continue;
      }
      if (pieces.length && lengthOf(way, true) < longFor(pieces, field.shed)) {
        notes.push('pieces-short');
        continue;
      }
      const asked = pieces.length ? { pieces, turned: (station.i - 2) / ring.length } : null;
      for (const top of wanted > least ? [wanted, least] : [least]) {
        const at = { ...station, top };
        field.setHome(at);
        // a way that already runs into the sea or into something is not worth the work of a try
        if (pieces.length && !dryAt(way, field, top)) continue;
        if (tries++ >= attempts) return null;
        const found = yield* mended(way, at, top, field, notes, asked);
        if (found) return yield* pulled(found.track, at, field, top, high, found.again);
      }
    }
  }
}

/**
 * The way of a line with the pieces that its signs stand for: all of them, or as many as the park has room for.
 * `own` is the way as a ring, when it is long enough to be one by itself: the plain tries go on with the same.
 *
 * @yields {void}
 */
function* withPieces(way, own, signs, field, high, notes) {
  const long = lengthOf(way);
  // little more than a looping by itself: there has to be a way to it and from it
  const line = own ? way : moved(way, (SHORTEST_STROKE + 1) / Math.max(0.5, long));
  const ring = own ?? ringOf(line);
  if (!ring) return null;
  const all = wantedFor(signs, long, drawnPart(line));
  const over = waitedFor(all);
  // made larger where it is too short for them, in a few sizes only: what is looked up for a ring is kept with it
  const sizes = new Map();
  const ringFor = (pieces) => {
    const need = longFor(pieces, field.shed) + 1;
    const now = lengthOf(ring, true);
    if (now >= need) return ring;
    const times = Math.min(1.7, Math.ceil(need / now * 8) / 8);
    if (!sizes.has(times)) sizes.set(times, spaced(moved(ring, times)));
    return sizes.get(times);
  };
  const count = { steps: 0 };
  for (const [pieces, look, attempts] of turnsFor(all, over)) {
    const search = followed(ringFor(pieces), field, high, notes, attempts, pieces, look);
    const found = yield* within(search, all, count);
    if (found) return found;
    notes.push('fewer');
  }
  return null;
}

/**
 * The shape of the line, or else the same with its small wiggles taken out.
 *
 * @yields {void}
 */
function* shaped(stroke, field, high, notes) {
  const read = readSigns(stroke);
  const { way } = read;
  // a sign for a piece that this sort does not take stands for another
  const signs = read.signs.map((sign) => ({ ...sign, kind: field.sort.not[sign.kind] ?? sign.kind }));
  const own = signs.length && lengthOf(way) > SHORTEST_STROKE ? ringOf(way) : null;
  if (signs.length) {
    const found = yield* withPieces(way, own, signs, field, high, notes);
    if (found) return found;
    field.setHome(null);
  }
  const base = own ?? ringOf(stroke);
  if (!base) return null;
  // after pieces that found no room a child has waited long enough: fewer places then
  const look = signs.length ? 'near' : 'plain';
  const first = yield* followed(base, field, high, notes, ATTEMPTS, [], look);
  if (first) return first;
  // only where there is room for a station at all: where there is none, softening does not help
  if (!notes.some((note) => note !== 'no-land' && note !== 'no-station')) return null;
  notes.push('softened');
  return yield* followed(softened(base), field, high, notes, SOFT_ATTEMPTS, [], look);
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
  remember(track.data, { ...track, data: { ...track.data, low: lowOf(track) } });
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
 * @param {Sort} [sort] a coaster, or what rides as one (sorts.js)
 * @returns {Generator<void, import('../../contracts.js').Tracked>}
 * @yields {void}
 */
export function* trackSteps(stroke, site, high = [], sort = SORTS.coaster) {
  const field = makeField(site);
  yield;
  const line = cleanStroke(stroke, site, SHORTEST_STROKE);
  if (!line) return { ok: false, why: 'too-short' };
  yield;
  // a boat looks for water beside its line first
  const to = sort.dark ? thirsty(stroke, field) : stroke;
  if (to !== stroke) {
    const wet = yield* built(to, line, field, high, sort);
    if (wet?.pieces?.some((piece) => piece.kind === 'splash')) return answer(wet, site);
  }
  const last = yield* built(stroke, line, field, high, sort);
  return last ? answer(last, site) : { ok: false, why: 'no-room' };
}

/**
 * The track of a line: its own shape first, with the longest hill after the station that it has room for; a plain
 * round only when that cannot be built. With its splash, where there is water for one.
 *
 * @yields {void}
 */
function* built(stroke, line, field, high, sort) {
  let last = null;
  for (const shed of sort.sheds) {
    field.lay(sort, shed);
    field.setHome(null);
    last ??= yield* shaped(stroke, field, high, []);
  }
  last ??= yield* plain(line, field, high);
  return last ? yield* splashed(last, field) : null;
}

/**
 * True when a track with the shape of the line can be built, not only a plain round: for measuring. `notes` gets
 * what stood in the way of each try.
 */
export function followsLine(stroke, site, notes = [], sort = SORTS.coaster) {
  return !!cleanStroke(stroke, site, SHORTEST_STROKE) && sort.sheds.some((shed) => {
    const field = makeField(site);
    field.lay(sort, shed);
    return !!whole(shaped(stroke, field, [], notes));
  });
}

/** The last question of a park and its answer. */
let asked = { key: '', answer: /** @type {any} */ (null) };

/**
 * @param {[number, number][]} stroke where the finger went, in tiles
 * @param {import('../../contracts.js').Park|import('../../contracts.js').TrackSite} park the park, or what it looks like to a track
 * @param {number[]} [high] how far each hill is pulled up (or down), in tiles; the first is the top of the lift
 * @param {Sort} [sort]
 * @returns {import('../../contracts.js').Tracked}
 */
export function trackOf(stroke, park, high = [], sort = SORTS.coaster) {
  if (!('state' in park)) return whole(trackSteps(stroke, park, high, sort));
  return whole(trackWork(stroke, park, high, sort));
}

/**
 * The same as `trackOf` for a park, in small steps. The answer is kept: the park asks first whether a line can be
 * built and then builds it, the same question twice in a row.
 * @param {[number, number][]} stroke @param {import('../../contracts.js').Park} park @param {number[]} [high]
 * @param {Sort} [sort]
 * @returns {Generator<void, import('../../contracts.js').Tracked>}
 * @yields {void}
 */
export function* trackWork(stroke, park, high = [], sort = SORTS.coaster) {
  const { island, open, rides, things, paths, water, trains } = park.state;
  const key = JSON.stringify([stroke, high, sort.name, island, open, rides, things, [...paths], [...(water ?? [])], trains ?? []]);
  if (key !== asked.key) {
    const site = siteOf(park);
    yield;
    const answer = yield* trackSteps(stroke, site, high, sort);
    asked = { key, answer };
  }
  return asked.answer;
}
