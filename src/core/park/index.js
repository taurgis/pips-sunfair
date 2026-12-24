/**
 * @file The park as an object with rules. A stand-in until package BD: a ride or stall goes exactly where it is
 * asked when the ground is free, a straight path grows to the avenue, and each change can be undone.
 */
import { RIDES, THINGS } from '../../shared/catalog/index.js';
import { N, inIsland, tileOf, xyOf } from '../../shared/iso.js';
import { worldOf } from '../world/index.js';
import { copyState, newState } from './state.js';

export { newState, packPark, readPark } from './state.js';

/** @typedef {import('../../contracts.js').Answer} Answer */

/**
 * @param {import('../../contracts.js').ParkState} [start]
 * @returns {import('../../contracts.js').Park}
 */
export function createPark(start) {
  let state = start ? copyState(start) : newState();
  const world = worldOf(state.island);
  const history = [];

  /** The tiles of the lot of a ride or thing. */
  function lot(kind, x, y) {
    const spec = RIDES[kind];
    const [w, h] = spec ? [spec.w, spec.h] : [1, 2];
    const tiles = [];
    for (let v = y; v < y + h; v++) for (let u = x; u < x + w; u++) tiles.push(inIsland(u, v) ? tileOf(u, v) : -1);
    return tiles;
  }

  function taken() {
    const used = new Set();
    for (const ride of state.rides) for (const tile of lot(ride.kind, ride.x, ride.y)) used.add(tile);
    for (const thing of state.things) {
      used.add(thing.tile);
      if (thing.front !== undefined) used.add(thing.front);
    }
    return used;
  }

  /** @returns {'sea'|'no-room'|null} why this lot is not free */
  function blocked(tiles) {
    const used = taken();
    if (tiles.some((tile) => tile < 0 || !world.ground[tile])) return 'sea';
    if (tiles.some((tile) => used.has(tile) || world.road[tile] || state.paths.has(tile))) return 'no-room';
    return null;
  }

  /** A straight way down or up, then along, to the avenue. */
  function grow(from, at) {
    const made = [];
    const [x, y] = xyOf(from);
    const step = y < 36 ? 1 : -1;
    let [u, v] = [x, y];
    const add = () => {
      const tile = tileOf(u, v);
      if (world.road[tile] || state.paths.has(tile)) return;
      state.paths.set(tile, { opens: at });
      made.push(tile);
    };
    while (v !== 36 && !world.road[tileOf(u, v)]) {
      add();
      v += step;
    }
    while (!world.road[tileOf(u, v)] && u !== 32) {
      add();
      u += u < 32 ? 1 : -1;
    }
    return made;
  }

  const nextId = () => 1 + Math.max(0, ...state.rides.map((ride) => ride.id), ...state.things.map((thing) => thing.id));

  /** @returns {Answer} */
  function place(what, at, really) {
    if (what.do === 'ride') {
      const spec = RIDES[what.kind];
      if (state.cart <= 0 && state.island === 'home') return { ok: false, why: 'cart-empty' };
      const tiles = spec ? lot(what.kind, what.x, what.y) : [-1];
      const why = blocked(tiles);
      if (why) return { ok: false, why };
      if (!really) return { ok: true, made: [], ways: [] };
      const gate = tileOf(what.x + 1, what.y + spec.h);
      const ride = { id: nextId(), kind: what.kind, x: what.x, y: what.y, opens: at, gate, out: gate };
      const ways = grow(gate, at);
      state.rides.push(ride);
      if (state.island === 'home') state.cart -= 1;
      return { ok: true, made: [ride.id], ways };
    }
    const spec = THINGS[what.kind];
    const tiles = spec ? lot(what.kind, what.x, what.y) : [-1];
    const why = blocked(tiles);
    if (why) return { ok: false, why };
    if (!really) return { ok: true, made: [], ways: [] };
    const [tile, front] = tiles;
    const thing = { id: nextId(), kind: what.kind, tile, front, gate: front, opens: at };
    const ways = grow(front + N, at);
    state.things.push(thing);
    return { ok: true, made: [thing.id], ways };
  }

  /** @returns {Answer} */
  function change(what, at, really) {
    const done = { ok: /** @type {const} */ (true), made: [], ways: [] };
    if (what.do === 'ride' || what.do === 'thing') return place(what, at, really);
    if (what.do === 'remove') {
      const ride = state.rides.find((other) => other.id === what.id);
      const found = ride ?? state.things.find((other) => other.id === what.id);
      if (!found) return { ok: false, why: 'no-room' };
      if (really) {
        if (found.opens >= at) {
          state.rides = state.rides.filter((other) => other !== found);
          state.things = state.things.filter((other) => other !== found);
          if (ride && state.island === 'home') state.cart += 1;
        } else found.until = at;
      }
      return done;
    }
    if (what.do === 'path') {
      if (what.tiles.some((tile) => !world.ground[tile])) return { ok: false, why: 'sea' };
      if (really) for (const tile of what.tiles) if (!state.paths.has(tile)) state.paths.set(tile, { opens: at });
      return done;
    }
    return { ok: false, why: 'no-room' };
  }

  return {
    get state() { return state; },
    world,
    ask(what, at) {
      const before = copyState(state);
      const answer = change(what, at, true);
      if (answer.ok) history.push(before);
      return answer;
    },
    can: (what) => change(what, 0, false),
    undo() {
      const before = history.pop();
      if (before) state = before;
      return Boolean(before);
    },
    get canUndo() { return history.length > 0; },
    turnedTo(t) {
      let changed = false;
      for (const stay of [...state.rides, ...state.things, ...state.paths.values()]) {
        if (stay.opens > t) {
          stay.opens = t;
          changed = true;
        }
      }
      return changed;
    },
    friends() {
      const all = state.rides.length * 2;
      const busy = state.things.filter((thing) => THINGS[thing.kind]?.friend).length;
      return { all, free: Math.max(0, all - busy) };
    },
    evening(score) {
      const added = Math.max(0, score.hearts - state.counted);
      state.hearts += added;
      state.counted = Math.max(state.counted, score.hearts);
      return { hearts: added, opens: null };
    },
    morning(kind) {
      state.day += 1;
      state.next = kind;
      state.counted = 0;
      if (state.island === 'home') state.cart += 2;
      for (const stay of [...state.rides, ...state.things, ...state.paths.values()]) stay.opens = 0;
      state.rides = state.rides.filter((ride) => ride.until === undefined);
      state.things = state.things.filter((thing) => thing.until === undefined);
      history.length = 0;
    },
    dayInput() {
      return {
        island: state.island, day: state.day, kind: state.next, open: [...state.open],
        rides: state.rides.map((ride) => ({ ...ride })), things: state.things.map((thing) => ({ ...thing })),
        paths: [...state.paths].map(([tile, stay]) => [tile, stay.opens, stay.until ?? 1200]),
        guests: [], deeds: [],
      };
    },
  };
}
