/** @file Putting down: a ride, a stall or small thing, and a coaster from a drawn line. */
import { RIDES, THINGS } from '../../shared/catalog/index.js';
import { N, inIsland, tileOf } from '../../shared/iso.js';
import { trackOf, trackWork } from '../coaster/index.js';
import { balance, benchOf, setShut } from './friends.js';
import { gridOf } from './grid.js';
import { layPath } from './paths.js';
import { hindering, rideAt, rideNear, thingNear, whyNot } from './place.js';
import { liveRides, nextId } from './stays.js';

/** @typedef {import('../../contracts.js').Answer} Answer */
/** @typedef {import('../../contracts.js').Refusal} Refusal */

/** At most so many rides on an island. */
export const MOST_RIDES = 40;

export const no = (why) => /** @type {const} */ ({ ok: false, why: /** @type {Refusal} */ (why) });

/** Why no new ride can come at all, or null. */
function cartSays(draft, kind) {
  if (!draft.known.includes(kind)) return no('clouds');
  // A gift takes no place on the cart, and a ride that stands there once does not come a second time.
  if (!RIDES[kind].once && draft.island === 'home' && draft.cart <= 0) return no('cart-empty');
  if (RIDES[kind].once && liveRides(draft).some((ride) => ride.kind === kind)) return no('no-room');
  return liveRides(draft).length >= MOST_RIDES ? no('no-room') : null;
}

function addRide(draft, at, kind, found, extra = {}) {
  const made = { id: nextId(draft), kind, x: found.x, y: found.y, gate: found.gate, out: found.out, opens: at, since: draft.day, ...extra };
  for (const tile of found.ways) layPath(draft.paths, tile, at);
  draft.rides.push(made);
  if (draft.island === 'home' && !RIDES[kind].once) draft.cart -= 1;
  balance(draft, at);
  const { w, h } = RIDES[kind];
  return { ok: /** @type {const} */ (true), made: [made.id], ways: found.ways, lot: { x: made.x, y: made.y, w, h } };
}

export function ride({ draft, world }, { kind, x, y }, at) {
  const spec = RIDES[kind];
  // A giant comes with her area, and a coaster from a line.
  if (!spec || spec.giant) return no('no-room');
  const refused = cartSays(draft, kind);
  if (refused) return refused;
  const grid = gridOf(draft, world);
  const found = rideNear(grid, grid.network(), kind, x, y);
  return found ? addRide(draft, at, kind, found) : { ...no(whyNot(grid, kind, x, y)), ...hindering(grid, kind, x, y) };
}

/** The stall whose friend moves to the new one, when the bench is empty. */
const lender = (draft, id) => draft.things.find((other) => other.id === id && other.until === undefined && !other.shut
  && THINGS[other.kind]?.friend);

export function thing({ draft, world }, { kind, x, y, from }, at) {
  const spec = THINGS[kind];
  if (!spec) return no('no-room');
  const borrowed = spec.friend && draft.island === 'home' && benchOf(draft).free === 0;
  if (borrowed && !lender(draft, from)) return no('no-friend');
  const grid = gridOf(draft, world);
  const found = thingNear(grid, grid.network(), kind, x, y);
  if (!found) return { ...no(whyNot(grid, kind, x, y)), ...hindering(grid, kind, x, y) };
  if (borrowed) setShut(draft, lender(draft, from), true, at);
  const { ways, ...where } = found;
  const made = { id: nextId(draft), kind, ...where, opens: at, since: draft.day };
  for (const tile of ways) layPath(draft.paths, tile, at);
  draft.things.push(made);
  const lot = { x: made.tile % N, y: Math.floor(made.tile / N), w: 1, h: spec.friend ? 2 : 1 };
  return { ok: /** @type {const} */ (true), made: [made.id], ways, lot };
}

/**
 * Where the station of a track is. CO may say so in its answer; else it is the lot of 4 by 3 round the first point.
 * @returns {[number, number]}
 */
function stationOf(drawn) {
  if (drawn.station) return [drawn.station.x, drawn.station.y];
  return [Math.round(drawn.points[0] / 16) - 2, Math.floor(drawn.points[1] / 16) - 1];
}

/**
 * The same in small steps, for the ghost under the finger: the answer also has the track as it will lie.
 * @yields {void}
 */
export function* drawTrack(park, what, at) {
  const drawn = /** @type {any} */ (yield* trackWork(what.line, park.park, what.high));
  const answer = track(park, what, at);
  return answer.ok ? { ...answer, coaster: drawn.track } : answer;
}

/** A coaster from a line that a finger drew. */
export function track({ draft, world, park }, { line, high }, at) {
  const refused = cartSays(draft, 'coaster');
  if (refused) return refused;
  const drawn = /** @type {any} */ (trackOf)(line, park, high);
  if (!drawn.ok) return no(drawn.why);
  const [x, y] = stationOf(drawn);
  const grid = gridOf(draft, world);
  const found = inIsland(x, y) ? rideAt(grid, grid.network(), 'coaster', x, y, drawn.low) : null;
  if (!found) {
    const [px, py] = line[0];
    return no(grid.closed(inIsland(px, py) ? tileOf(px, py) : -1) ?? 'no-room');
  }
  const saved = { points: [...drawn.points], round: drawn.round, low: [...drawn.low], ...(drawn.pieces ? { pieces: drawn.pieces } : {}) };
  return addRide(draft, at, 'coaster', found, { track: saved });
}
