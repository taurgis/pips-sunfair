/**
 * @file Boats that sail on the water of the child (docs/water.md section 4): a quay stands with its back to the water, and the
 * boats find their own way round. When the water changes, their way does too. A quay is a ride with `boats`.
 */
import { AHEAD, RIDES } from '../../shared/catalog/index.js';
import { N, TILES, xyOf } from '../../shared/iso.js';
import { ARCH } from '../../shared/water.js';
import { tilesOf } from '../train/way.js';
import { railsOver } from './room.js';
import { beside, liveRides, liveThings, liveTrains, rowsOf } from './stays.js';
import { waterNow } from './water.js';

/** What hangs over the water beside it, low enough to brush a boat or who sits in it (tests/render/rides/lily-boats.test.js). */
export const LEANS = new Set(['icecream', 'pine', 'shelter', 'snowpine', 'willow']);
/** How fast they sail, in tiles a tick (0.6 s), and the most ticks that a round takes. */
const SPEED = 0.36;
const LONGEST = 150;
/** Water on which one can go round has at least so many tiles. */
const RING = 10;

/** The water tiles behind the quay, in the order in which the boats leave: to the west when it looks south. */
export function quayOf(ride) {
  const [a, b] = AHEAD[ride.face ?? 0];
  return rowsOf(ride, 0, 1).map((tile) => {
    const [x, y] = tile < 0 ? [-9, -9] : xyOf(tile);
    return x - a < 0 || y - b < 0 || x - a >= N || y - b >= N ? -1 : (y - b) * N + x - a;
  }).reverse();
}

/**
 * The tiles that lie on a ring with the step from `a` to `b`: from there one can go round without coming back the same
 * way, so that boats never meet (the biconnected part of the water that holds that step).
 */
function ringOf(wet, a, b) {
  const seen = new Int32Array(TILES);
  const low = new Int32Array(TILES);
  const steps = [];
  const stack = [{ tile: a, from: -1, next: 0 }];
  let time = 0;
  seen[a] = low[a] = ++time;
  while (stack.length) {
    const top = stack[stack.length - 1];
    // From a the first step is the one to b: its part closes last.
    const ways = top.tile === a ? [b] : beside(top.tile);
    if (top.next < ways.length) {
      const to = ways[top.next++];
      if (!wet[to] || to === top.from) continue;
      if (!seen[to]) {
        steps.push([top.tile, to]);
        seen[to] = low[to] = ++time;
        stack.push({ tile: to, from: top.tile, next: 0 });
      } else if (seen[to] < seen[top.tile]) {
        steps.push([top.tile, to]);
        low[top.tile] = Math.min(low[top.tile], seen[to]);
      }
      continue;
    }
    stack.pop();
    const under = stack[stack.length - 1];
    if (!under) break;
    low[under.tile] = Math.min(low[under.tile], low[top.tile]);
    if (low[top.tile] < seen[under.tile]) continue;
    const part = new Set();
    for (;;) {
      const [u, v] = steps.pop();
      part.add(u).add(v);
      if (u === under.tile && v === top.tile) break;
    }
    if (part.has(a) && part.has(b)) return part;
  }
  return new Set();
}

/**
 * The way that boats go from a quay: along the bank where the quay is, and round until they are back. The bank stays on
 * their left.
 * @param {Uint8Array} wet @param {number[]} quay water tiles in a row beside the quay, in the order in which the boats leave
 * @returns {number[]|null} tiles in order, the first those of the quay; null when the water does not come round
 */
export function boatWay(wet, quay) {
  if (quay.length < 2 || !quay.every((tile) => tile >= 0 && wet[tile])) return null;
  const ring = ringOf(wet, quay[0], quay[1]);
  if (ring.size < RING || !quay.every((tile) => ring.has(tile))) return null;
  const way = [quay[0]];
  let [x, y] = xyOf(quay[0]);
  const step = quay[1] - quay[0];
  let [dx, dy] = Math.abs(step) === 1 ? [step, 0] : [0, step / N];
  const first = [dx, dy];
  for (let i = 0; i < ring.size + 1; i++) {
    x += dx;
    y += dy;
    // Left, straight on, right: with y down, left of [dx, dy] is [dy, -dx].
    const on = [[dy, -dx], [dx, dy], [-dy, dx]].find(([a, b]) => x + a >= 0 && x + a < N && ring.has((y + b) * N + x + a));
    if (!on) return null;
    [dx, dy] = on;
    if (y * N + x === quay[0]) return dx === first[0] && dy === first[1] && quay.every((tile, n) => way[n] === tile) ? way : null;
    way.push(y * N + x);
  }
  return null;
}

/**
 * The water that boats can use: not under a little train's bridge, and not where a rail hangs too low for a boat with riders.
 * @param {import('../../contracts.js').ParkState} state @param {number} [lifted] the number of a ride that is picked up
 */
export function sailable(state, lifted) {
  const wet = waterNow(state);
  if (!state.water?.size) return wet;
  for (const train of liveTrains(state)) if (train.id !== lifted) for (const tiles of Object.values(tilesOf(train))) for (const tile of tiles) wet[tile] = 0;
  const over = railsOver(state, lifted);
  for (const tile of state.water.keys()) if (wet[tile] && !over.clears(tile, ARCH)) wet[tile] = 0;
  return wet;
}

/**
 * Takes the water beside whatever leans over it, so that boats keep a tile away from it.
 * @param {Uint8Array} wet changed and given back @param {import('../../contracts.js').ParkState} state @param {number} [lifted]
 */
export function keepOff(wet, state, lifted) {
  if (!state.water?.size) return wet;
  for (const thing of liveThings(state)) {
    if (!LEANS.has(thing.kind) || thing.id === lifted) continue;
    const [x, y] = xyOf(thing.tile);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (x + a >= 0 && x + a < N && y + b >= 0 && y + b < N) wet[(y + b) * N + x + a] = 0;
  }
  return wet;
}

/** @returns {import('../../contracts.js').BoatWay|null} the way of the boats of this quay over this water */
export function sail(wet, ride) {
  const way = boatWay(wet, quayOf(ride));
  return way && { way, round: Math.min(LONGEST, Math.round(way.length / SPEED)) };
}

/**
 * The tiles that boats sail on now. @param {import('../../contracts.js').ParkState} state @param {number} [lifted]
 * @returns {Uint8Array}
 */
export function sailedOn(state, lifted) {
  const sailed = new Uint8Array(TILES);
  for (const ride of liveRides(state)) if (ride.boats && ride.id !== lifted) for (const tile of ride.boats.way) sailed[tile] = 1;
  return sailed;
}

/** Whether two ways meet: two quays on one water are not built yet (package WA4), so they never do. */
export const meets = (way, taken) => way.some((tile) => taken[tile]);

/** Whether a quay of this kind, at this lot, could have boats over this water at all. */
export function couldSail(wet, kind, x, y, face) {
  return RIDES[kind]?.boats === true && sail(wet, { kind, x, y, face }) !== null;
}
