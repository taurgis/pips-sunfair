/**
 * @file From one stroke of a finger to a railway that can be saved, in small steps so that the ghost can follow the
 * finger (docs/rides/park-train.md, "Laying the track"). The same stroke on the same ground gives the same rails.
 */
import { N, TILES } from '../../shared/iso.js';
import { HALT, LEAST_STOPS, MOST_STOPS } from './constants.js';
import { PATH, markCrossings } from './ground.js';
import { CORRIDOR, WIDE, fieldOf, route, searchRoom } from './route.js';
import { allSpots, pickStops } from './stops.js';
import { SHORTEST, cleanStroke } from './stroke.js';
import { clipped, entry } from './way.js';

/** @typedef {import('./stops.js').Spot} Spot */
/**
 * The railway as it is saved, without its number and ticks, with the new path tiles that lead to its platforms.
 * @typedef {{ ok: true, way: number[], closed: boolean, stops: { at: number, side: 1|-1, gate: number }[], ways: number[] } |
 *   { ok: false, why: 'too-short'|'no-room', where?: [number, number] }} Designed
 */

/** A long leg is searched in pieces of about so many tiles of the line. */
const PIECE = 12;

/** The line from stop `a` to stop `b`. */
function legOf(points, a, b) {
  const n = points.length;
  const length = b.s > a.s ? b.s - a.s : b.s - a.s + n;
  return Array.from({ length: length + 1 }, (_, k) => points[(a.s + k) % n]);
}

/** Marks what the rails and bends of a piece of way take, and gives false when one of them was taken already. */
function claim(used, steps) {
  for (const [from, dir, tile] of steps) {
    if (used[tile] === 1) return false;
    used[tile] = 1;
    for (const corner of clipped(from, dir)) {
      if (used[corner] === 1) return false;
      used[corner] = 2;
    }
  }
  return true;
}

/**
 * New tiles of rail along a line, each with the tile before and the direction into it. It follows the line in pieces;
 * `reach` is how far it may stray, `piece` how far apart it looks at the line again. With a `goal`, the step that
 * arrives there is not part of the answer: the goal is laid already. Without one it ends near the end of the line.
 * When there is no room, `map.used` is as before.
 * @param {{ ground: Uint8Array, used: Uint8Array, end: number, hold?: number, within?: number }} map
 * @param {ReturnType<typeof searchRoom>} room
 * @param {[number, number][]} line @param {{ tile: number, dir: number, straight: boolean }} from
 * @param {{ tile: number, dir: number }|null} goal @param {number} reach @param {number} [piece]
 * @yields {void}
 * @returns {Generator<void, [number, number, number][]|null>}
 */
export function* leg(map, room, line, from, goal, reach, piece = PIECE) {
  fieldOf(line, room.field, reach);
  const before = map.used.slice();
  const steps = [];
  const near = ([x, y]) => ({ near: Math.floor(y) * N + Math.floor(x) });
  let at = from;
  for (let k = piece; ; k += piece) {
    const last = k >= line.length - piece / 2;
    const aim = last ? goal ?? near(line[line.length - 1]) : near(line[k]);
    const found = yield* route(map, room, at, aim);
    if (!found) {
      // A point of the line inside a ride or the sea is left out.
      if (!last) continue;
      break;
    }
    const part = found.slice(1).map(([tile, dir], i) => /** @type {[number, number, number]} */ ([found[i][0], dir, tile]));
    if (!last) {
      if (!claim(map.used, part)) break;
      steps.push(...part);
      const [tile, dir] = found[found.length - 1];
      at = { tile, dir, straight: false };
      continue;
    }
    const arrive = goal ? part.pop() : null;
    if (!claim(map.used, part) || (arrive && clipped(arrive[0], arrive[1]).some((corner) => map.used[corner] === 1))) break;
    return [...steps, ...part];
  }
  map.used.set(before);
  return null;
}

/**
 * The way through all stops in their order, or the leg that found no room.
 * @yields {void}
 */
function* lay(map, room, points, stops, closed, reach) {
  const { used } = map;
  used.fill(0);
  for (const stop of stops) for (const tile of [...stop.rails, ...stop.platform]) used[tile] = 1;
  const way = [];
  const at = [];
  for (let k = 0; k < stops.length; k++) {
    const stop = stops[k];
    at.push(way.length);
    way.push(...stop.rails.map((tile) => entry(tile, stop.dir)));
    if (k === stops.length - 1 && !closed) break;
    const next = stops[(k + 1) % stops.length];
    const from = { tile: stop.rails[HALT - 1], dir: stop.dir, straight: true };
    const steps = yield* leg(map, room, legOf(points, stop, next), from, { tile: next.rails[0], dir: next.dir }, reach);
    if (!steps) return { failed: k };
    way.push(...steps.map(([, dir, tile]) => entry(tile, dir)));
  }
  return { way, at };
}

