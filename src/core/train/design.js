/**
 * @file From one stroke of a finger to a railway that can be saved, in small steps so that the ghost can follow the
 * finger (docs/rides/park-train.md, "Laying the track"). The same stroke on the same ground gives the same rails.
 *
 * The rails are laid along the line first. Then stops are made in them beside rides, so that looking for stops never
 * pulls the rails away from what was drawn.
 */
import { N } from '../../shared/iso.js';
import { HALT, LEAST_STOPS, MOST_STOPS } from './constants.js';
import { markCrossings } from './ground.js';
import { guide } from './guide.js';
import { halted } from './halts.js';
import { openNear } from './leg.js';
import { OUT, outward, rim } from './outer.js';
import { searchRoom } from './route.js';
import { shuttle } from './shuttle.js';
import { smooth } from './smooth.js';
import { allSpots } from './stops.js';
import { cleanStroke } from './stroke.js';
import { entry, lastIndex } from './way.js';

/** @typedef {import('./stops.js').Spot} Spot */
/** @typedef {import('./halts.js').Laid} Laid */
/**
 * The railway as it is saved, without its number and ticks, with the new path tiles that lead to its platforms.
 * @typedef {{ ok: true, way: number[], closed: boolean, stops: { at: number, side: 1|-1, gate: number }[], ways: number[] } |
 *   { ok: false, why: 'too-short'|'no-room', where?: [number, number], instead?: [number, number][] }} Designed
 */

/** @typedef {{ laid: Laid, stops: Spot[] }} Made */
/** @typedef {{ rough: { way: number[], closed: boolean } }} Rough What a ghost can show while the stops are looked for. */

/** A stop for about every so many tiles of rail, and two of them at least so far apart. */
const EVERY = 24;
const APART = 11;
/** From where round the island a half ring is offered. */
const HALVES = [0, 0.25, 0.5, 0.75];
/** Where stops are looked for: beside the rails and along them, then further off. */
const LOOKS = [{ reach: 3, fit: 0.7 }, { reach: 8, fit: 0.7 }, { reach: 16, fit: 0 }];
/** A line that is no loop may lose so much of itself beyond its outer stops and no more. */
const ENOUGH = 0.75;
/** Rails shorter than one part in so many of the line are not laid. */
const STUB = 5;
/** So many places are tried for stops before it is given up. */
const TRIES = 80;

const centre = ({ tile }) => /** @type {[number, number]} */ ([(tile % N) + 0.5, Math.floor(tile / N) + 0.5]);

/**
 * The places to try, in the order in which they are wanted: where stops were, then at the open ends.
 * @yields {Spot[]} one list for each place
 */
function* wanted(spots, n, closed, pins) {
  for (const [x, y] of pins) {
    const off = (spot) => Math.abs((spot.rails[2] % N) - x) + Math.abs(Math.floor(spot.rails[2] / N) - y);
    yield spots.filter((spot) => off(spot) < 8).sort((p, q) => off(p) - off(q) || p.cost - q.cost);
  }
  if (!closed) {
    for (const end of [0, n - 1]) {
      const far = (spot) => spot.cost + Math.abs(spot.s - end) * 0.5;
      yield spots.filter((spot) => Math.abs(spot.s - end) < 18).sort((p, q) => far(p) - far(q));
    }
  }
}

/**
 * The stops made in the rails, as many as there is room and length for.
 * @param {{ ground: Uint8Array, gates: number[], pins?: [number, number][] }} input
 * @yields {void}
 * @returns {Generator<void, { laid: Laid, stops: Spot[] }>}
 */
function* withStops({ ground, gates, pins = [] }, room, plain) {
  const points = plain.rails.map(centre);
  const n = points.length;
  const want = Math.max(LEAST_STOPS, Math.min(MOST_STOPS, Math.floor(n / EVERY + 0.5)));
  const gap = Math.max(APART, (n / want) * 0.62);
  let laid = plain;
  const stops = [];
  let tries = 0;
  function* take(spot, apart) {
    const near = (other) => {
      const d = Math.abs(other.s - spot.s);
      return (plain.closed ? Math.min(d, n - d) : d) < apart;
    };
    if (tries >= TRIES || stops.some(near) || spot.rails.some((tile) => stops.some((other) => other.keep.includes(tile)))) return false;
    tries++;
    const next = yield* halted(ground, room, laid, spot);
    yield;
    if (!next) return false;
    laid = next;
    stops.push(spot);
    return true;
  }
  for (const look of LOOKS) {
    const found = yield* allSpots(ground, points, plain.closed, gates, look);
    // A stop beside the rails changes them least.
    const spots = found.map((spot) => ({ ...spot, cost: spot.cost + spot.off * 2 })).sort((p, q) => p.cost - q.cost || p.s - q.s);
    for (const some of wanted(spots, n, plain.closed, pins)) {
      for (const spot of some.slice(0, 40)) if (yield* take(spot, gap)) break;
    }
    for (const spot of spots) {
      if (stops.length >= want) break;
      yield* take(spot, gap);
    }
    // A short railway still gets its two stops, nearer to one another.
    for (const spot of spots) {
      if (stops.length >= LEAST_STOPS) break;
      yield* take(spot, HALT + 1);
    }
    if (stops.length >= LEAST_STOPS) break;
    tries = 0;
  }
  return { laid, stops };
}

/** How many tiles remain of a way once what lies beyond the outer stops of an open line is cut off. */
function kept({ rails, closed }) {
  return closed ? rails.length : lastIndex(rails, (rail) => rail.halt) - rails.findIndex((rail) => rail.halt) + 1;
}

