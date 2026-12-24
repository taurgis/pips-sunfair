/**
 * @file The cheapest rails from one tile and direction to another, along a piece of the line that was drawn: straight
 * on or half a corner at each tile, over paths only straight, and never through rails that lie there.
 */
import { N, TILES } from '../../shared/iso.js';
import { DIR } from './constants.js';
import { crossable, open } from './ground.js';

/** Rails keep at most this far from their piece of the line, in tiles; further when nothing is found so near. */
export const CORRIDOR = 8;
export const WIDE = 16;
/** How dear it is to stray from the line, and how near to its end counts as there, unless a map says so. */
const HOLD = 0.1;
const NEAR = 2;
/** The rails pass so near to each point of the line that they are led along, unless a map says so. */
const PASS = 2.6;
/** What it costs to leave one of those points out, when the rails cannot come near it, and how many may go at once. */
const SKIP = 60;
const WINDOW = 6;
const PASSED = new Int32Array(WINDOW + 1);
const PRICE = new Float64Array(WINDOW + 1);
const STATES = TILES * 8 * 2;
/** So many places are looked at between two breaths. */
const BREATH = 120;
/** To set a search up costs as much as so many places to look at: there are places where scores are begun in a row. */
const SETUP = 25;
const MOST = 120000;

/** The distance from each tile to a piece of line, 99 where it is out of reach. */
export function fieldOf(points, field = new Float32Array(TILES), reach = CORRIDOR) {
  field.fill(99);
  for (const [u, v] of points) {
    const x1 = Math.min(N - 1, Math.floor(u) + reach + 1);
    const y1 = Math.min(N - 1, Math.floor(v) + reach + 1);
    for (let y = Math.max(0, Math.floor(v) - reach - 1); y <= y1; y++) {
      for (let x = Math.max(0, Math.floor(u) - reach - 1); x <= x1; x++) {
        const d = Math.max(0, Math.sqrt((x + 0.5 - u) * (x + 0.5 - u) + (y + 0.5 - v) * (y + 0.5 - v)) - 0.6);
        const tile = y * N + x;
        if (d <= reach && d < field[tile]) field[tile] = d;
      }
    }
  }
  return field;
}

/** A heap of states, the cheapest first. */
function heap() {
  const keys = [];
  const values = [];
  return {
    get size() { return keys.length; },
    add(key, value) {
      let i = keys.length;
      while (i > 0) {
        const up = (i - 1) >> 1;
        if (keys[up] <= key) break;
        keys[i] = keys[up];
        values[i] = values[up];
        i = up;
      }
      keys[i] = key;
      values[i] = value;
    },
    pop() {
      const out = values[0];
      const key = keys.pop();
      const value = values.pop();
      const n = keys.length;
      if (n) {
        let i = 0;
        for (;;) {
          let next = i * 2 + 1;
          if (next >= n) break;
          if (next + 1 < n && keys[next + 1] < keys[next]) next++;
          if (keys[next] >= key) break;
          keys[i] = keys[next];
          values[i] = values[next];
          i = next;
        }
        keys[i] = key;
        values[i] = value;
      }
      return out;
    },
  };
}

/**
 * The room that one search needs, kept from one leg to the next: a layer for each number of points passed, made when a
 * search first gets there, so that no step has all of them to make. `looked` counts, over all searches,
 * what was done since the last pause.
 */
export const searchRoom = () => ({ layers: [], round: 0, looked: 0, field: new Float32Array(TILES) });

const layerOf = (room, q) => (room.layers[q] ??= { cost: new Float64Array(STATES), from: new Int32Array(STATES), seen: new Int32Array(STATES) });

/**
 * Whether a step from `tile` in direction `dir` may be taken, and what it costs beside its length; -1 if not.
 * `straight`: it may not turn here. `end` is the tile where the rails are to arrive, which may be taken already.
 */
function stepCost(map, tile, dir, next) {
  const { ground, used } = map;
  if (used[next] && next !== map.end) return -1;
  if (dir % 2) {
    const [a, b] = DIR[dir];
    const [c, d] = [tile + a, tile + b * N];
    if (!open(ground, next) || !open(ground, c) || !open(ground, d) || used[c] === 1 || used[d] === 1) return -1;
    return 0;
  }
  if (open(ground, next)) return 0;
  return crossable(ground, next, dir) ? 0.7 : -1;
}

const octile = (a, b) => {
  const x = Math.abs((a % N) - (b % N));
  const y = Math.abs(Math.floor(a / N) - Math.floor(b / N));
  return Math.max(x, y) + 0.414 * Math.min(x, y);
};

/** The states of the way back to the start, from the first on. */
function back(room, state) {
  const out = [];
  for (let s = state; s >= 0; s = room.layers[Math.floor(s / STATES)].from[s % STATES]) out.push([Math.floor(s / 16) % TILES, Math.floor(s / 2) % 8]);
  return out.reverse();
}

const apart = (tile, [u, v]) => {
  const a = (tile % N) + 0.5 - u;
  const b = Math.floor(tile / N) + 0.5 - v;
  return Math.sqrt(a * a + b * b);
};

/** What is still to go from each point to pass, through the ones after it, to the target. */
function chain(via, target) {
  const rest = new Float64Array(via.length + 1);
  let next = [(target % N) + 0.5, Math.floor(target / N) + 0.5];
  for (let q = via.length - 1; q >= 0; q--) {
    const [a, b] = [via[q][0] - next[0], via[q][1] - next[1]];
    rest[q] = rest[q + 1] + Math.sqrt(a * a + b * b);
    next = via[q];
  }
  return rest;
}

