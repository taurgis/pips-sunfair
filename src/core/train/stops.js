/**
 * @file The places for stops along a line: six straight tiles of rail, a platform of four beside them, and a path
 * that can grow to it. The best ones are taken, well apart, and a line that is no loop gets one at each end.
 */
import { N, TILES } from '../../shared/iso.js';
import { DIR, HALT, LEAST_STOPS, MOST_STOPS, PLATFORM } from './constants.js';
import { LIE, PATH, crossable, open } from './ground.js';
import { roomy } from './route.js';

/** A path grows at most this far to a platform. */
const LANE = 12;
/** A stop for about every so many tiles of rail. */
const EVERY = 24;

/**
 * @typedef {{
 *   s: number, dir: number, side: 1|-1, rails: number[], platform: number[], cost: number, gate?: number, lane?: number[],
 *   keep?: number[],
 * }} Spot `s`: the place along the line; `lane`: the new path tiles, from the gate on; `keep`: what it holds
 */

const inside = (x, y) => x > 0 && y > 0 && x < N - 1 && y < N - 1;

/** How many steps over free grass from each tile to a path, and 99 beyond `LANE`. */
function toPaths(ground) {
  const far = new Uint8Array(TILES).fill(99);
  let row = [];
  for (let tile = 0; tile < TILES; tile++) {
    if (ground[tile] & PATH) {
      far[tile] = 0;
      row.push(tile);
    }
  }
  for (let d = 1; d <= LANE && row.length; d++) {
    const next = [];
    for (const tile of row) {
      for (const to of [tile + 1, tile - 1, tile + N, tile - N]) {
        if (to >= 0 && to < TILES && far[to] === 99 && ground[to] & LIE) {
          far[to] = d;
          next.push(to);
        }
      }
    }
    row = next;
  }
  return far;
}

/** The path tiles from a platform end to the nearest path, the end first; empty when it is a path; null if none. */
function laneFrom(ground, from, barred) {
  if (barred.has(from)) return null;
  if (ground[from] & PATH) return [];
  if (!(ground[from] & LIE)) return null;
  const came = new Map([[from, -1]]);
  let row = [from];
  for (let d = 0; d < LANE && row.length; d++) {
    const next = [];
    for (const tile of row) {
      for (const to of [tile + N, tile + 1, tile - 1, tile - N]) {
        if (ground[to] & PATH) {
          const way = [];
          for (let t = tile; t >= 0; t = came.get(t)) way.push(t);
          return way.reverse();
        }
        if (!(ground[to] & LIE) || barred.has(to) || came.has(to)) continue;
        came.set(to, tile);
        next.push(to);
      }
    }
    row = next;
  }
  return null;
}

/** The tiles of a stop whose first rail is at (x, y), or null where it does not fit. */
export function spotAt(ground, x, y, dir, side) {
  const [a, b] = DIR[dir];
  const [u, v] = DIR[(dir + side * 2 + 8) % 8];
  const rails = [];
  const platform = [];
  for (let k = 0; k < HALT; k++) {
    const tile = (y + b * k) * N + x + a * k;
    if (!inside(x + a * k, y + b * k) || !(ground[tile] & LIE)) return null;
    rails.push(tile);
    if (k >= PLATFORM) continue;
    const beside = tile + v * N + u;
    if (!(ground[beside] & LIE)) return null;
    platform.push(beside);
  }
  return { rails, platform };
}

/** The two tiles from which somebody can step onto a platform: in line with it, before and after. */
const ends = ({ platform, dir }) => {
  const step = DIR[dir][0] + DIR[dir][1] * N;
  return [platform[0] - step, platform[PLATFORM - 1] + step];
};

/** Rails can go on from this end of the stop. */
function leads(ground, tile, dir) {
  return open(ground, tile) || crossable(ground, tile, dir);
}

/** Which way the line runs at place `s`, as a step of length one. */
function headingAt(points, closed, s) {
  const n = points.length;
  const at = (k) => points[closed ? (k + n) % n : Math.min(n - 1, Math.max(0, k))];
  const [ax, ay] = at(s - 3);
  const [bx, by] = at(s + 3);
  const long = Math.sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay)) || 1;
  return [(bx - ax) / long, (by - ay) / long];
}

/** The place along the line nearest to a point, and how far it is. */
function nearestOn(points, x, y) {
  let best = 0;
  let far = Infinity;
  for (let k = 0; k < points.length; k++) {
    const d = (points[k][0] - x) * (points[k][0] - x) + (points[k][1] - y) * (points[k][1] - y);
    if (d < far) {
      far = d;
      best = k;
    }
  }
  return { s: best, off: Math.sqrt(far) };
}

/**
 * Every place for a stop near the line.
 * @param {Uint8Array} ground @param {[number, number][]} points @param {boolean} closed
 * @param {number[]} gates the gates of the rides, for a stop near one
 * @param {{ reach: number, fit: number }} how `reach`: how far beside the line, in tiles; `fit`: how well it has to
 *   point the way of the line, 1 for just so
 * @yields {void}
 * @returns {Generator<void, Spot[]>} the cheapest first
 */
