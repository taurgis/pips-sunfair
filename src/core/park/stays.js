/** @file What a child put down, as facts: which of it is there, the tiles it takes and the number it gets. */
import { AHEAD, RIDES, THINGS, specOf, turnPoint, turnSize } from '../../shared/catalog/index.js';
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

/**
 * The tile that lies i to the right and j down from the corner of a ride's lot as it looks south, wherever it looks: j = h
 * is the row in front of the lot. -1 off the island.
 * @param {{ kind: string, x: number, y: number, face?: number }} ride
 */
function tileIn({ kind, x, y, face }, i, j) {
  const { w, h } = RIDES[kind];
  const [u, v] = turnPoint([i + 0.5, j + 0.5], w, h, face);
  return inIsland(x + u, y + v) ? tileOf(x + u, y + v) : -1;
}

/** The rows `from` to `to` (not included) of a ride's lot, counted from the back, as tiles. */
export function rowsOf(ride, from, to) {
  const tiles = [];
  for (let j = from; j < to; j++) for (let i = 0; i < RIDES[ride.kind].w; i++) tiles.push(tileIn(ride, i, j));
  return tiles;
}

/**
 * The lot of a ride, and the row in front of it, which is its path: the way in at one end (at the right, when it looks
 * south), the way out at the other.
 * @param {{ kind: string, x: number, y: number, face?: number }} ride
 */
export function rideTiles(ride) {
  const { w, h } = RIDES[ride.kind];
  return { lot: rowsOf(ride, 0, h), row: rowsOf(ride, h, h + 1), gate: tileIn(ride, w - 1, h), out: tileIn(ride, 0, h) };
}

/**
 * The yard of a ride: the rows of its lot in front of the ride itself, where its visitors wait and walk.
 * @param {{ kind: string, x: number, y: number, face?: number }} ride
 */
export const yardTiles = (ride) => rowsOf(ride, Math.min(RIDES[ride.kind].h - 1, Math.floor(RIDES[ride.kind].front + 0.1)), RIDES[ride.kind].h);

/**
 * The box round the places of a ride's line in the park and the step onto it. Who waits moves about inside it.
 * @param {{ kind: string, x: number, y: number, face?: number }} ride
 */
export function lineOf(ride) {
  const { line, door } = specOf(ride);
  const places = [...line, door];
  const [across, down] = [places.map(([x]) => ride.x + x), places.map(([, y]) => ride.y + y)];
  return { x0: Math.min(...across), y0: Math.min(...down), x1: Math.max(...across), y1: Math.max(...down) };
}

/** The tile in front of a stall, on the side that it looks to. */
export const frontOf = (tile, face = 0) => tile + AHEAD[face][0] + AHEAD[face][1] * N;

/** The tile that somebody at a stall comes from: it stays open, so that nobody stands close behind them. */
export const aheadOf = ({ tile, face = 0 }) => frontOf(frontOf(tile, face), face);

/** Where the path may meet the place in front of a stall: straight ahead first, then as the tiles round it come. */
export function aroundOf(tile, face = 0) {
  const front = frontOf(tile, face);
  const ahead = frontOf(front, face);
  return beside(front).filter((next) => next !== tile).sort((a, b) => Number(b === ahead) - Number(a === ahead));
}

/**
 * A stall is its own tile and the place to stand in front of it. Anything else is one tile.
 * @param {{ kind: string, tile: number, face?: number }} thing
 */
export const thingTiles = ({ kind, tile, face }) => (THINGS[kind]?.friend ? [tile, frontOf(tile, face)] : [tile]);

/**
 * The tiles that a ride or thing takes, as a box, and the way it looks.
 * @param {any} stay
 */
export function lotOf(stay) {
  const face = stay.face ? { face: stay.face } : {};
  if (stay.tile === undefined) {
    const [w, h] = turnSize(RIDES[stay.kind].w, RIDES[stay.kind].h, stay.face);
    return { x: stay.x, y: stay.y, w, h, ...face };
  }
  const corner = Math.min(...thingTiles(stay));
  const [w, h] = turnSize(1, THINGS[stay.kind]?.friend ? 2 : 1, stay.face);
  return { x: corner % N, y: Math.floor(corner / N), w, h, ...face };
}

/**
 * The point that a finger means when it asks for a ride or thing to look another way where it stands: the middle of its lot
 * as it then lies. A stall keeps its counter tile; a ride its middle, and four turns bring it back to the same tile.
 * @param {any} stay a ride or thing
 * @param {number} face the way it has to look
 * @returns {[number, number]}
 */
export function turnOnSpot(stay, face) {
  if (stay.tile !== undefined) {
    const [x, y] = [stay.tile % N, Math.floor(stay.tile / N)];
    const deep = THINGS[stay.kind]?.friend ? 0.5 : 0;
    return [x + 0.5 + deep * AHEAD[face][0], y + 0.5 + deep * AHEAD[face][1]];
  }
  const { w, h } = RIDES[stay.kind];
  const half = Math.floor((w - h) / 2);
  const sideways = (face & 1) - ((stay.face ?? 0) & 1);
  const [across, down] = turnSize(w, h, face);
  return [stay.x + sideways * half + across / 2, stay.y - sideways * half + down / 2];
}

/**
 * The area that a ride or thing stands in: for a ride, where the middle of its lot is.
 * @returns {import('../../contracts.js').AreaName}
 */
export function areaOf(world, stay) {
  let { tile } = stay;
  if (RIDES[stay.kind]) {
    const { x, y, w, h } = lotOf(stay);
    tile = tileOf(x + Math.floor(w / 2), y + Math.floor(h / 2));
  }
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
  const id = ['R', 'T', 'FR', 'FT'].includes(list) ? /(?:^|,)i([0-9a-z]+)/.exec(fields) : null;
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
    ...(state.water ? { water: new Map(state.water) } : {}),
  };
}
