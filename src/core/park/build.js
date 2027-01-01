/** @file Putting down: a ride, a stall or small thing, and a coaster from a drawn line. */
import { RIDES, THINGS } from '../../shared/catalog/index.js';
import { inIsland, tileOf } from '../../shared/iso.js';
import { keptOf, SORTS } from '../coaster/sorts.js';
import { trackOf, trackWork } from '../coaster/index.js';
import { balance, benchOf, setShut } from './friends.js';
import { gridOf } from './grid.js';
import { inTheWay } from './blocked.js';
import { lies, notHere } from './here.js';
import { layPath } from './paths.js';
import { hindering, rideAt, rideNear, thingNear, whyNot } from './place.js';
import { liveRides, lotOf, nextId } from './stays.js';
import { middleOf } from './water.js';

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
  const { ways, ...where } = found;
  const made = { id: nextId(draft), kind, ...where, opens: at, since: draft.day, ...(ways.length ? { grew: ways } : {}), ...extra };
  for (const tile of ways) layPath(draft.paths, tile, at);
  draft.rides.push(made);
  if (draft.island === 'home' && !RIDES[kind].once) draft.cart -= 1;
  balance(draft, at);
  return { ok: /** @type {const} */ (true), made: [made.id], ways, lot: lotOf(made) };
}

/** How far a place is looked for, when a finger means this one and no other. */
export const here = (exact) => (exact ? { reach: 0 } : undefined);

/** Why nothing comes here, and for an `exact` ask where that was. */
function cannot(grid, kind, x, y, face, exact) {
  return { ...no(whyNot(grid, kind, x, y)), ...hindering(grid, kind, x, y), ...(exact ? inTheWay(grid, kind, x, y, face ?? 0) : {}) };
}

export function ride({ draft, world }, { kind, x, y, face, exact }, at) {
  const spec = RIDES[kind];
  // A giant comes with her area, and a coaster from a line.
  if (!spec || spec.giant) return no('no-room');
  const refused = cartSays(draft, kind);
  if (refused) return refused;
  const grid = gridOf(draft, world);
  const found = rideNear(grid, grid.network(), kind, x, y, face, here(exact));
  return found ? addRide(draft, at, kind, found) : cannot(grid, kind, x, y, face, exact);
}

/** The stall whose friend moves to the new one, when the bench is empty. */
const lender = (draft, id) => draft.things.find((other) => other.id === id && other.until === undefined && !other.shut
  && THINGS[other.kind]?.friend);

export function thing({ draft, world }, { kind, x, y, face, from, exact }, at) {
  const spec = THINGS[kind];
  if (!spec) return no('no-room');
  const borrowed = spec.friend && draft.island === 'home' && benchOf(draft).free === 0;
  if (borrowed && !lender(draft, from)) return no('no-friend');
  const grid = gridOf(draft, world);
  const found = thingNear(grid, grid.network(), kind, x, y, face, here(exact));
  if (!found) return cannot(grid, kind, x, y, face, exact);
  if (borrowed) setShut(draft, lender(draft, from), true, at);
  const { ways, ...where } = found;
  const made = { id: nextId(draft), kind, ...where, opens: at, since: draft.day, ...(ways.length ? { grew: ways } : {}) };
  for (const tile of ways) layPath(draft.paths, tile, at);
  draft.things.push(made);
  return { ok: /** @type {const} */ (true), made: [made.id], ways, lot: lotOf(made), stands: { ...made, opens: 0 } };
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
  const sort = what.sort === 'ferry' ? SORTS.ferry : SORTS.coaster;
  const drawn = /** @type {any} */ (yield* trackWork(what.line, park.park, what.high, sort));
  const answer = track(park, what, at);
  if (answer.ok) return { ...answer, coaster: drawn.track };
  if (!what.here || !NOWHERE_TO.has(answer.why)) return answer;
  return { ...answer, ...yield* notHere(park.park, what.line, what.high ?? [], sort) };
}

/** The reasons for which another place may do: then a child can carry the coaster there. */
const NOWHERE_TO = new Set(['no-room', 'sea', 'clouds']);

/** A coaster from a line that a finger drew. */
export function track({ draft, world, park }, { line, high, sort: name, here }, at) {
  const sort = name === 'ferry' ? SORTS.ferry : SORTS.coaster;
  const refused = cartSays(draft, sort.ride);
  if (refused) return refused;
  const drawn = /** @type {any} */ (trackOf)(line, park, high, sort);
  if (!drawn.ok) {
    // A line over the boats that cannot go over them: say that it is the boats.
    const sailed = gridOf(draft, world).sailed();
    const met = line.map(([x, y]) => (inIsland(x, y) ? tileOf(x, y) : -1)).find((tile) => sailed[tile]);
    return met === undefined ? no(drawn.why) : { ...no('boats'), where: middleOf(met) };
  }
  // asked for `here`, one that would come elsewhere does not come at all
  if (here && !lies(line, drawn.track)) return no('no-room');
  const [x, y] = stationOf(drawn);
  const grid = gridOf(draft, world);
  const found = inIsland(x, y) ? rideAt(grid, grid.network(), sort.ride, x, y, drawn.low) : null;
  if (!found) {
    const [px, py] = line[0];
    return no(grid.closed(inIsland(px, py) ? tileOf(px, py) : -1) ?? 'no-room');
  }
  const saved = {
    points: [...drawn.points], round: drawn.round, low: [...drawn.low], ...(drawn.pieces ? { pieces: drawn.pieces } : {}),
    ...keptOf(drawn),
  };
  return addRide(draft, at, sort.ride, found, { track: saved });
}
