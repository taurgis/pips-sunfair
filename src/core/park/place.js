/** @file The nearest place where something fits, and the path tiles that it needs there. A finger never has to aim. */
import { AHEAD, RIDES, THINGS, facesOf, hidden, specOf, turns } from '../../shared/catalog/index.js';
import { N, xyOf } from '../../shared/iso.js';
import { deepOf, tallOf } from '../coaster/tall.js';
import { ARCH } from '../../shared/water.js';
import { couldSail, meets, sail } from './boats.js';
import { gateTiles } from './hung.js';
import { bridgesOf } from './bridges.js';
import { aheadOf, aroundOf, beside, block, frontOf, rideTiles, rowsOf } from './stays.js';
import { wayTo } from './ways.js';

/** @typedef {import('./grid.js').Grid} Grid */
/** How far from the finger a place is looked for, in tiles. */
const REACH = 5;

const OFFSETS = [];
for (let b = -REACH; b <= REACH; b++) for (let a = -REACH; a <= REACH; a++) OFFSETS.push([a, b]);
OFFSETS.sort((p, q) => p[0] * p[0] + p[1] * p[1] - (q[0] * q[0] + q[1] * q[1]));

/** What a tile of new path counts for, in tiles that the finger is away, and the most that all of them count for. */
const NEW_WAY = 0.25;
const MOST_WAY = 1.5;
/**
 * What it counts for when the path does not come straight to the counter, when something that is moved has to look another
 * way, when the counter is on a side that cannot be seen, and when something tall hides it.
 */
const ASIDE = 0.6;
const OTHER_WAY = 0.25;
const UNSEEN = 0.2;
const BEHIND = 0.5;

/** The ways to try: the one that was asked for, or, when that is left to the park, all for which there are pictures. */
function waysFor(kind, face) {
  if (face === 0 || face === 1 || face === 2 || face === 3) return turns(kind) ? [face] : [0];
  return facesOf(kind);
}

const apart = (dx, dy) => Math.sqrt(dx * dx + dy * dy);

/**
 * The tiles of a ride's lot that are built on: all but its yard.
 * @param {{ kind: string, x: number, y: number, face?: number }} ride
 */
export const builtOn = (ride) => rowsOf(ride, 0, deepOf(ride.kind));

/** The water that boats can use, as `sailable` in boats.js sees it, but from the grid. */
function boatWater(grid) {
  const wet = grid.water.slice();
  for (let tile = 0; tile < wet.length; tile++) if (wet[tile] && !(grid.built(tile) === false && grid.clears(tile, ARCH))) wet[tile] = 0;
  for (const tile of gateTiles(grid)) wet[tile] = 0;
  return grid.keepOff(wet);
}

/** Whether every bridge over boats keeps its ramps with these tiles laid as path too, and these as boat ways. */
function bridgesHold(grid, ways, held, way = []) {
  const sailed = grid.sailed().slice();
  for (const tile of way) sailed[tile] = 1;
  if (!sailed.includes(1)) return true;
  const path = grid.path.slice();
  for (const tile of ways) path[tile] = 1;
  const no = grid.held();
  for (const tile of held) no[tile] = 1;
  return !bridgesOf({ path, sailed, held: no }).bad.length;
}

/** The boats of a quay here, when its water comes round and no other quay sails on it. */
function quayHere(grid, ride) {
  const boats = sail(boatWater(grid), ride);
  return boats && !meets(boats.way, grid.sailed()) ? boats : null;
}

/**
 * A ride with its lot at exactly this corner. `low` are the tiles under a low track, which has to be free grass too.
 * @param {number} [face] @param {boolean} [quay] whether it needs water for boats behind it
 * @returns {{ x: number, y: number, face?: 1|2|3, gate: number, out: number, ways: number[], boats?: import('../../contracts.js').BoatWay }|null}
 */