/** The ground with the paths that will grow to the platforms, which the rails may then cross, but not at a gate. */
function withLanes(ground, stops, barred) {
  const out = ground.slice();
  for (const { lane } of stops) for (const tile of lane) out[tile] = PATH;
  for (let tile = 0; tile < TILES; tile++) out[tile] &= ~12;
  markCrossings(out, [...barred, ...stops.map((stop) => stop.gate)]);
  return out;
}

/**
 * One go with the stops that are picked: a loop, or a line when a loop has no room somewhere.
 * @yields {void}
 */
function* attempt(input, stroke, how, bad) {
  const { ground, barred, pins } = input;
  const { points } = stroke;
  const closed = stroke.closed && !how.open;
  if (how.spots === WIDELY && !input.wide) input.wide = yield* allSpots(input.ground, points, stroke.closed, input.gates, WIDELY);
  const spots = how.spots === WIDELY ? input.wide : input.spots;
  const stops = pickStops(ground, spots.filter((spot) => !bad.has(spot.rails[0] * 8 + spot.dir)), points.length, closed, pins, how.most);
  if (!stops.length) return { failed: points[Math.floor(points.length / 2)] };
  const map = { ground: withLanes(ground, stops, barred), used: new Uint8Array(TILES), end: -1 };
  const laid = yield* lay(map, input.room, points, stops, closed, how.reach);
  if (!('failed' in laid)) return { laid, stops, closed };
  const k = laid.failed;
  if (closed && stops.length > 1) {
    // The piece that has no room stays open, and the train goes to and fro.
    const turned = [...stops.slice(k + 1), ...stops.slice(0, k + 1)];
    const line = yield* lay(map, input.room, points, turned, false, how.reach);
    if (!('failed' in line)) return { laid: line, stops: turned, closed: false };
  }
  const next = stops[(k + 1) % stops.length];
  const line = legOf(points, stops[k], next);
  return { failed: line[Math.floor(line.length / 2)], give: [next, stops[k]] };
}

/** Where stops are looked for: close by the line and along it, or further off and at an angle to it. */
const CLOSELY = { reach: 5, fit: 0.7 };
const WIDELY = { reach: 14, fit: 0 };

/** What is tried, one after the other, until a railway fits: as drawn, with fewer stops, further off, and as a line. */
const HOW = [
  { most: MOST_STOPS, reach: CORRIDOR, spots: CLOSELY, times: 3 },
  { most: LEAST_STOPS + 1, reach: CORRIDOR, spots: CLOSELY, times: 2 },
  { most: LEAST_STOPS, reach: WIDE, spots: WIDELY, times: 3 },
  { most: LEAST_STOPS, reach: WIDE, spots: WIDELY, times: 2, open: true },
];
/** When the whole line has no room, a part of it becomes a line: from where, and how much of it. */
const PARTS = [[0, 0.75], [0.25, 0.75], [0.5, 0.75], [0.75, 0.75], [0, 0.5], [0.25, 0.5], [0.5, 0.5], [0.75, 0.5]];

/**
 * @param {{ ground: Uint8Array, barred: number[], gates: number[], line: [number, number][], pins?: [number, number][] }} input
 *   `ground`: the bits of ground.js; `barred`: tiles where rails may not cross a path; `gates`: of the rides;
 *   `pins`: where stops stood before
 * @yields {void}
 * @returns {Generator<void, Designed>}
 */
export function* design(input) {
  const stroke = cleanStroke(input.line);
  if (!stroke) return { ok: false, why: 'too-short' };
  const whole = yield* along(input, stroke);
  if (whole.ok) return whole;
  const n = stroke.points.length;
  for (const [start, share] of PARTS) {
    const from = Math.floor(start * n);
    if (!stroke.closed && from + share * n > n) continue;
    const points = Array.from({ length: Math.floor(share * n) }, (_, k) => stroke.points[(from + k) % n]);
    if (points.length <= SHORTEST) continue;
    const part = yield* along(input, { points, closed: false }, true);
    if (part.ok) return part;
  }
  return whole;
}

/**
 * The railway along one line, as far as `HOW` goes; with `once` only its first way.
 * @yields {void}
 */
function* along(input, stroke, once = false) {
  const bad = new Set();
  const spots = yield* allSpots(input.ground, stroke.points, stroke.closed, input.gates, once ? WIDELY : CLOSELY);
  const settled = { ...input, room: searchRoom(), spots, wide: once ? spots : null };
  let failed;
  for (const how of once ? [HOW[2]] : HOW) {
    if (how.open && !stroke.closed) continue;
    for (let k = 0; k < how.times; k++) {
      const made = yield* attempt(settled, stroke, how, bad);
      yield;
      if (made.laid) {
        const { laid, stops, closed } = made;
        return {
          ok: /** @type {const} */ (true), way: laid.way, closed, ways: [...new Set(stops.flatMap((stop) => stop.lane))],
          stops: stops.map((stop, i) => ({ at: laid.at[i], side: stop.side, gate: stop.gate })),
        };
      }
      failed = made.failed;
      if (!made.give) break;
      const stop = made.give[k % 2];
      bad.add(stop.rails[0] * 8 + stop.dir);
    }
    bad.clear();
  }
  return { ok: false, why: 'no-room', where: failed };
}
