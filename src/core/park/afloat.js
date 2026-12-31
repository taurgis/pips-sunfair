/**
 * @file Boats and bridges after a change (docs/water.md sections 3 and 4). What is there goes first: an ask that would take
 * the water from under boats, or the room from a bridge over them, is refused. Else the boats look again where they can go.
 * Where they can go follows from the park alone, so that a park that is read back has the same boats.
 */
import { TILES } from '../../shared/iso.js';
import { keepOff, meets, sail, sailable, sailedOn } from './boats.js';
import { bridgesOf } from './bridges.js';
import { gridOf } from './grid.js';
import { gateTiles } from './hung.js';
import { liveRides, nextId } from './stays.js';
import { middleOf, waterNow } from './water.js';

/**
 * The way of every quay over this water: they never share a tile, and where one would pass under a path that leaves no room
 * for a bridge, the boats turn back before it.
 * @returns {{ found: [import('../../contracts.js').Ride, import('../../contracts.js').BoatWay][] }|{ lost: import('../../contracts.js').Ride }}
 */
function waysFor(draft, world) {
  const grid = gridOf(draft, world);
  const held = grid.held();
  const wet = keepOff(sailable(draft), draft);
  for (const tile of gateTiles(grid)) wet[tile] = 0;
  const quays = liveRides(draft).filter((ride) => ride.boats).sort((a, b) => a.id - b.id);
  for (;;) {
    const taken = new Uint8Array(TILES);
    /** @type {[import('../../contracts.js').Ride, import('../../contracts.js').BoatWay][]} */
    const found = [];
    for (const ride of quays) {
      const boats = sail(wet, ride);
      if (!boats || meets(boats.way, taken)) return { lost: ride };
      for (const tile of boats.way) taken[tile] = 1;
      found.push([ride, boats]);
    }
    const { bad } = bridgesOf({ path: grid.path, sailed: taken, held });
    if (!bad.length) return { found };
    for (const tile of bad) wet[tile] = 0;
  }
}

/**
 * Every quay looks again where its boats can go. A quay whose way changes is a new one from `at` on; the old one stays until
 * then, for who is on the water.
 * @param {import('../../contracts.js').ParkState} draft @param {import('../../contracts.js').World} world
 * @returns {{ made: number[] }|{ lost: import('../../contracts.js').Ride }} the ids of what changed, or a quay whose boats have no way
 */
export function boatsAnew(draft, world, at) {
  const ways = waysFor(draft, world);
  if ('lost' in ways) return ways;
  const made = [];
  for (const [ride, boats] of ways.found) {
    if (boats.round === ride.boats.round && boats.way.join() === ride.boats.way.join()) continue;
    const i = draft.rides.indexOf(ride);
    const next = { ...ride, boats };
    if (ride.opens >= at) draft.rides[i] = next;
    else {
      next.was = ride.id;
      next.id = nextId(draft);
      next.opens = at;
      draft.rides[i] = { ...ride, until: at };
      draft.rides.push(next);
    }
    made.push(next.id);
  }
  return { made };
}

const refused = (why, tile) => ({ ok: /** @type {const} */ (false), why, ...(tile === undefined ? {} : { where: middleOf(tile) }) });

/**
 * What the boats make of a change that the rules have allowed so far.
 * @param {import('../../contracts.js').ParkState} draft the park as it would be, its boats still as they were
 * @returns {{ made: number[] }|{ ok: false, why: import('../../contracts.js').Refusal, where?: [number, number] }}
 */
export function settle(draft, world, at) {
  if (!draft.rides.some((ride) => ride.boats && ride.until === undefined)) return { made: [] };
  const sailed = sailedOn(draft);
  // A little train or a low rail where boats sail now: what was there goes first.
  const free = sailable(draft);
  const wet = waterNow(draft);
  // Water under boats stays: what there is to be done is to take the quay away first.
  const dried = sailed.findIndex((on, tile) => on === 1 && wet[tile] === 0);
  if (dried >= 0) return refused('boats', dried);
  const crossed = sailed.findIndex((on, tile) => on === 1 && wet[tile] === 1 && !free[tile]);
  if (crossed >= 0) return refused('boats', crossed);
  const grid = gridOf(draft, world);
  const { bad } = bridgesOf({ path: grid.path, sailed, held: grid.held() });
  if (bad.length) return refused('bridge', bad[0]);
  const after = boatsAnew(draft, world, at);
  return 'lost' in after ? refused('boats', after.lost.boats.way[0]) : after;
}

/**
 * The park as it stood at tick `t` of today, as far as boats mind: what is there then counts as there.
 * @param {import('../../contracts.js').ParkState} state
 */
function asAt(state, t) {
  const then = (stay) => stay.opens <= t && (stay.until === undefined || t < stay.until);
  const whole = (stay) => {
    const { until: _until, ...rest } = stay;
    return rest;
  };
  const tiles = (map) => new Map([...(map ?? [])]
    .filter(([, stay]) => then(stay) || stay.before?.some(([from, to]) => from <= t && t < to)).map(([tile]) => [tile, { opens: 0 }]));
  return {
    ...state, rides: state.rides.filter(then).map(whole), things: state.things.filter(then).map(whole),
    paths: tiles(state.paths), water: tiles(state.water), ...(state.trains ? { trains: state.trains.filter(then).map(whole) } : {}),
  };
}

/**
 * Gives every quay of a park that was read its boats. A quay whose boats have no way, after an older version built
 * beside its water, is given back to be kept as text.
 * @param {import('../../contracts.js').ParkState} state quays have `boats` without a way
 * @returns {import('../../contracts.js').Ride[]} the quays that were taken out of the park
 */
export function moor(state, world) {
  const out = [];
  const drop = (ride) => {
    state.rides.splice(state.rides.indexOf(ride), 1);
    out.push(ride);
  };
  // Those that are gone today first: each as the park stood just before it went.
  for (const ride of state.rides.filter((one) => one.boats && one.until !== undefined)) {
    const then = asAt(state, ride.until - 1);
    const ways = waysFor(then, world);
    const found = 'found' in ways && ways.found.find(([one]) => one.id === ride.id);
    if (found) ride.boats = found[1];
    else state.rides.splice(state.rides.indexOf(ride), 1);
  }
  for (;;) {
    const ways = waysFor(state, world);
    if ('lost' in ways) drop(ways.lost);
    else {
      for (const [ride, boats] of ways.found) ride.boats = boats;
      return out;
    }
  }
}
