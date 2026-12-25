/**
 * @file The bytes of the ground for `painter.map` at one moment: the land, paths, yards, how worn they are, where a puddle
 * can grow, and for each tile the row that its colours come from (`GroundByte` in contracts/picture.js).
 */
import { RIDES, THINGS, unturnPoint } from '../../shared/catalog/index.js';
import { rideTiles } from '../../core/park/stays.js';
import { PIP_HOME } from '../../core/world/index.js';
import { rnd } from '../../core/world/noise.js';
import { N, TILES, xyOf } from '../../shared/iso.js';
import { HOME } from '../../shared/water.js';

export const PATH = 8;
const PUDDLE = 16;
export const YARD = 32;
/** The two bits from here up say how worn a path is, 0 to 3. */
const WEAR = 64;

/** Is what was put down there at tick t? @param {{ opens: number, until?: number, before?: [number, number][] }} stay @param {number} t */
const there = (stay, t) => (t >= stay.opens && (stay.until === undefined || t < stay.until))
  || Boolean(stay.before?.some(([from, to]) => t >= from && t < to));

/** The ticks at which something on the ground appears or goes, in order. Between two of them the ground does not change. */
export function changesOf(state) {
  const ticks = new Set();
  for (const stay of [...state.rides, ...state.things, ...state.paths.values(), ...(state.water?.values() ?? [])]) {
    ticks.add(stay.opens);
    if (stay.until !== undefined) ticks.add(stay.until);
    for (const [from, to] of stay.before ?? []) ticks.add(from).add(to);
  }
  for (const ride of state.rides) if (ride.boats && ride.until !== undefined) ticks.add(ride.until + ride.boats.round + HOME);
  return Int32Array.from(ticks).sort();
}

/** Never two side by side, so that puddles stay puddles. */
const low = (x, y) => rnd(x + 3, y + 3, 21) < 0.2;
const puddleAt = (x, y) => low(x, y) && !low(x - 1, y) && !low(x, y - 1) && !low(x - 1, y - 1) && !low(x + 1, y - 1);

/** The paths that are walkable at tick t: the roads of the island and what was laid. 1 for each. */
export function pathsAt(world, state, t, out = new Uint8Array(TILES)) {
  out.set(world.road);
  for (const [tile, stay] of state.paths) if (there(stay, t)) out[tile] = 1;
  return out;
}

/**
 * Where water that a child drew is to be seen at tick t. 1 for each. After a way or a quay has gone, its boats finish their
 * round: that long their water stays, also where the child has drawn grass over it.
 */
export function waterAt(state, t, out = new Uint8Array(TILES)) {
  out.fill(0);
  for (const [tile, stay] of state.water ?? []) if (there(stay, t)) out[tile] = 1;
  for (const { boats, until } of state.rides) if (boats && until !== undefined && t >= until && t < until + boats.round + HOME) {
    for (const tile of boats.way) out[tile] = 1;
  }
  return out;
}

/** The tiles that boats sail on at tick t. 1 for each. */
export function sailedAt(state, t, out = new Uint8Array(TILES)) {
  out.fill(0);
  for (const ride of state.rides) if (ride.boats && there(ride, t)) for (const tile of ride.boats.way) out[tile] = 1;
  return out;
}

/** The yards in front of the rides, the place to stand in front of a stall, and Pip's own, at tick t. 1 for each. */
export function yardsAt(state, t, out = new Uint8Array(TILES)) {
  out.fill(0);
  out[PIP_HOME] = 1;
  for (const ride of state.rides) {
    const spec = RIDES[ride.kind];
    if (!spec || !there(ride, t)) continue;
    // The yard lies ahead of the ride, on the side that it looks to.
    const from = Math.min(spec.h - 1, Math.floor(spec.front + 0.1));
    for (const tile of rideTiles(ride).lot) {
      if (tile < 0) continue;
      const [x, y] = xyOf(tile);
      if (unturnPoint([x + 0.5 - ride.x, y + 0.5 - ride.y], spec.w, spec.h, ride.face)[1] >= from) out[tile] = 1;
    }
  }
  for (const thing of state.things) if (THINGS[thing.kind] && thing.front !== undefined && there(thing, t)) out[thing.front] = 1;
  return out;
}

/** How often a tile lies on the shortest way from the gate to something, for `wearOf`. */
const USED = [2, 5, 11];

/**
 * How worn each path is, 0 to 3: the more ways from the gate to the rides and stalls go over it, the more it is trodden.
 * @param {Uint8Array} paths from `pathsAt` @param {number[]} gates @param {number[]} goals path tiles that animals walk to
 */
export function wearOf(paths, gates, goals) {
  const from = new Int16Array(TILES).fill(-1);
  const queue = [];
  for (const gate of gates) {
    from[gate] = gate;
    queue.push(gate);
  }
  for (let i = 0; i < queue.length; i++) {
    const tile = queue[i];
    const [x, y] = xyOf(tile);
    for (const next of [y > 0 ? tile - N : -1, x > 0 ? tile - 1 : -1, x < N - 1 ? tile + 1 : -1, y < N - 1 ? tile + N : -1]) {
      if (next < 0 || from[next] >= 0 || !paths[next]) continue;
      from[next] = tile;
      queue.push(next);
    }
  }
  const count = new Uint16Array(TILES);
  for (const goal of goals) {
    for (let tile = goal; tile >= 0 && from[tile] >= 0; tile = from[tile]) {
      count[tile]++;
      if (from[tile] === tile) break;
    }
  }
  const wear = new Uint8Array(TILES);
  for (let i = 0; i < TILES; i++) if (count[i]) wear[i] = count[i] >= USED[2] ? 3 : count[i] >= USED[1] ? 2 : count[i] >= USED[0] ? 1 : 0;
  return wear;
}

/** Where animals walk to at tick t: the ways into the rides and the places in front of the stalls. */
export function goalsAt(state, t) {
  const goals = [];
  for (const ride of state.rides) if (there(ride, t) && ride.gate !== undefined) goals.push(ride.gate);
  for (const thing of state.things) if (there(thing, t) && thing.gate !== undefined) goals.push(thing.gate);
  return goals;
}

/**
 * The bytes of `painter.map`.
 * @param {Uint8Array} ground to write, one byte a tile
 * @param {{ world: any, paths: Uint8Array, yards: Uint8Array, wear: Uint8Array, hidden?: (tile: number) => boolean,
 *   water?: Uint8Array, bare?: (tile: number) => boolean }} parts `hidden`: tiles of a path or of water that has not come
 *   that far yet. `water`: where it lies; a path over it is a bridge, which the land does not draw. `bare`: path tiles
 *   that show no stones, because a ramp stands on them
 */
export function fillGround(ground, { world, paths, yards, wear, hidden, water, bare }) {
  for (let tile = 0; tile < TILES; tile++) {
    let byte = world.ground[tile];
    // The bit of a yard without the bit of a path: water (`GroundByte`).
    if (byte && water?.[tile] && !hidden?.(tile)) byte |= YARD;
    else if (byte && (paths[tile] || yards[tile]) && !hidden?.(tile) && !bare?.(tile)) {
      byte |= PATH;
      if (yards[tile] && !paths[tile]) byte |= YARD;
      else byte |= wear[tile] * WEAR;
      if (puddleAt(tile % N, Math.floor(tile / N))) byte |= PUDDLE;
    }
    ground[tile] = byte;
  }
  return ground;
}
