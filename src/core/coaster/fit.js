/**
 * @file Where a curve goes in the park: the scale and the place that lie on the fewest things, pieces that still
 * lie in the sea or against something tall pushed aside, and then the straight piece on which a station can stand.
 */
import { clamp, length, nearest } from './maths.js';
import { lengthOf, resample } from './stroke.js';
import { shedBusy } from './hill.js';
import { liftAt } from './profile.js';
import { middleOf, moved, rounded, spaced, tightOf } from './ring.js';
import { RAIL, SIZE, STATION } from './rules.js';

const SCALES = [1, 0.85, 1.15, 0.7, 1.3, 1.45, 0.6, 1.6];
const SHIFTS = [0, -2, 2, -4, 4, -6, 6, -9, 9];
const LEAST = 34; // tiles: a smaller round has no room for a station, a lift and a hill
const BAD = 1.5; // a tile that costs this much is no place for a track
const JOIN = 6; // places on each side of the station that are replaced by a smooth way to the curve
const BACK = 4; // places pinned before the middle of the station, so that the rail starts straight
const ON = 3; // and after its end of the rail, seen from two places along it

/** What it costs to have the track over each tile: the sea and tall things much, low things and paths little. */
export function costsOf(field) {
  const costs = new Float32Array(SIZE * SIZE);
  const open = (u, v) => field.open(u + 0.5, v + 0.5);
  for (let v = 0; v < SIZE; v++) {
    for (let u = 0; u < SIZE; u++) {
      let cost = 4;
      if (open(u, v)) {
        const top = field.top(u + 0.5, v + 0.5);
        cost = top > 4 ? 3 : top > 2.5 ? 1.6 : top > 0 ? 0.25 : field.walk(u + 0.5, v + 0.5) ? 0.08 : 0;
        if (!open(u - 1, v) || !open(u + 1, v) || !open(u, v - 1) || !open(u, v + 1)) cost += 0.3;
      }
      costs[v * SIZE + u] = cost;
    }
  }
  return costs;
}

const costAt = (costs, x, y) => (x >= 0 && y >= 0 && x < SIZE && y < SIZE ? costs[Math.floor(y) * SIZE + Math.floor(x)] : 4);

/** The way, in whole tiles, that brings the parts of a curve in the sea or in something tall onto free ground. */
function ashoreBy(ring, costs) {
  let u = 0;
  let v = 0;
  for (const [x, y] of ring) {
    const to = costAt(costs, x, y) >= BAD ? freeNear(costs, x, y) : null;
    if (!to) continue;
    u += to[0] - x;
    v += to[1] - y;
  }
  // those in trouble count twice: the middle has to move further than their mean
  return [nearest(2 * u / ring.length), nearest(2 * v / ring.length)];
}

/**
 * The best places for a curve, the least changed first among equals. Each is `{ times, dx, dy, ring, cost }`,
 * `ring` rounded and moved.
 * @param {number[][]} base
 * @yields {void}
 */
export function* placesFor(base, costs, most = 6) {
  const long = lengthOf(base, true);
  const found = [];
  const small = long < LEAST ? LEAST / long : 0;
  for (const scale of SCALES) {
    const times = small ? small * Math.max(1, scale) : scale;
    if (long * times < LEAST - 0.5) continue;
    if (small && scale < 1) continue;
    const ring = yield* rounded(spaced(moved(base, times)));
    // a line that lies far out over the sea is first brought towards the land
    const [u, v] = ashoreBy(ring, costs);
    for (const [a, b] of u || v ? [[0, 0], [u, v]] : [[0, 0]]) {
      for (const dy of SHIFTS) {
        for (const dx of SHIFTS) {
          let cost = 0;
          for (const [x, y] of ring) cost += costAt(costs, x + a + dx, y + b + dy);
          cost = cost * 20 / ring.length + 0.03 * (Math.abs(a + dx) + Math.abs(b + dy)) + 0.8 * Math.abs(scale - 1);
          found.push({ times, dx: a + dx, dy: b + dy, ring, cost });
        }
      }
      yield;
    }
  }
  yield;
  found.sort((a, b) => a.cost - b.cost);
  yield;
  const out = [];
  for (const place of found) {
    const like = out.some((o) => Math.abs(o.dx - place.dx) + Math.abs(o.dy - place.dy) < 4 && Math.abs(o.times - place.times) < 0.2);
    if (!like) out.push(place);
    if (out.length >= most) break;
  }
  return out.map((place) => ({ ...place, ring: place.ring.map(([x, y]) => [x + place.dx, y + place.dy]) }));
}

