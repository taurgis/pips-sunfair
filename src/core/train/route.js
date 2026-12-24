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
/** How dear it is to stray from the line, and how near to one of its points counts as there, unless a map says so. */
const HOLD = 0.05;
const NEAR = 2;
const STATES = TILES * 8 * 2;
/** So many places are looked at between two breaths. */
const BREATH = 300;
const MOST = 40000;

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

/** The room that one search needs, kept from one leg to the next. */
export const searchRoom = () => ({
  cost: new Float64Array(STATES), from: new Int32Array(STATES), seen: new Int32Array(STATES), round: 0, field: new Float32Array(TILES),
});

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
  for (let s = state; s >= 0; s = room.from[s]) out.push([Math.floor(s / 16), Math.floor(s / 2) % 8]);
  return out.reverse();
}

/** Rails that go on from here reach so many tiles. */
const ROOM = 100;

/** Whether rails can go on from this end of a stop, and are not shut in at once. */
export function roomy(ground, used, tile, dir) {
  const map = { ground, used, end: -1 };
  const seen = new Set([tile * 8 + dir]);
  const tiles = new Set();
  const todo = [tile * 8 + dir];
  for (let i = 0; i < todo.length && tiles.size < ROOM; i++) {
    const at = Math.floor(todo[i] / 8);
    const d = todo[i] % 8;
    for (let turn = -1; turn <= 1; turn++) {
      if (turn && (i === 0 || !open(ground, at))) continue;
      const e = (d + turn + 8) % 8;
      const next = at + DIR[e][0] + DIR[e][1] * N;
      if (seen.has(next * 8 + e) || stepCost(map, at, e, next) < 0) continue;
      seen.add(next * 8 + e);
      tiles.add(next);
      todo.push(next * 8 + e);
    }
  }
  return tiles.size >= ROOM;
}

/**
 * A search as steps: `yield` now and then. `map.used` marks what rails (1) or a bend (2) take already; `goal` says
 * when it has arrived. The first step goes straight on when `straight` is set.
 * @param {{ ground: Uint8Array, used: Uint8Array, end: number, hold?: number, within?: number }} map
 * @param {ReturnType<typeof searchRoom>} room
 * @param {{ tile: number, dir: number, straight: boolean }} start
 * @param {{ tile: number, dir: number }|{ near: number }} goal a tile to arrive at in a direction, or a tile to come near
 * @yields {void}
 * @returns {Generator<void, [number, number][]|null>} the tiles with the directions into them, the start first
 */
export function* route(map, room, start, goal) {
  const { cost, from, seen, field } = room;
  const round = ++room.round;
  const exact = 'tile' in goal;
  const target = exact ? goal.tile : goal.near;
  map.end = exact ? goal.tile : -1;
  const list = heap();
  const first = start.tile * 16 + start.dir * 2;
  cost[first] = 0;
  from[first] = -1;
  seen[first] = round;
  list.add(octile(start.tile, target), first);
  for (let looked = 0; list.size && looked < MOST; looked++) {
    if (looked % BREATH === BREATH - 1) yield;
    const state = list.pop();
    const turned = state % 2;
    const dir = Math.floor(state / 2) % 8;
    const tile = Math.floor(state / 16);
    const moved = state !== first;
    if (moved && (exact ? tile === goal.tile && dir === goal.dir : octile(tile, target) <= (map.within ?? NEAR) && open(map.ground, tile))) {
      return back(room, state);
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
      if (turn) extra += turned ? 1.6 : 0.3;
      const long = e % 2 ? 1.414 : 1;
      const whole = cost[state] + long * (1 + (map.hold ?? HOLD) * f * f) * (map.ground[next] & 2 ? 1.15 : 1) + extra;
      const to = next * 16 + e * 2 + (turn ? 1 : 0);
      if (seen[to] === round && cost[to] <= whole) continue;
      seen[to] = round;
      cost[to] = whole;
      from[to] = state;
      list.add(whole + octile(next, target), to);
    }
  }
  return null;
}
