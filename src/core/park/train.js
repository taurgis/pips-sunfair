/**
 * @file The little train in the park: drawing its rails, changing them and pulling a stop (the asks `train` and
 * `stop`), and what its rails find on the ground (core/train/ground.js): free grass, shallow sea, paths to cross.
 */
import { AREAS, RIDES, THINGS } from '../../shared/catalog/index.js';
import { N, TILES } from '../../shared/iso.js';
import { readTrack } from '../coaster/index.js';
import { FIRST_DAY, MOST_TRAINS, UNDER } from '../train/constants.js';
import { design } from '../train/design.js';
import { LIE, PATH, SEA, markCrossings } from '../train/ground.js';
import { ON_RAILS, change, extend, onRails, shift } from '../train/mend.js';
import { cleanStroke } from '../train/stroke.js';
import { tilesOf } from '../train/way.js';
import { PIP_HOME } from '../world/index.js';
import { gridOf } from './grid.js';
import { layPath } from './paths.js';
import { liveRides, liveThings, liveTrains, nextId, rideTiles } from './stays.js';
import { middleOf, waterNow } from './water.js';

/** A bridge stands at most so far from land. */
const BRIDGE = 3;
/** Over water that the child drew, the rails go on their low bridge for at most so many tiles in a row. */
const WET = 3;

/** The trains that are there now, but for the one that is being changed. */
const others = (state, own) => liveTrains(state).filter((train) => train.id !== own);
/** A line from rail to rail changes a piece of at least so many tiles; a shorter one is a slip of the finger. */
const PIECE_LEAST = 3;

/** Whether the rail of a coaster stays high enough over every train that is there. */
export function clearsTrains(state, track) {
  const covered = new Set(liveTrains(state).flatMap((train) => Object.values(tilesOf(train)).flat()));
  return !covered.size || [...readTrack(track).room].every(([tile, height]) => height >= UNDER || !covered.has(tile));
}

/** Sea near land of an area that is open; with `wet`, drawn water near dry land. */
function shallow(world, open, tile, wet) {
  const [x, y] = [tile % N, Math.floor(tile / N)];
  for (let b = -BRIDGE; b <= BRIDGE; b++) {
    for (let a = -BRIDGE; a <= BRIDGE; a++) {
      const near = (y + b) * N + x + a;
      if (a * a + b * b <= BRIDGE * BRIDGE && world.ground[near] && open[world.area[near]] && !wet?.[near]) return true;
    }
  }
  return false;
}

/**
 * @param {import('../../contracts.js').ParkState} state
 * @param {import('../../contracts.js').World} world
 * @param {number} [own] the number of a train that is being changed, whose rails count as free
 * @returns {{ ground: Uint8Array, barred: number[], gates: number[] }} `ground` without crossings: core/train/ marks them
 */
export function railGround(state, world, own) {
  const grid = gridOf(state, world, own);
  const open = AREAS.map((area) => state.open.includes(area.name));
  const ground = new Uint8Array(TILES);
  for (let y = BRIDGE; y < N - BRIDGE; y++) {
    for (let x = BRIDGE; x < N - BRIDGE; x++) {
      const tile = y * N + x;
      // No rails cross a bridge, nor the way of boats; over other water they lie as they do over the sea.
      if (grid.water[tile]) ground[tile] = grid.openWater(tile) && !grid.sailed()[tile] && shallow(world, open, tile, grid.water) ? SEA : 0;
      else if (grid.path[tile]) ground[tile] = PATH;
      else if (grid.free(tile)) ground[tile] = LIE;
      else if (!world.ground[tile] && shallow(world, open, tile)) ground[tile] = SEA;
    }
  }
  const rides = liveRides(state);
  for (const ride of rides) {
    if (!ride.track) continue;
    for (const [tile, height] of readTrack(ride.track).room) if (height < UNDER) ground[tile] = 0;
  }
  // Where Pip waits, and the path that a sleeping giant will need.
  ground[PIP_HOME] = 0;
  for (const giant of world.giants) {
    if (!state.open.includes(giant.area) && RIDES[giant.kind]) for (const tile of rideTiles(giant).row) ground[tile] = 0;
  }
  const rest = others(state, own);
  for (const train of rest) for (const list of Object.values(tilesOf(train))) for (const tile of list) ground[tile] = 0;
  // Where somebody steps in or out, nobody crosses the rails.
  const barred = [
    ...rides.flatMap((ride) => [ride.gate, ride.out]),
    ...liveThings(state).filter((thing) => THINGS[thing.kind]?.friend && thing.gate !== undefined).map((thing) => thing.gate),
    ...rest.flatMap((train) => train.stops.map((stop) => stop.gate)),
  ];
  return { ground, barred, gates: rides.map((ride) => ride.gate) };
}

/** Where these rails would run over drawn water for longer than a bridge of theirs is: the middle of that stretch, or null. */
function tooWet(state, train) {
  if (!state.water?.size) return null;
  const wet = waterNow(state);
  const { rails } = tilesOf(train);
  // A loop goes round: a stretch may go on over its end.
  const all = train.closed ? [...rails, ...rails.slice(0, WET)] : rails;
  let run = 0;
  for (let k = 0; k < all.length; k++) {
    run = wet[all[k]] ? run + 1 : 0;
    if (run > WET) return middleOf(all[k - 2]);
  }
  return null;
}

