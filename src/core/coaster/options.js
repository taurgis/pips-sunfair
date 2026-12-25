/**
 * @file Every station on every good place of the curve of a line, the best first. Where it can stand does not
 * depend on the pieces that the line asks for, so it is looked up once for all the tries with the same curve.
 */
import { costsOf, placesFor, pushed, stationsOn, unlike } from './fit.js';
import { clamp, nearest } from './maths.js';
import { movedBy, reversed, topOf } from './marks.js';
import { moved } from './ring.js';
import { LIFT_ROUND, RAIL, TAN28, TOP_MIN } from './rules.js';
import { lengthOf } from './stroke.js';

// How many places and sizes of the curve are looked at for a station, and how many stations on each: first few, and
// for pieces that find no room among those, many
const LOOKS = { near: [10, 3], wide: [30, 8] };
export const LIKE = 2; // tiles: a curve that has gone further than this from the line, on average, is not that line
const PLACED = 0.9; // what a tile between a sign and its piece counts for in the choice of a station

/** The lift that a curve of this length is given first: worth riding, but never most of the round. */
const liftFor = (long) => clamp(nearest((2.6 + long / 20) * 4) / 4, TOP_MIN, Math.max(TOP_MIN, RAIL + (0.4 * long - LIFT_ROUND) * TAN28));

/** The stations of a curve, by curve: a curve is made for one question about one park, so it goes with it. */
const kept = { near: new WeakMap(), wide: new WeakMap() };

/**
 * @yields {void}
 */
function* stationsFor(base, field, notes, look) {
  const known = kept[look].get(base);
  const [places, each] = LOOKS[look];
  if (known) return known;
  const costs = costsOf(field);
  yield;
  const out = [];
  for (const place of yield* placesFor(base, costs, places)) {
    const ring = yield* pushed(place.ring, costs);
    const shape = moved(base, place.times, place.dx, place.dy);
    if (unlike(ring, shape) > LIKE) {
      notes.push('no-land');
      continue;
    }
    const long = lengthOf(ring, true);
    const stations = yield* stationsOn(ring, field, TOP_MIN, each);
    if (!stations.length) notes.push('no-station');
    // a child sees at once that the coaster is smaller than the line: that counts for more than a place to the side
    const size = place.times < 1 ? (1 - place.times) * 40 : (place.times - 1) * 20;
    const away = (Math.abs(place.dx) + Math.abs(place.dy)) * 0.6;
    for (const station of stations) {
      out.push({ ring, shape, long, wanted: liftFor(long), station, rank: station.score + place.cost * 3 + size + away });
    }
    yield;
  }
  kept[look].set(base, out);
  return out;
}

/** The same curve ridden the other way, one for each. */
const backs = new WeakMap();
function backOf(base) {
  if (!backs.has(base)) backs.set(base, [base[0], ...base.slice(1).reverse()]);
  return backs.get(base);
}

/**
 * The stations with their rank for these pieces: a looping belongs where it was drawn, so the station goes elsewhere.
 * @yields {void}
 */
function* rankedFor(base, field, notes, pieces, look) {
  const top = topOf(pieces);
  return (yield* stationsFor(base, field, notes, look)).map((one) => {
    const off = pieces.length ? movedBy(pieces, (one.station.i - 2) / one.ring.length, one.long, top) : 0;
    return { ...one, pieces, rank: one.rank + off * PLACED };
  });
}

/**
 * What can be tried for a curve, the best first; `bothWays` also has it ridden the other way.
 * @yields {void}
 */
export function* optionsFor(base, field, notes, pieces = [], bothWays = false, look = 'near') {
  const options = yield* rankedFor(base, field, notes, pieces, look);
  if (bothWays) {
    field.setHome(null);
    options.push(...yield* rankedFor(backOf(base), field, notes, reversed(pieces), look));
  }
  return options.sort((a, b) => a.rank - b.rank);
}