/**
 * How far along the points the rails are once they are on `tile`, having passed `m` of them: as they come, or with a few
 * left out that they cannot come near, at a price each. Gives how many there are, and writes each into PASSED and PRICE:
 * this is asked at every step, so nothing is made for it.
 */
function passed(via, tile, m, pass) {
  let q = m;
  while (q < via.length && apart(tile, via[q]) < pass) q++;
  PASSED[0] = q;
  PRICE[0] = 0;
  let some = 1;
  for (let k = q + 1; k < via.length && k <= q + WINDOW; k++) {
    if (apart(tile, via[k]) >= pass) continue;
    PASSED[some] = k + 1;
    PRICE[some++] = (k - q) * SKIP;
  }
  return some;
}

/**
 * A search as steps: `yield` now and then. `map.used` marks what rails (1) or a bend (2) take already; `goal` says
 * when it has arrived, and past which points it goes on the way, in their order. The first step goes straight on when
 * `straight` is set.
 * @param {{ ground: Uint8Array, used: Uint8Array, end: number, hold?: number, within?: number, pass?: number,
 *   partial?: boolean, most?: number }} map with `partial`, rails that cannot arrive end as far along the line as they
 *   came; `most`: so many places are looked at
 * @param {ReturnType<typeof searchRoom>} room
 * @param {{ tile: number, dir: number, straight: boolean }} start
 * @param {({ tile: number, dir: number }|{ near: number }) & { via?: [number, number][] }} goal a tile to arrive at in
 *   a direction, or a tile to come near
 * @yields {void}
 * @returns {Generator<void, [number, number][]|null>} the tiles with the directions into them, the start first
 */
export function* route(map, room, start, goal) {
  const { field } = room;
  const via = goal.via ?? [];
  const count = via.length;
  const round = ++room.round;
  const exact = 'tile' in goal;
  const target = exact ? goal.tile : goal.near;
  const pass = map.pass ?? PASS;
  const rest = chain(via, target);
  const left = (tile, m) => (m < count ? Math.max(0, apart(tile, via[m]) - pass) + rest[m] : octile(tile, target));
  map.end = exact ? goal.tile : -1;
  room.looked += SETUP;
  const list = heap();
  const first = start.tile * 16 + start.dir * 2;
  const begun = layerOf(room, 0);
  begun.cost[first] = 0;
  begun.from[first] = -1;
  begun.seen[first] = round;
  list.add(left(start.tile, 0), first);
  const offer = (next, spot, q, whole, state) => {
    // Arriving pays for the points that are still to come, which are then left out.
    const home = exact ? next === goal.tile : octile(next, target) <= (map.within ?? NEAR) && open(map.ground, next);
    if (home && q < count && count - q <= WINDOW) {
      whole += (count - q) * SKIP;
      q = count;
    }
    const layer = layerOf(room, q);
    const h = left(next, q);
    if (layer.seen[spot] === round && layer.cost[spot] <= whole) return;
    layer.seen[spot] = round;
    layer.cost[spot] = whole;
    layer.from[spot] = state;
    list.add(whole + h, q * STATES + spot);
  };
  // The furthest along the line that any rails came, for `map.partial`.
  let furthest = -1;
  let reached = 0;
  for (let looked = 0; list.size && looked < (map.most ?? MOST); looked++) {
    if (++room.looked >= BREATH) {
      room.looked = 0;
      yield;
    }
    const state = list.pop();
    const turned = state % 2;
    const dir = Math.floor(state / 2) % 8;
    const tile = Math.floor(state / 16) % TILES;
    const m = Math.floor(state / STATES);
    const moved = state !== first;
    const there = m >= count && (exact ? tile === goal.tile && dir === goal.dir
      : octile(tile, target) <= (map.within ?? NEAR) && open(map.ground, tile));
    if (moved && there) return back(room, state);
    if (moved && m > reached && open(map.ground, tile)) {
      reached = m;
      furthest = state;
    }
    if (exact && tile === goal.tile && moved) continue;
    // Over a path it goes straight on.
    const over = moved && !open(map.ground, tile);
    for (let turn = -1; turn <= 1; turn++) {
      if (turn && (over || (!moved && start.straight))) continue;
      const e = (dir + turn + 8) % 8;
      const next = tile + DIR[e][0] + DIR[e][1] * N;
      const f = field[next];
      if (f > WIDE) continue;
      let extra = stepCost(map, tile, e, next);
      if (extra < 0 || (exact && next === goal.tile && e !== goal.dir)) continue;
      if (turn) extra += turned ? 3 : 1.2;
      const long = e % 2 ? 1.414 : 1;
      const whole = room.layers[m].cost[state - m * STATES] + long * (1 + (map.hold ?? HOLD) * f * f) * (map.ground[next] & 2 ? 1.15 : 1) + extra;
      const spot = next * 16 + e * 2 + (turn ? 1 : 0);
      const some = passed(via, next, m, pass);
      for (let k = 0; k < some; k++) offer(next, spot, PASSED[k], whole + PRICE[k], state);
    }
  }
  return map.partial && furthest >= 0 ? back(room, furthest) : null;
}