/** On day 8 the train comes, on the free island it is there from the start. */
export const trainsCome = (state) => state.island === 'free' || state.day >= FIRST_DAY;

const no = (why, where) => /** @type {const} */ ({ ok: false, why: /** @type {import('../../contracts.js').Refusal} */ (why), ...(where ? { where } : {}) });

function inputOf(state, world, own) {
  const input = railGround(state, world, own);
  markCrossings(input.ground, input.barred);
  return input;
}

/**
 * Which train a line means, and how: from rail to rail it changes a piece; from an end it makes a line longer. Null:
 * it is a new train.
 */
function touched(state, { points, closed }) {
  if (closed) return null;
  let best = null;
  for (const train of liveTrains(state)) {
    const n = train.way.length;
    const [a, b] = [onRails(train.way, points[0]), onRails(train.way, points[points.length - 1])];
    const [on, to] = [a.far <= ON_RAILS, b.far <= ON_RAILS];
    const end = (k) => !train.closed && (k <= 1 || k >= n - 2);
    const apart = Math.abs(a.k - b.k);
    let found = null;
    // Both ends of a line that is no loop: it becomes one.
    if (on && to && end(a.k) && end(b.k) && apart > n / 2) found = { how: extend, points, off: a.far + b.far };
    else if (on && to && (train.closed ? Math.min(apart, n - apart) : apart) >= PIECE_LEAST) found = { how: change, points, off: a.far + b.far };
    else if (on && !to && end(a.k)) found = { how: extend, points, off: a.far + ON_RAILS };
    else if (to && !on && end(b.k)) found = { how: extend, points: [...points].reverse(), off: b.far + ON_RAILS };
    if (found && (!best || found.off < best.off)) best = { train, ...found };
  }
  return best;
}

/** Puts changed rails in the place of the old ones. What was, stays: a train that drove goes on until this tick. */
function relaid(draft, old, made, at) {
  const changed = { ...old, way: made.way, stops: made.stops };
  if (made.closed) changed.closed = /** @type {const} */ (true);
  else delete changed.closed;
  const same = made.way.join() === old.way.join() && JSON.stringify(made.stops) === JSON.stringify(old.stops);
  const i = draft.trains.indexOf(old);
  if (same) return { ok: /** @type {const} */ (true), made: [old.id], ways: [], train: old, same };
  if (old.opens >= at) draft.trains[i] = changed;
  else {
    changed.id = nextId(draft);
    changed.opens = at;
    draft.trains[i] = { ...old, until: at };
    draft.trains.push(changed);
  }
  for (const tile of made.ways) layPath(draft.paths, tile, at);
  return { ok: /** @type {const} */ (true), made: [changed.id], ways: made.ways, train: changed };
}

/**
 * The ask `train`: rails along the line of a finger.
 * @param {{ draft: import('../../contracts.js').ParkState, world: import('../../contracts.js').World }} park
 * @param {{ line: [number, number][] }} what
 * @yields {import('../../contracts.js').Rough|void}
 * @returns {Generator<import('../../contracts.js').Rough|void, import('../../contracts.js').Answer>}
 */
export function* draw({ draft, world }, { line }, at) {
  if (!trainsCome(draft)) return no('clouds');
  const stroke = cleanStroke(line, PIECE_LEAST);
  if (!stroke) return no('too-short');
  const hit = touched(draft, stroke);
  if (hit) {
    const made = yield* hit.how(inputOf(draft, world, hit.train.id), hit.train, hit.points);
    const wet = made && tooWet(draft, { ...hit.train, ...made });
    if (wet) return no('no-room', wet);
    return made ? relaid(draft, hit.train, made, at) : no('no-room', stroke.points[Math.floor(stroke.points.length / 2)]);
  }
  if (liveTrains(draft).length >= MOST_TRAINS) return no('no-room');
  const found = yield* design({ ...inputOf(draft, world), line });
  if (found.ok === false) return { ...no(found.why, found.where), ...(found.instead ? { instead: found.instead } : {}) };
  const made = {
    id: nextId(draft), way: found.way, stops: found.stops, ...(found.closed ? { closed: /** @type {const} */ (true) } : {}),
    opens: at, since: draft.day,
  };
  const wet = tooWet(draft, made);
  if (wet) return no('no-room', wet);
  draft.trains = [...(draft.trains ?? []), made];
  for (const tile of found.ways) layPath(draft.paths, tile, at);
  return { ok: /** @type {const} */ (true), made: [made.id], ways: found.ways, train: made };
}

/**
 * The ask `stop`: a stop of a train is pulled along its rails.
 * @param {{ draft: import('../../contracts.js').ParkState, world: import('../../contracts.js').World }} park
 * @param {{ id: number, stop: number, x: number, y: number }} what
 * @yields {void}
 * @returns {Generator<void, import('../../contracts.js').Answer>}
 */
export function* pull({ draft, world }, { id, stop: index, x, y }, at) {
  const old = liveTrains(draft).find((other) => other.id === id);
  if (!old || !old.stops[index]) return no('no-room');
  const made = yield* shift(inputOf(draft, world, id), old, index, [x, y]);
  if (made && tooWet(draft, { ...old, ...made })) return no('no-room', [x, y]);
  return made ? relaid(draft, old, made, at) : no('no-room', [x, y]);
}
