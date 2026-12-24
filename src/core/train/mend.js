/**
 * @file Changing rails that lie there already: a new piece from rail to rail, more rails from an end of a line, and a
 * stop pulled to another place (docs/rides/park-train.md, "Changing"). What is not drawn over stays tile for tile.
 */
import { N, TILES } from '../../shared/iso.js';
import { HALT, LEAST_STOPS, MOST_STOPS } from './constants.js';
import { leg } from './leg.js';
import { LIE, PATH, markCrossings } from './ground.js';
import { CORRIDOR, WIDE, searchRoom } from './route.js';
import { settle, spotAt } from './stops.js';
import { dirIn, entry, haltOf, straightAt, tileIn, tilesOf } from './way.js';

/** @typedef {import('../../contracts.js').Train} Train */
/** @typedef {{ way: number[], closed?: boolean, stops: Train['stops'] }} Lay Rails as they lie or as they will. */
/** @typedef {{ ground: Uint8Array, barred: number[], gates: number[] }} Ground */
/** @typedef {Lay & { closed: boolean, ways: number[] }} Mended */

/** A finger is on the rails when it is at most so far from the middle of a tile of them. */
export const ON_RAILS = 1.3;
/** Two stops begin at least so many tiles of rail apart. */
const APART = 11;
/** So many tiles of the old rails on either side are given up too, when the new piece cannot start where the finger did. */
const MARGINS = [0, 2, 5];
/** A new piece is short and meant as drawn: how far it may stray and how often it looks at the line, close first. */
const TRIES = [[CORRIDOR, 4], [CORRIDOR, 9], [WIDE, 99]];

/** The tile of the way nearest to a point: its place `k`, and how far its middle is. */
export function onRails(way, [x, y]) {
  let best = { k: 0, far: Infinity };
  for (let k = 0; k < way.length; k++) {
    const tile = tileIn(way[k]);
    const [a, b] = [(tile % N) + 0.5 - x, Math.floor(tile / N) + 0.5 - y];
    const far = Math.sqrt(a * a + b * b);
    if (far < best.far) best = { k, far };
  }
  return best;
}

/** The ground with these lanes as paths, and the crossings marked anew. */
function crossed(ground, barred, lanes = []) {
  const out = ground.slice();
  for (const tile of lanes) out[tile] = PATH;
  for (let tile = 0; tile < TILES; tile++) out[tile] &= ~12;
  markCrossings(out, barred);
  return out;
}

/** The same rails driven the other way round. */
function turned(way, closed) {
  const n = way.length;
  return way.map((_, i) => {
    const k = n - 1 - i;
    return entry(tileIn(way[k]), (dirIn(way[k + 1 < n ? k + 1 : closed ? 0 : k]) + 4) % 8);
  });
}

/**
 * Every place for a stop on rails that lie there: six straight tiles on grass, with a free platform beside them.
 * @param {Uint8Array} ground @param {Lay} lay
 */
function halts(ground, lay) {
  const { way, closed } = lay;
  const n = way.length;
  const own = tilesOf({ ...lay, stops: [] });
  const rails = new Set([...own.rails, ...own.corners]);
  const found = [];
  for (let k = 0; k < (closed ? n : n - HALT + 1); k++) {
    if (!straightAt(lay, k)) continue;
    const dir = dirIn(way[k]);
    const first = tileIn(way[k]);
    for (const side of /** @type {(1|-1)[]} */ ([1, -1])) {
      const spot = spotAt(ground, first % N, Math.floor(first / N), dir, side);
      if (!spot || spot.rails.some((tile, i) => tile !== tileIn(way[(k + i) % n])) || spot.platform.some((tile) => rails.has(tile))) continue;
      found.push({ s: k, dir, side, ...spot, cost: 0 });
    }
  }
  return found;
}