export function rideAt(grid, net, kind, x, y, low = [], face = 0, quay = RIDES[kind].boats) {
  const { lot, row, gate, out } = rideTiles({ kind, x, y, face });
  // The row is a path along the ride, and a gate is never on rails.
  if (!lot.every(grid.free) || !row.every((tile) => tile >= 0 && grid.walk(tile) && !grid.rail[tile] && !grid.water[tile])) return null;
  const boats = quay ? quayHere(grid, { kind, x, y, face }) : null;
  if (quay && !boats) return null;
  // Nothing is put down into a track that goes over it; the yard in front is as low as a path.
  if (!builtOn({ kind, x, y, face }).every((tile) => grid.clears(tile, tallOf(kind)))) return null;
  if (!grid.spaced({ kind, x, y, face })) return null;
  const inside = new Set(lot);
  // Rails may run low over water that no boats sail on: they splash there.
  if (!low.every((tile) => inside.has(tile) || grid.free(tile) || (grid.openWater(tile) && !grid.sailed()[tile]))) return null;
  const barred = new Set([...lot, ...low]);
  // Its way in and out are its own: two lines at one tile would walk through each other.
  if (row.some((tile) => barred.has(tile)) || grid.taken.has(gate) || grid.taken.has(out)) return null;
  // The row in front of the lot is path. When it does not touch the network, a way grows from it.
  const touches = row.some((tile) => net[tile] || beside(tile).some((next) => net[next] && !barred.has(next)));
  const way = touches ? [] : wayTo(grid, net, row, barred);
  if (!way) return null;
  const ways = [...new Set([...row, ...way])].filter((tile) => !grid.path[tile]);
  if (!bridgesHold(grid, ways, row, boats?.way)) return null;
  return { x, y, ...(face ? { face: /** @type {1|2|3} */ (face) } : {}), gate, out, ways, ...(boats ? { boats } : {}) };
}

/**
 * The best of some places: near the finger, and at a path that is there already. Every try has its distance, and `find` gives
 * the place, with `worse` for what else it counts. The nearest are tried first, so most need no look; of two as good, the one
 * that was listed first.
 * @param {{ far: number, find: () => any }[]} tries
 * @returns {any}
 */
function best(tries) {
  let found = null;
  let least = Infinity;
  for (const { far, find } of tries.sort((a, b) => a.far - b.far)) {
    if (far >= least) break;
    const place = find();
    if (!place) continue;
    const { worse = 0, ...rest } = place;
    const count = far + worse + Math.min(MOST_WAY, rest.ways.length * NEW_WAY);
    if (count < least) [found, least] = [rest, count];
  }
  return found;
}

/** What it counts for that something looks this way, when it looked `now` before. */
const costOf = (way, now) => (hidden(way) ? UNSEEN : 0) + (now === undefined || now === way ? 0 : OTHER_WAY);

/**
 * The best lot for a ride round the point (px, py) that the finger means.
 * @param {number} [face] the way it has to look; without it the park finds that too
 * @param {{ now?: number, reach?: number }} [how] the way it looked before, and how far from the point a lot may be
 */
export function rideNear(grid, net, kind, px, py, face, how = {}) {
  const { now, reach = REACH } = how;
  return best(waysFor(kind, face).flatMap((way) => {
    const { w, h } = specOf({ kind, face: way });
    const [x0, y0] = [Math.round(px - w / 2), Math.round(py - h / 2)];
    const cost = costOf(way, now);
    return OFFSETS.filter(([a, b]) => Math.abs(a) <= reach && Math.abs(b) <= reach).map(([a, b]) => ({
      far: apart(x0 + a + w / 2 - px, y0 + b + h / 2 - py) + cost,
      find: () => rideAt(grid, net, kind, x0 + a, y0 + b, [], way),
    }));
  }));
}

/** Whether something tall stands before the counter of a stall, between it and whoever looks at the park. */
function behind(grid, tile, face) {
  if (face > 1) return false;
  return [tile + N + 1, aheadOf({ tile, face }) + (face ? N : 1)].some(grid.hides);
}

/** A stall on this tile: free tiles for it and for who stands before it, and a path beside the latter. */
function stallAt(grid, net, kind, tile, face) {
  const front = frontOf(tile, face);
  const ahead = aheadOf({ tile, face });
  if (!grid.free(tile) || !grid.free(front) || !grid.empty(ahead) || !grid.clears(tile, tallOf(kind))) return null;
  const around = aroundOf(tile, face).filter((next) => !grid.rail[next] && !grid.doors.has(next));
  const joined = around.find((next) => net[next]);
  const way = joined === undefined ? wayTo(grid, net, around, new Set([tile, front])) : [];
  if (!way) return null;
  const gate = joined ?? way[0];
  if (grid.water[gate] || !bridgesHold(grid, way, [gate])) return null;
  const looks = face ? { face } : {};
  const worse = (gate === ahead ? 0 : ASIDE) + (behind(grid, tile, face) ? BEHIND : 0);
  return { tile, ...looks, front, gate, ways: way.filter((step) => !grid.path[step]), worse };
}

/** One tile: beside a path, or anywhere on grass. */
function smallAt(grid, net, kind, tile) {
  if (!grid.free(tile) || !grid.clears(tile, tallOf(kind))) return null;
  if (THINGS[kind].on !== 'beside') return { tile, ways: [] };
  const gate = beside(tile).find((next) => net[next] && !grid.water[next] && bridgesHold(grid, [], [next]));
  return gate === undefined ? null : { tile, gate, ways: [] };
}