/** The nearest tile's middle where a track may well be, or null. */
function freeNear(costs, x, y) {
  const u = Math.floor(clamp(x, 0, SIZE - 1));
  const v = Math.floor(clamp(y, 0, SIZE - 1));
  for (let r = 1; r < 24; r++) {
    let best = null;
    let far = Infinity;
    for (let b = -r; b <= r; b++) {
      for (let a = -r; a <= r; a += Math.abs(b) === r ? 1 : 2 * r) {
        if (costAt(costs, u + a, v + b) > 0.1) continue;
        const d = length(u + a + 0.5 - x, v + b + 0.5 - y);
        if (d < far) {
          far = d;
          best = [u + a + 0.5, v + b + 0.5];
        }
      }
    }
    if (best) return best;
  }
  return null;
}

/**
 * Only the pieces that lie where no track can be move aside, their neighbours a little with them.
 *
 * @yields {void}
 */
export function* pushed(ring, costs) {
  let out = ring;
  for (let round = 0; round < 3; round++) {
    const n = out.length;
    const delta = out.map(([x, y]) => {
      const to = costAt(costs, x, y) >= BAD ? freeNear(costs, x, y) : null;
      return to ? [to[0] - x, to[1] - y] : null;
    });
    if (!delta.some(Boolean)) break;
    yield;
    out = out.map(([x, y], i) => {
      let best = 0;
      let move = [0, 0];
      for (let k = -5; k <= 5; k++) {
        const d = delta[(i + k + n) % n];
        if (!d) continue;
        const far = length(d[0], d[1]) * (1 - Math.abs(k) / 6);
        if (far > best) {
          best = far;
          move = [d[0] * (1 - Math.abs(k) / 6), d[1] * (1 - Math.abs(k) / 6)];
        }
      }
      return [x + move[0], y + move[1]];
    });
    out = yield* rounded(spaced(out));
  }
  return out;
}

/** True when the station and the first of the lift have room along this row; `low` is the lowest a rail may be. */
function straightFits(low, start, y, dir, top, shed) {
  const at = (s) => low(start + dir * s, y);
  for (let s = -1; s <= STATION; s += 0.5) if (at(s) > RAIL) return false;
  for (let s = STATION + 0.5; s <= STATION + shed + 5; s += 0.5) if (at(s) > liftAt(s - shed, top) - 0.1) return false;
  return true;
}

/** A smooth way from `a`, leaving along `u`, to `b`, arriving along `v`: a place about a tile apart, without its ends. */
function joined(a, u, b, v) {
  const far = length(b[0] - a[0], b[1] - a[1]);
  const c = [a[0] + u[0] * far / 3, a[1] + u[1] * far / 3];
  const d = [b[0] - v[0] * far / 3, b[1] - v[1] * far / 3];
  const count = Math.max(2, nearest(far));
  const out = [];
  for (let k = 1; k < count; k++) {
    const t = k / count;
    const w = [(1 - t) * (1 - t) * (1 - t), 3 * t * (1 - t) * (1 - t), 3 * t * t * (1 - t), t * t * t];
    out.push([0, 1].map((q) => w[0] * a[q] + w[1] * c[q] + w[2] * d[q] + w[3] * b[q]));
  }
  return out;
}

/**
 * The curve with a straight station in it, from where the rail starts. The curve is left where it was but for a
 * few places on each side, which are replaced by a smooth join. Also which of the places are the straight.
 */
function bent(ring, station, shed) {
  const n = ring.length;
  const { i, dir } = station;
  const start = dir > 0 ? station.x : station.x + STATION;
  const y = station.y + 1;
  const first = i - 2;
  const at = (s) => ring[((first + s) % n + n) % n];
  const target = (s) => [start + dir * s, y]; // s: tiles along from the start of the station
  const along = (s) => {
    const [a, b] = [at(s - 2), at(s + 2)];
    const far = length(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / far, (b[1] - a[1]) / far];
  };
  const gap = Math.max(1, Math.min(JOIN, Math.floor((n - 12 - shed) / 2)));
  const on = ON + shed; // under the hill of a boat the way stays straight
  const from = 2 + on + gap;
  const to = n + 2 - BACK - gap;
  const rest = [];
  for (let s = from; s <= to; s++) rest.push(at(s));
  // evenly spaced, or a corner could hide between a long step and short ones
  const way = [
    target(2 + on), ...joined(target(2 + on), [dir, 0], at(from), along(from)), ...rest,
    ...joined(at(to), along(to), target(2 - BACK), [dir, 0]), target(2 - BACK),
  ];
  const back = resample(way, lengthOf(way) / Math.max(4, nearest(lengthOf(way))));
  const out = [];
  for (let s = 0; s <= 2 + on; s++) out.push(target(s));
  out.push(...back.slice(1, -1));
  for (let s = 2 - BACK; s < 0; s++) out.push(target(s));
  const pinned = new Uint8Array(out.length);
  for (let s = 2 - BACK; s <= 2 + on; s++) pinned[(s + out.length) % out.length] = 1;
  return { out, pinned };
}

const BARE = 2; // as bad as this many places where something is in the way
const marks = new Uint8Array(512);
/** How many places of a curve are bent tighter than a coaster likes: a station in a corner makes many. */
const tightIn = (curve) => tightOf(curve, 1.8, marks);