/**
 * Rails along the line with their stops, or null. Before the stops are made it gives what there is as `rough`, for a
 * ghost that is there at once.
 * @yields {Rough|void}
 * @returns {Generator<Rough|void, Made|null>}
 */
function* along(input, ground, room, drawn, loose) {
  const led = yield* guide(ground, room, drawn, loose);
  if (!led || led.way.length < HALT * 2) return null;
  yield { rough: { way: led.way.map(([tile, dir]) => entry(tile, dir)), closed: led.closed } };
  const rails = { rails: led.way.map(([tile, dir]) => ({ tile, dir, halt: null })), closed: led.closed };
  const made = yield* withStops({ ...input, ground }, room, rails);
  if (made.stops.length >= LEAST_STOPS && kept(made.laid) >= led.way.length * ENOUGH) return made;
  // Much of it would be lost beyond the stops: two stops far apart, and rails between them, may keep more.
  const points = rails.rails.map(centre);
  const other = led.closed ? null : yield* shuttle(ground, room, points, input.gates);
  if (other && (made.stops.length < LEAST_STOPS || kept(other.laid) > kept(made.laid))) return other;
  return made.stops.length < LEAST_STOPS ? null : made;
}

/**
 * A ring that was drawn and does not fit is tried further out: round the rides and along the beach.
 * @yields {Rough|void}
 * @returns {Generator<Rough|void, Made|null>}
 */
function* widened(input, ground, room, drawn) {
  for (const extra of OUT) {
    const outer = outward(ground, drawn.points, extra);
    if (!outer?.closed) continue;
    const made = yield* along(input, ground, room, outer, false);
    if (made?.laid.closed) return made;
  }
  return null;
}

/**
 * The railway along the line as well as it goes, or null.
 * @yields {Rough|void}
 * @returns {Generator<Rough|void, Made|null>}
 */
function* best(input, ground, room, drawn) {
  // Close along the line first; further from it when that gives no railway.
  let made = yield* along(input, ground, room, drawn, false);
  made ??= yield* along(input, ground, room, drawn, true);
  // A train that goes round is more fun than one that goes to and fro on a part of the ring.
  if (drawn.closed && !made?.laid.closed) made = (yield* widened(input, ground, room, drawn)) ?? made;
  made ??= yield* shuttle(ground, room, drawn.points, input.gates);
  // A stub of rails in a corner of a long line is not what was drawn.
  return made && kept(made.laid) * STUB >= drawn.points.length ? made : null;
}

/**
 * A line that does give a railway, for when the drawn one gives none: a ring round the island, or else half of it.
 * @yields {Rough|void}
 * @returns {Generator<Rough|void, [number, number][]|null>}
 */
function* another(input, ground, room) {
  const ring = rim(ground);
  if (!ring) return null;
  if (yield* best(input, ground, room, ring)) return ring.points;
  const n = ring.points.length;
  for (const share of HALVES) {
    const points = Array.from({ length: n >> 1 }, (_, k) => ring.points[(Math.floor(share * n) + k) % n]);
    // As it will be read when it is asked for: its points may move a little, so that is what is tried.
    const line = cleanStroke(points);
    if (line && (yield* best(input, ground, room, line))) return points;
  }
  return null;
}

/**
 * @param {{ ground: Uint8Array, barred: number[], gates: number[], line: [number, number][], pins?: [number, number][] }} input
 *   `ground`: the bits of ground.js; `barred`: tiles where rails may not cross a path; `gates`: of the rides;
 *   `pins`: where stops stood before
 * @yields {Rough|void}
 * @returns {Generator<Rough|void, Designed>}
 */
export function* design(input) {
  const drawn = cleanStroke(input.line);
  if (!drawn) return { ok: false, why: 'too-short' };
  const ground = input.ground.slice();
  markCrossings(ground, input.barred);
  const room = searchRoom();
  // The first stroke of all finds nothing made fast yet: reading the park and reading the ground are two steps.
  yield;
  const made = yield* best(input, ground, room, drawn);
  if (!made) {
    const instead = yield* another(input, ground, room);
    return { ok: false, why: 'no-room', where: shutAt(ground, drawn.points), ...(instead ? { instead } : {}) };
  }
  const { stops } = made;
  const smoothed = yield* smooth(ground, room, made.laid, drawn.points);
  const { closed } = smoothed;
  let { rails } = smoothed;
  // A line that is no loop ends at its outer stops.
  if (!closed) rails = rails.slice(rails.findIndex((rail) => rail.halt), lastIndex(rails, (rail) => rail.halt) + 1);
  return {
    ok: true, way: rails.map((rail) => entry(rail.tile, rail.dir)), closed,
    ways: [...new Set(stops.flatMap((stop) => stop.lane))],
    stops: stops.map((stop) => ({ at: rails.findIndex((rail) => rail.halt === stop), side: stop.side, gate: stop.gate }))
      .sort((a, b) => a.at - b.at),
  };
}

/** The middle of the longest piece of the line with nowhere for rails near it: what stands in the way. */
function shutAt(ground, points) {
  let [from, most, at] = [0, 0, Math.floor(points.length / 2)];
  for (let k = 0; k <= points.length; k++) {
    if (k < points.length && openNear(ground, points[k]) < 0) continue;
    if (k - from > most) [most, at] = [k - from, Math.floor((from + k) / 2)];
    from = k + 1;
  }
  return points[at];
}