/** The tiles round a point, each with how far its middle is from it, the nearest first. */
function nearest(px, py, reach = REACH) {
  const [x0, y0] = [Math.floor(px), Math.floor(py)];
  const list = block(x0 - reach, y0 - reach, 2 * reach + 1, 2 * reach + 1).filter((tile) => tile >= 0);
  return list.map((tile) => {
    const [x, y] = xyOf(tile);
    return { tile, far: apart(x + 0.5 - px, y + 0.5 - py) };
  }).sort((a, b) => a.far - b.far || a.tile - b.tile);
}

/** The best place for a thing round the point that the finger means; `face` and `how` as for a ride. */
export function thingNear(grid, net, kind, px, py, face, how = {}) {
  const { now, reach = REACH } = how;
  if (!THINGS[kind].friend) {
    for (const { tile } of nearest(px, py, reach)) {
      const found = smallAt(grid, net, kind, tile);
      if (found) return found;
    }
    return null;
  }
  return best(waysFor(kind, face).flatMap((way) => {
    // The finger means the middle of the stall and the place before it: half a tile ahead of the counter.
    const [ax, ay] = AHEAD[way];
    const cost = costOf(way, now);
    return nearest(px - ax / 2, py - ay / 2, reach).map(({ tile, far }) => ({ far: far + cost, find: () => stallAt(grid, net, kind, tile, way) }));
  }));
}

/**
 * The nearest place where a new quay would have water to sail on, however far from the finger: to show a child where
 * another one can go.
 * @returns {{ x: number, y: number, face?: 1|2|3 }|null}
 */
export function quayElsewhere(grid, net, kind, px, py) {
  const wet = [...grid.water.keys()].filter((tile) => grid.water[tile]).map(xyOf);
  if (!wet.length) return null;
  const spots = [];
  for (const face of facesOf(kind)) {
    const { w, h } = specOf({ kind, face });
    const reach = w + h;
    const [left, right] = [Math.min(...wet.map(([x]) => x)) - reach, Math.max(...wet.map(([x]) => x)) + 1];
    const [top, bottom] = [Math.min(...wet.map(([, y]) => y)) - reach, Math.max(...wet.map(([, y]) => y)) + 1];
    for (let y = Math.max(0, top); y <= bottom; y++) {
      for (let x = Math.max(0, left); x <= right; x++) {
        spots.push({ far: apart(x + w / 2 - px, y + h / 2 - py), find: () => rideAt(grid, net, kind, x, y, [], face) });
      }
    }
  }
  const found = best(spots);
  return found && { x: found.x, y: found.y, ...(found.face ? { face: found.face } : {}) };
}

/**
 * The rail that goes too low over what the finger wants to put down here, to show what is in the way.
 * @returns {{ where?: [number, number, number] }}
 */
export function hindering(grid, kind, px, py) {
  const spec = RIDES[kind];
  const tiles = spec
    ? builtOn({ kind, x: Math.round(px - spec.w / 2), y: Math.round(py - spec.h / 2) }).filter((tile) => tile >= 0)
    : [grid.under(px, py)].filter((tile) => tile >= 0);
  const low = tiles.find((tile) => !grid.clears(tile, tallOf(kind)));
  const where = low === undefined ? null : grid.railAt(low);
  return where ? { where } : {};
}

/** Why no quay fits round this point: no water that comes round near, or what is on it or beside it. */
export function whyNoQuay(grid, kind, px, py) {
  const wet = boatWater(grid);
  let why = /** @type {'no-water'|'boats'|'no-room'} */ ('no-water');
  for (const face of facesOf(kind)) {
    const { w, h } = specOf({ kind, face });
    const [x0, y0] = [Math.round(px - w / 2), Math.round(py - h / 2)];
    for (const [a, b] of OFFSETS) {
      if (!couldSail(wet, kind, x0 + a, y0 + b, face)) continue;
      if (!quayHere(grid, { kind, x: x0 + a, y: y0 + b, face })) return 'boats';
      why = 'no-room';
    }
  }
  return why;
}

/**
 * Why nothing fits round this point.
 * @returns {import('../../contracts.js').Refusal}
 */
export function whyNot(grid, kind, px, py) {
  const tile = grid.under(px, py);
  const closed = grid.closed(tile);
  if (closed) return closed;
  if (RIDES[kind]?.boats) return whyNoQuay(grid, kind, px, py);
  const thing = THINGS[kind];
  if (thing?.on === 'beside' && !thing.friend && nearest(px, py).some((near) => grid.free(near.tile))) return 'not-beside-path';
  return 'no-room';
}