/** Gives a place on the rails its gate and its path, or null. `others`: the stops that stay. */
function fit(input, lay, spot, others) {
  const n = lay.way.length;
  const apart = (stop) => {
    const d = Math.abs(stop.at - spot.s);
    return lay.closed ? Math.min(d, n - d) : d;
  };
  if (others.some((stop) => apart(stop) < APART)) return null;
  const own = tilesOf({ ...lay, stops: [] });
  const ground = input.ground.slice();
  const crossings = [];
  for (const tile of [...own.rails, ...own.corners]) {
    if (ground[tile] & PATH) crossings.push(tile);
    else ground[tile] = 0;
  }
  // The rails of the spot itself are grass to it.
  for (const tile of spot.rails) ground[tile] = LIE;
  const taken = new Set([...crossings, ...others.flatMap((stop) => [...haltOf(lay, stop).platform, stop.gate])]);
  const barred = new Set(input.barred);
  const found = { ...spot };
  if (!settle(ground, found, taken) || barred.has(found.gate) || found.lane.some((tile) => barred.has(tile))) return null;
  return { stop: { at: found.s, side: found.side, gate: found.gate }, lane: found.lane };
}

/**
 * Adds stops until there are so many, each as far from the others as it can be; `on`: only where this says so.
 * @param {Ground} input @param {Lay} lay @param {(at: number) => boolean} [on]
 * @yields {void}
 * @returns {Generator<void, { stops: Train['stops'], ways: number[] }>}
 */
function* stopUp(input, lay, want, on = () => true) {
  const stops = [...lay.stops];
  const lanes = [];
  const all = halts(input.ground, lay).filter((spot) => on(spot.s));
  const n = lay.way.length;
  const room = (spot) => Math.min(n, ...stops.map((stop) => {
    const d = Math.abs(stop.at - spot.s);
    return lay.closed ? Math.min(d, n - d) : d;
  }));
  while (stops.length < want) {
    yield;
    const made = all.map((spot) => ({ spot, far: room(spot) })).sort((a, b) => b.far - a.far || a.spot.s - b.spot.s).slice(0, 40)
      .map((found) => fit(input, lay, found.spot, stops)).find(Boolean);
    if (!made) break;
    stops.push(made.stop);
    lanes.push(...made.lane);
  }
  return { stops: stops.sort((a, b) => a.at - b.at), ways: lanes };
}

/**
 * New rails from an end of what is kept to the goal, clear of everything else of it. Null when there is no room.
 * @param {Ground} input @param {number[][]} pieces the runs of the old way that stay
 * @param {Lay['stops']} stops @param {number[]} platforms of those stops
 * @param {[number, number][]} points @param {number} from the entry it starts at
 * @param {number|null} goal the entry it is to arrive at, or null for the end of the line
 * @param {boolean} straight a stop ends at `from`
 * @yields {void}
 * @returns {Generator<void, number[]|null>}
 */
function* grow(input, pieces, stops, platforms, points, from, goal, straight) {
  const used = new Uint8Array(TILES);
  const owns = pieces.map((way) => tilesOf({ way, stops: [] }));
  for (const own of owns) for (const tile of own.corners) used[tile] = 2;
  for (const tile of [...owns.flatMap((own) => own.rails), ...platforms]) used[tile] = 1;
  const barred = [...input.barred, ...stops.map((stop) => stop.gate)];
  const map = { ground: crossed(input.ground, barred), used, end: -1, hold: 0.3, within: 1, pass: 1.6 };
  const room = searchRoom();
  const at = { tile: tileIn(from), dir: dirIn(from), straight };
  const aim = goal === null ? null : { tile: tileIn(goal), dir: dirIn(goal) };
  let steps = null;
  for (const [reach, every] of TRIES) {
    steps = yield* leg(map, room, points, at, aim, reach, [every]);
    if (steps) break;
  }
  return steps && steps.map(([, dir, tile]) => entry(tile, dir));
}

/**
 * The runs of the old way that stay when what lies between `from` and `to` is drawn anew: `head` ends at `from`, and on
 * a loop goes round from `to`. With the stops that stay whole, at their old places.
 * @param {Lay} lay @param {number} from @param {number} to
 */
function cut({ way, closed, stops }, from, to) {
  const n = way.length;
  if (closed) {
    const gone = (to - from + n) % n;
    if (gone < 2 || n - gone < HALT) return null;
    const head = Array.from({ length: n - gone + 1 }, (_, i) => way[(to + i) % n]);
    return { head, tail: [], stays: stops.filter((stop) => (stop.at - to + n) % n + HALT <= head.length) };
  }
  if (to - from < 2) return null;
  return { head: way.slice(0, from + 1), tail: way.slice(to), stays: stops.filter((stop) => stop.at + HALT - 1 <= from || stop.at >= to) };
}

