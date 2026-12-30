/**
 * @file Every station on every good place of the curve of a line, the best first. Where it can stand does not
 * depend on the pieces that the line asks for, so it is looked up once for all the tries with the same curve.
 */
import { costsOf, placesFor, pushed, stationsOn, unlike } from './fit.js';
import { clamp, nearest } from './maths.js';
import { movedBy, reversed, topOf } from './marks.js';
import { moved } from './ring.js';
import { liftLength } from './profile.js';
import { wetRound } from './splash.js';
import { LIFT_ROUND, RAIL, STATION, TAN28, TOP_MIN } from './rules.js';
import { lengthOf } from './stroke.js';

// How many places and sizes of the curve are looked at for a station, and how many stations on each, `at` a time: for a
// line without pieces; for pieces first fewer, as a finger is waiting, and where those have no room many, the best first.
const LOOKS = { plain: { places: 10, each: 3, at: 10 }, near: { places: 6, each: 3, at: 6 }, wide: { places: 30, each: 8, at: 5 } };
export const LIKE = 2; // tiles: a curve that has gone further than this from the line, on average, is not that line
const PLACED = 0.9; // what a tile between a sign and its piece counts for in the choice of a station
const DRY = 6; // and what it counts for that a boat finds no water from there

/** The lift that a curve of this length is given first: worth riding, but never most of the round. */
const liftFor = (long) => clamp(nearest((2.6 + long / 20) * 4) / 4, TOP_MIN, Math.max(TOP_MIN, RAIL + (0.4 * long - LIFT_ROUND) * TAN28));

/** The places and the stations of a curve, by curve: a curve is made for one question about one park, so it goes with it. */
const kept = { plain: new WeakMap(), near: new WeakMap(), wide: new WeakMap() };

/** @yields {void} */
function* lookedAt(base, field, look) {
  let known = kept[look].get(base);
  if (!known) {
    const costs = costsOf(field);
    yield;
    known = { costs, places: yield* placesFor(base, costs, LOOKS[look].places), stations: [] };
    kept[look].set(base, known);
  }
  return known;
}

/**
 * The stations on one place of a curve.
 * @yields {void}
 */
function* stationsAt(base, field, notes, place, costs, each) {
  const ring = yield* pushed(place.ring, costs);
  const shape = moved(base, place.times, place.dx, place.dy);
  if (unlike(ring, shape) > LIKE) {
    notes.push('no-land');
    return [];
  }
  const long = lengthOf(ring, true);
  const stations = yield* stationsOn(ring, field, TOP_MIN, each);
  if (!stations.length) notes.push('no-station');
  // a child sees at once that the coaster is smaller than the line: that counts for more than a place to the side
  const size = place.times < 1 ? (1 - place.times) * 40 : (place.times - 1) * 20;
  const away = (Math.abs(place.dx) + Math.abs(place.dy)) * 0.6;
  return stations.map((station) => ({ ring, shape, long, wanted: liftFor(long), station, rank: station.score + place.cost * 3 + size + away }));
}

/** The same curve ridden the other way, one for each. */
const backs = new WeakMap();
function backOf(base) {
  if (!backs.has(base)) backs.set(base, [base[0], ...base.slice(1).reverse()]);
  return backs.get(base);
}

/**
 * The stations of one handful of places with their rank for these pieces: a looping belongs where it was drawn, so the
 * station goes elsewhere. Null when there are no places left.
 * @yields {void}
 */
function* rankedFor(base, field, notes, pieces, look, handful) {
  const { each, at } = LOOKS[look];
  const { costs, places, stations } = yield* lookedAt(base, field, look);
  if (handful * at >= places.length) return null;
  const top = topOf(pieces);
  const out = [];
  for (let k = handful * at; k < Math.min(places.length, (handful + 1) * at); k++) {
    stations[k] ??= yield* stationsAt(base, field, notes, places[k], costs, each);
    for (const one of stations[k]) {
      const off = pieces.length ? movedBy(pieces, (one.station.i - 2) / one.ring.length, one.long, top, field.shed) : 0;
      // a boat likes a station from which its glide finds water
      const dry = field.sort.dark && !wetRound(one.ring, one.station.i, STATION + field.shed + liftLength(TOP_MIN), field) ? DRY : 0;
      out.push({ ...one, pieces, rank: one.rank + off * PLACED + dry });
    }
    yield;
  }
  return out;
}

/**
 * What can be tried for a curve, the best first; `bothWays` also has it ridden the other way. They come in handfuls,
 * `handful` 0 and on, until null.
 * @yields {void}
 */
export function* optionsFor(base, field, notes, pieces = [], bothWays = false, look = 'plain', handful = 0) {
  const options = yield* rankedFor(base, field, notes, pieces, look, handful);
  if (!options) return null;
  if (bothWays) {
    field.setHome(null);
    options.push(...(yield* rankedFor(backOf(base), field, notes, reversed(pieces), look, handful)) ?? []);
  }
  return options.sort((a, b) => a.rank - b.rank);
}