/** How many places of a curve with its station are too low over something: the brakes before, the lift after. */
function blocked(curve, field, top, shed) {
  const n = curve.length;
  let count = 0;
  for (let s = -5; s <= STATION + shed + 4; s++) {
    if (s >= -1 && s <= STATION) continue;
    const [x, y] = curve[(s + n) % n];
    if (!field.clear(x, y, s < 0 ? RAIL : liftAt(s - shed, top) - 0.1)) count++;
    const [u, v] = curve[(s + 1 + n) % n];
    const far = length(u - x, v - y) || 1;
    // brakes that no post can hold are as bad as brakes that are in the way
    if (s < 0 && field.bare(x, y, (u - x) / far, (v - y) / far)) count += BARE;
  }
  return count;
}

/**
 * Where a station can stand on the curve: on a piece that runs nearly along x and lies beside a lot with room.
 * The best first: `{ i, x, y, dir, score }`, `i` the place of the ring at the middle of the station.
 * @yields {void}
 */
export function* stationsOn(ring, field, top, most = 4) {
  const n = ring.length;
  const shed = field.shed ?? 0;
  const found = [];
  field.setHome(null);
  // places next to each other on the curve ask for the same straights
  const seen = new Map();
  const floors = new Map();
  const low = (x, y) => {
    const key = (x + 256) * 2048 + y;
    let floor = floors.get(key);
    if (floor === undefined) floors.set(key, floor = field.open(x, y) ? field.floor(x, y) : Infinity);
    return floor;
  };
  const fits = (start, y, dir) => {
    const key = ((start + 256) * 1024 + y + 256) * dir;
    let yes = seen.get(key);
    if (yes === undefined) seen.set(key, yes = straightFits(low, start, y, dir, top, shed));
    return yes;
  };
  for (let i = 0; i < n; i++) {
    if (i % 4 === 3) yield;
    const a = ring[(i - 3 + n) % n];
    const b = ring[(i + 3) % n];
    const far = length(b[0] - a[0], b[1] - a[1]) || 1;
    const tx = (b[0] - a[0]) / far;
    if (Math.abs(tx) < 0.6) continue;
    const dir = tx > 0 ? 1 : -1;
    const [cx, cy] = ring[i];
    // the way the curve bulges here: a straight station takes some of that away
    const bulge = Math.abs((a[1] + b[1]) / 2 - cy);
    let best = null;
    for (const off of [0, 1, -1, 2, -2, 3, -3, 4, -4]) {
      const y = nearest(cy - 1) + off;
      for (const slid of [0, -3, 3]) {
        const start = nearest(cx - dir * 2) + slid;
        const x = dir > 0 ? start : start - STATION;
        const score = Math.abs(y + 1 - cy) + Math.abs(slid) * 0.5 + (1 - Math.abs(tx)) * 10 + bulge;
        if ((best && score >= best.score) || !fits(start, y + 1, dir)) continue;
        // a lot that is asked for the first time is a search through the park: a step of its own
        const free = field.site.lot(x, y) && !(shed && shedBusy({ x, y, dir }, shed, field));
        yield;
        if (!free) continue;
        const station = { i, x, y, dir, score, shed };
        const { out } = bent(ring, station, shed);
        station.score += blocked(out, field, top, shed) * 4 + tightIn(out) * 4;
        if (!best || station.score < best.score) best = station;
      }
    }
    if (best) found.push(best);
  }
  found.sort((p, q) => p.score - q.score);
  const out = [];
  for (const station of found) {
    const like = out.some((o) => Math.min(Math.abs(o.i - station.i), n - Math.abs(o.i - station.i)) < 8 && o.dir === station.dir);
    if (!like) out.push(station);
    if (out.length >= most) break;
  }
  return out;
}

/**
 * The curve with a straight station in it and bends that still fit, starting where the rail does.
 *
 * @yields {void}
 */
export function* stationed(ring, station) {
  const { out, pinned } = bent(ring, station, station.shed ?? 0);
  return yield* rounded(out, pinned);
}

/** The mean distance from each place of one line to the nearest place of another, both about their middles. */
function meanFar(from, to) {
  const [ax, ay] = middleOf(from);
  const [bx, by] = middleOf(to);
  const us = Float64Array.from(to, (p) => p[0]);
  const vs = Float64Array.from(to, (p) => p[1]);
  let sum = 0;
  for (const [x, y] of from) {
    const px = x - ax + bx;
    const py = y - ay + by;
    let least = Infinity;
    for (let k = 0; k < us.length; k++) {
      const far = (us[k] - px) * (us[k] - px) + (vs[k] - py) * (vs[k] - py);
      if (far < least) least = far;
    }
    sum += Math.sqrt(least);
  }
  return sum / from.length;
}

/** How far a curve has gone from the shape it should have, both moved together: no part of either may be missing. */
export const unlike = (curve, shape) => Math.max(meanFar(shape, curve), meanFar(curve, shape));