export function* allSpots(ground, points, closed, gates, how) {
  const n = points.length;
  const far = toPaths(ground);
  const found = [];
  const by = (tile, gate) => Math.abs((gate % N) - (tile % N)) + Math.abs(Math.floor(gate / N) - Math.floor(tile / N)) < 12;
  const near = (tile) => Math.min(3, gates.filter((gate) => by(tile, gate)).length);
  let [x0, y0, x1, y1] = [N, N, 0, 0];
  for (const [x, y] of points) {
    [x0, y0] = [Math.min(x0, Math.floor(x)), Math.min(y0, Math.floor(y))];
    [x1, y1] = [Math.max(x1, Math.floor(x)), Math.max(y1, Math.floor(y))];
  }
  const grow = how.reach + 3;
  for (let y = Math.max(1, y0 - grow); y <= Math.min(N - 2, y1 + grow); y++) {
    yield;
    for (let x = Math.max(1, x0 - grow); x <= Math.min(N - 2, x1 + grow); x++) {
      if (!(ground[y * N + x] & LIE)) continue;
      for (let dir = 0; dir < 8; dir += 2) {
        const [a, b] = DIR[dir];
        for (const side of /** @type {(1|-1)[]} */ ([1, -1])) {
          const spot = spotAt(ground, x, y, dir, side);
          if (!spot) continue;
          const { s, off } = nearestOn(points, x + 0.5 + a * 2.5, y + 0.5 + b * 2.5);
          if (off > how.reach) continue;
          const [hx, hy] = headingAt(points, closed, s);
          const fit = hx * a + hy * b;
          if (fit < how.fit) continue;
          const lane = Math.min(...ends({ platform: spot.platform, dir }).map((tile) => (ground[tile] & (PATH | LIE) ? far[tile] : 99)));
          if (lane > LANE) continue;
          if ((closed || s > 9) && !leads(ground, spot.rails[0] - a - b * N, dir)) continue;
          if ((closed || s < n - 10) && !leads(ground, spot.rails[HALT - 1] + a + b * N, dir)) continue;
          const cost = off * 0.8 + (1 - fit) * 9 + lane * 0.35 - near(spot.rails[2]) * 1.3;
          found.push({ s, dir, side, ...spot, cost });
        }
      }
    }
  }
  return found.sort((p, q) => p.cost - q.cost || p.s - q.s);
}

/** Whether rails can leave a stop at the ends where the line goes on. */
function leaves(ground, spot, used, before, after) {
  const [first, last] = [spot.rails[0], spot.rails[HALT - 1]];
  return (!before || roomy(ground, used, first, (spot.dir + 4) % 8)) && (!after || roomy(ground, used, last, spot.dir));
}

/** Gives a spot its path and what it holds, when nothing of it is in `taken`. */
export function settle(ground, spot, taken) {
  if (spot.rails.some((tile) => taken.has(tile)) || spot.platform.some((tile) => taken.has(tile))) return false;
  const [a, b] = DIR[spot.dir];
  const step = a + b * N;
  // Rails go straight on before and behind it, so the path does not start there.
  const straight = [spot.rails[0] - step, spot.rails[0] - 2 * step, spot.rails[HALT - 1] + step, spot.rails[HALT - 1] + 2 * step];
  const barred = new Set([...spot.rails, ...spot.platform, ...straight, ...taken]);
  let best = null;
  for (const end of ends(spot)) {
    const lane = laneFrom(ground, end, barred);
    if (lane && (!best || lane.length < best.lane.length)) best = { lane, gate: end };
  }
  if (!best) return false;
  spot.gate = best.gate;
  spot.lane = best.lane;
  spot.keep = [...spot.rails, ...spot.platform, ...best.lane, best.gate];
  return true;
}

/**
 * The stops of a line, in the order along it. `pins`: places where a stop stood, which are kept where they can.
 * @param {Uint8Array} ground @param {Spot[]} all sorted by cost @param {number} n the length of the line
 * @param {boolean} closed
 * @param {[number, number][]} pins
 * @param {number} most
 * @returns {Spot[]} at least two, or none
 */
export function pickStops(ground, all, n, closed, pins = [], most = MOST_STOPS) {
  const want = Math.max(LEAST_STOPS, Math.min(most, Math.floor(n / EVERY + 0.5)));
  const picked = [];
  const taken = new Set();
  const gap = Math.max(11, (n / want) * 0.62);
  const apart = (a, b) => {
    const d = Math.abs(a - b);
    return closed ? Math.min(d, n - d) : d;
  };
  const used = new Uint8Array(TILES);
  const take = (spot) => {
    if (picked.some((other) => apart(other.s, spot.s) < gap) || !settle(ground, spot, taken)) return false;
    const mine = [...spot.rails, ...spot.platform];
    for (const tile of mine) used[tile] = 1;
    if (!leaves(ground, spot, used, closed || spot.s > 9, closed || spot.s < n - 10)) {
      for (const tile of mine) used[tile] = 0;
      return false;
    }
    picked.push(spot);
    for (const tile of spot.keep) taken.add(tile);
    return true;
  };
  for (const [x, y] of pins) {
    const off = (spot) => Math.abs((spot.rails[2] % N) - x) + Math.abs(Math.floor(spot.rails[2] / N) - y);
    all.filter((spot) => off(spot) < 8).sort((p, q) => off(p) - off(q) || p.cost - q.cost).slice(0, 40).some(take);
  }
  if (!closed) {
    for (const end of [0, n - 1]) {
      if (picked.some((spot) => Math.abs(spot.s - end) < 10)) continue;
      all.filter((spot) => Math.abs(spot.s - end) < 9).map((spot) => ({ spot, cost: spot.cost + Math.abs(spot.s - end) * 0.5 }))
        .sort((p, q) => p.cost - q.cost).slice(0, 60).some((entry) => take(entry.spot));
    }
  }
  for (const spot of all) {
    if (picked.length >= want) break;
    take(spot);
  }
  return picked.length < LEAST_STOPS ? [] : picked.sort((a, b) => a.s - b.s);
}