/**
 * A line from rail to rail takes the place of the piece between its ends; on a loop, of the shorter way round.
 * @param {Ground} input @param {Lay} train @param {[number, number][]} drawn points a tile apart
 * @yields {void}
 * @returns {Generator<void, Mended|null>}
 */
export function* change(input, train, drawn) {
  const { way } = train;
  const closed = Boolean(train.closed);
  const n = way.length;
  let a = onRails(way, drawn[0]).k;
  let b = onRails(way, drawn[drawn.length - 1]).k;
  let points = drawn;
  if (closed ? (b - a + n) % n > (a - b + n) % n : a > b) {
    [a, b] = [b, a];
    points = [...drawn].reverse();
  }
  for (const margin of MARGINS) {
    const from = closed ? (a - margin + n) % n : Math.max(0, a - margin);
    const to = closed ? (b + margin) % n : Math.min(n - 1, b + margin);
    const old = cut(train, from, to);
    if (!old) continue;
    const { head, tail, stays } = old;
    const platforms = stays.flatMap((stop) => haltOf(train, stop).platform);
    const straight = stays.some((stop) => (stop.at + HALT - 1) % n === from);
    const fresh = yield* grow(input, [head, tail], stays, platforms, points, head[head.length - 1], closed ? head[0] : tail[0], straight);
    if (!fresh) continue;
    const next = [...head, ...fresh, ...tail];
    const moved = (at) => {
      if (closed) return (at - to + n) % n;
      return at < head.length ? at : at - to + head.length + fresh.length;
    };
    const stops = stays.map((stop) => ({ ...stop, at: moved(stop.at) })).sort((p, q) => p.at - q.at);
    const made = yield* stopUp(input, { way: next, closed, stops }, LEAST_STOPS);
    if (made.stops.length >= LEAST_STOPS) return { way: next, closed, stops: made.stops, ways: made.ways };
  }
  return null;
}

/**
 * A line from an end of a line that is no loop makes it longer; back to the other end makes a loop of it.
 * @param {Ground} input @param {Lay} train @param {[number, number][]} drawn
 * @yields {void}
 * @returns {Generator<void, Mended|null>}
 */
export function* extend(input, train, drawn) {
  const closed = Boolean(train.closed);
  const atStart = onRails(train.way, drawn[0]).k < train.way.length / 2;
  const old = atStart ? turned(train.way, closed) : train.way;
  const n = old.length;
  const home = onRails(old.slice(0, 3), drawn[drawn.length - 1]);
  const loop = home.far <= ON_RAILS;
  const platforms = train.stops.flatMap((stop) => haltOf(train, stop).platform);
  const straight = train.stops.some((stop) => (atStart ? stop.at === 0 : stop.at + HALT === n));
  const fresh = yield* grow(input, [old], train.stops, platforms, drawn, old[n - 1], loop ? old[0] : null, straight);
  if (!fresh || !fresh.length) return null;
  /* The way it is driven stays, or every platform of a stop would slide along the rails. */
  const way = atStart ? turned([...old, ...fresh], loop) : [...old, ...fresh];
  const stops = atStart ? train.stops.map((stop) => ({ ...stop, at: stop.at + fresh.length })) : train.stops;
  const want = Math.min(MOST_STOPS, stops.length + 1);
  const made = yield* stopUp(input, { way, closed: loop, stops }, want, (at) => (atStart ? at < fresh.length : at >= n - 1));
  return { way, closed: loop, stops: made.stops, ways: made.ways };
}

/**
 * A stop goes to the place on its rails nearest to a point.
 * @param {Ground} input @param {Lay} train @param {number} index of the stop @param {[number, number]} point
 * @yields {void}
 * @returns {Generator<void, Mended|null>}
 */
export function* shift(input, train, index, [x, y]) {
  const others = train.stops.filter((_, i) => i !== index);
  const far = (spot) => {
    const tile = spot.rails[2];
    const [a, b] = [(tile % N) + 0.5 - x, Math.floor(tile / N) + 0.5 - y];
    return a * a + b * b;
  };
  const all = halts(input.ground, train).sort((p, q) => far(p) - far(q) || p.s - q.s);
  for (let i = 0; i < all.length; i++) {
    if (i % 8 === 7) yield;
    const made = fit(input, train, all[i], others);
    if (!made) continue;
    const stops = [...others, made.stop].sort((a, b) => a.at - b.at);
    return { way: train.way, closed: Boolean(train.closed), stops, ways: made.lane };
  }
  return null;
}
