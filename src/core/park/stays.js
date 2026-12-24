/** @file What a child put down, as facts: which of it is there, the tiles it takes and the number it gets. */
import { RIDES, THINGS } from '../../shared/catalog/index.js';
import { N, inIsland, tileOf, xyOf } from '../../shared/iso.js';

/** @typedef {import('../../contracts.js').ParkState} ParkState */

/** The neighbours of a tile, in the order in which they are tried: south, east, west, north. */
const AROUND = [[0, 1], [1, 0], [-1, 0], [0, -1]];

/** Still there: nobody took it away today. */
export const isLive = (stay) => stay.until === undefined;

/** @returns {number[]} the tiles beside this one that are on the island, south first */
export function beside(tile) {
  const [x, y] = xyOf(tile);
  return AROUND.filter(([a, b]) => inIsland(x + a, y + b)).map(([a, b]) => tileOf(x + a, y + b));
}

/** @returns {number[]} the tiles of a rectangle, -1 for each that is off the island */
export function block(x, y, w, h) {
  const tiles = [];
  for (let v = y; v < y + h; v++) for (let u = x; u < x + w; u++) tiles.push(inIsland(u, v) ? tileOf(u, v) : -1);
  return tiles;
}

/** The lot of a ride, and the row under it, which is its path: the way in at the right, the way out at the left. */
export function rideTiles(kind, x, y) {
  const { w, h } = RIDES[kind];
  return { lot: block(x, y, w, h), row: block(x, y + h, w, 1), gate: (y + h) * N + x + w - 1, out: (y + h) * N + x };
}

/** A stall is its own tile and the place to stand in front of it, to the south. Anything else is one tile. */
export const thingTiles = (kind, tile) => (THINGS[kind]?.friend ? [tile, tile + N] : [tile]);

/**
 * The area that a ride or thing stands in: for a ride, where the middle of its lot is.
 * @returns {import('../../contracts.js').AreaName}
 */
export function areaOf(world, stay) {
  const spec = RIDES[stay.kind];
  const tile = spec ? tileOf(stay.x + Math.floor(spec.w / 2), stay.y + Math.floor(spec.h / 2)) : stay.tile;
  return world.areas[world.area[tile]].name;
}

/** @returns {number} the next free number. The same park gives the same numbers. */
export function nextId(...states) {
  let most = 0;
  for (const state of states) {
    for (const stay of state.rides) most = Math.max(most, stay.id);
    for (const stay of state.things) most = Math.max(most, stay.id);
    for (const stay of state.trains ?? []) most = Math.max(most, stay.id);
    for (const text of state.kept ?? []) most = Math.max(most, keptId(text));
  }
  return most + 1;
}

/** The number of a part that this version does not know, so that nothing else gets it. */
function keptId(text) {
  const [list, , fields] = JSON.parse(text);
  const id = list === 'R' || list === 'T' ? /(?:^|,)i([0-9a-z]+)/.exec(fields) : null;
  return id ? parseInt(id[1], 36) : 0;
}

export const liveRides = (state) => state.rides.filter(isLive);
export const liveThings = (state) => state.things.filter(isLive);
export const liveTrains = (state) => (state.trains ?? []).filter(isLive);

/**
 * A state of its own to change: the lists are new, what is in them is shared and never changed in place.
 * @param {ParkState} state @returns {ParkState}
 */
export function draftOf(state) {
  return {
    ...state, open: [...state.open], known: [...state.known], wishes: { ...state.wishes },
    rides: [...state.rides], things: [...state.things], paths: new Map(state.paths),
    ...(state.trains ? { trains: [...state.trains] } : {}),
  };
}
