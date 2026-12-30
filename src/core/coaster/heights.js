/**
 * @file The hills. After the lift the train only rolls, so every next hill is lower: few of them, long and high,
 * so that each reads as a hill after a real drop. The wanted shape is laid first; then it is bent until it clears
 * paths and things, no slope is too steep, and track over track has room.
 */
import { clamp } from './maths.js';
import { liftAt, liftLength, ramp } from './profile.js';
import { APART, CEILING, DROP, LEVEL_IN, LOWEST, NEAR, RAIL, STATION, STEP, WALK } from './rules.js';

const FAR = 3.5; // closer along the track than this is the same piece of track
const HILL_LONG = 11; // tiles of track for one hill after the first drop
const HILL_HIGH = 0.82; // of the way from a valley to the top, for the first of those hills

const ACROSS = 128; // places of the grid that crossings are looked for on: the island and room round it
const firstIn = new Int32Array(ACROSS * ACROSS); // the first sample in a tile, plus 1; 0 for none
const placeOf = (v) => clamp(Math.floor(v) + 32, 1, ACROSS - 2);

/** The pairs of places, on different pieces of the track, that lie on top of each other. */
export function crossings(xs, ys) {
  const n = xs.length;
  const cells = new Int32Array(n);
  const next = new Int32Array(n);
  const last = new Int32Array(n);
  const near = (NEAR + 0.05) * (NEAR + 0.05);
  const pairs = [];
  for (let i = 0; i < n; i++) {
    const cell = placeOf(ys[i]) * ACROSS + placeOf(xs[i]);
    for (let row = cell - ACROSS; row <= cell + ACROSS; row += ACROSS) {
      for (let c = row - 1; c <= row + 1; c++) {
        for (let j = firstIn[c] - 1; j >= 0; j = next[j] - 1) {
          const dx = xs[i] - xs[j];
          const dy = ys[i] - ys[j];
          if (dx * dx + dy * dy < near && Math.min(i - j, n - i + j) * STEP > FAR) pairs.push([j, i]);
        }
      }
    }
    // in the order of the track, as the pairs have to be
    const head = firstIn[cell] - 1;
    if (head < 0) firstIn[cell] = i + 1;
    else next[last[head]] = i + 1;
    last[head < 0 ? i : head] = i;
    cells[i] = cell;
  }
  for (let i = 0; i < n; i++) firstIn[cells[i]] = 0;
  return pairs;
}

/** The same for a way with pieces on it: a hill wherever there is room for one between two level stretches. */
function between(from, to, top, pulls, valley, levels) {
  const out = [[from, top], [from + (top - valley) / DROP * 1.45 + 0.5, valley]];
  let hill = 1;
  for (const next of [...levels, { from: to - 2.5, to }]) {
    const begin = Math.max(out[out.length - 1][0], out[1][0]);
    const long = next.from - begin;
    if (long > 6) {
      const wanted = valley + (top - valley) * 0.6 + (pulls[hill++] ?? 0);
      out.push([begin + long / 2, clamp(wanted, valley + 0.4, Math.min(top - 0.5, valley + long * 0.5 * DROP / 1.45))]);
    }
    if (next.from > begin) out.push([next.from, next.low ?? valley]);
    if (next.to < to && next.to > out[out.length - 1][0]) out.push([next.to, next.low ?? valley]);
  }
  out.push([to, RAIL]);
  return out;
}

/** The wanted heights between the top of the lift and the brakes, as knots [s, height]. */
function knots(from, to, top, pulls, valley) {
  const first = (top - valley) / DROP * 1.45 + 0.5;
  const low = from + first;
  const rest = to - low;
  if (rest < 0.5) return null;
  const out = [[from, top], [low, valley]];
  const hills = clamp(Math.floor(rest / HILL_LONG), rest > 7 ? 1 : 0, 3);
  let last = top;
  for (let k = 1; k <= hills; k++) {
    const long = rest / (hills + 0.15);
    const wanted = valley + (top - valley) * (HILL_HIGH - 0.17 * (k - 1)) + (pulls[k] ?? 0);
    const peak = clamp(wanted, valley + 0.4, Math.min(last - 0.25, valley + long * 0.5 * DROP / 1.45));
    out.push([low + (k - 0.5) * long, peak], [low + k * long, valley]);
    last = peak;
  }
  if (to - out[out.length - 1][0] > 3) out.push([to - 2.5, valley]);
  out.push([to, RAIL]);
  return out;
}

function shape(points, s) {
  let i = 1;
  while (i < points.length - 1 && points[i][0] < s) i++;
  const [a, ha] = points[i - 1];
  const [b, hb] = points[i];
  return ha + (hb - ha) * ramp((s - a) / (b - a || 1));
}

/** Raises (or lowers, with `sign` -1) a row so that it nowhere climbs more steeply than a drop. */
function cone(row, sign) {
  const rise = DROP * STEP;
  const step = sign * rise;
  const lower = (a, b) => (sign > 0 ? a < b : a > b);
  for (let i = 1; i < row.length; i++) if (lower(row[i], row[i - 1] - step)) row[i] = row[i - 1] - step;
  for (let i = row.length - 2; i >= 0; i--) if (lower(row[i], row[i + 1] - step)) row[i] = row[i + 1] - step;
}

/** The saved points round off a sudden step, so what has to be cleared is cleared a tile early and held a tile long. */
function widen(lo, free) {
  const own = lo.slice();
  for (let i = free.from; i < free.to; i++) {
    let most = own[i];
    for (let d = -4; d <= 4; d++) most = Math.max(most, own[i + d] ?? 0);
    // never so high that the way down to the brakes would be too steep
    lo[i] = Math.max(own[i], Math.min(most, RAIL + DROP * STEP * (free.to - i)));
  }
}

/** The pairs of one meeting of two pieces of track, which have to be decided the same way. */
function meetings(pairs) {
  const out = [];
  for (const [i, j] of pairs.slice().sort((p, q) => p[0] - q[0] || p[1] - q[1])) {
    const at = out.find((m) => m.some(([a, b]) => Math.abs(a - i) <= 3 && Math.abs(b - j) <= 6));
    if (at) at.push([i, j]);
    else out.push([[i, j]]);
  }
  return out;
}

/** True when `over` can pass above `under`: a fixed piece stays where it is, the other can move between lo and hi. */
const fits = (over, under, fixed, lo, hi) => (fixed[over] ?? hi[over]) - (fixed[under] ?? lo[under]) >= APART;

/**
 * Which side of each meeting goes over, as [over, under] pairs: the one that is ridden first, unless a fixed piece
 * (station, lift or brakes) leaves only the other way.
 */
function sides(pairs, fixed, lo, hi) {
  return meetings(pairs).flatMap((meeting) => {
    const firstOver = meeting.every(([i, j]) => fits(i, j, fixed, lo, hi)) || !meeting.every(([i, j]) => fits(j, i, fixed, lo, hi));
    return meeting.map(([i, j]) => (firstOver ? [i, j] : [j, i]));
  });
}

/**
 * One pass of bending: the bounds from paths, things and crossings, then the slopes, then smoothing. `fixed` has
 * no number (NaN) where the height is free: this runs dozens of times a try, and a row of only numbers is fast.
 */
function bend(h, lo, hi, fixed, over, free) {
  const need = lo.slice();
  const roof = hi.slice();
  for (const [u, l] of over) {
    const room = APART + 0.2;
    if (h[u] - h[l] >= room - 0.02) continue;
    let mid = (h[u] + h[l]) / 2;
    if (!Number.isNaN(fixed[u])) mid = h[u] - room / 2;
    else if (!Number.isNaN(fixed[l])) mid = h[l] + room / 2;
    else mid = Math.max(mid, lo[l] + room / 2);
    const least = mid + room / 2;
    const most = Math.max(lo[l], mid - room / 2);
    // a meeting is held a little before and after, or the saved points round it off
    for (let d = -3; d <= 3; d++) {
      if (Number.isNaN(fixed[u + d]) && need[u + d] < least) need[u + d] = least;
      if (Number.isNaN(fixed[l + d]) && roof[l + d] > most) roof[l + d] = most;
    }
  }
  for (let i = 0; i < h.length; i++) {
    if (!Number.isNaN(fixed[i])) need[i] = roof[i] = fixed[i];
    else if (roof[i] < need[i]) roof[i] = need[i];
  }
  cone(need, 1);
  cone(roof, -1);
  const bound = (i) => {
    h[i] = Number.isNaN(fixed[i]) ? Math.max(need[i], Math.min(roof[i], h[i])) : fixed[i];
  };
  for (let i = 0; i < h.length; i++) bound(i);
  const rise = DROP * STEP;
  for (let i = free.from; i < free.to; i++) h[i] = clamp(h[i], h[i - 1] - rise, h[i - 1] + rise);
  for (let i = free.to - 1; i >= free.from; i--) h[i] = clamp(h[i], h[i + 1] - rise, h[i + 1] + rise);
  // once only: more of it wears the drops and the hills flat over the many passes
  let before = h[free.from - 1];
  for (let i = free.from; i < free.to; i++) {
    const here = h[i];
    h[i] = (before + 2 * here + h[i + 1]) / 4;
    before = here;
  }
  for (let i = 0; i < h.length; i++) bound(i);
}

/** The tops of the hills after the lift, as sample numbers. A bump of less than a fifth of a tile is none. */
export function peaks(h, from, to) {
  const out = [];
  let low = h[from];
  let high = h[from];
  let at = from;
  let climbing = false;
  for (let i = from + 1; i <= to; i++) {
    if (climbing) {
      if (h[i] > high) {
        high = h[i];
        at = i;
      } else if (h[i] < high - 0.2) {
        out.push(at);
        climbing = false;
        low = h[i];
      }
    } else if (h[i] < low) low = h[i];
    else if (h[i] > low + 0.2) {
      climbing = true;
      high = h[i];
      at = i;
    }
  }
  return out;
}

/**
 * The height of every sample, or the name of what stands in the way of hills that hold.
 * `xs`, `ys`: the line in the flat, `STEP` apart. `top`: of the lift. `pulls`: how much each later hill is pulled.
 * `levels`: the stretches { from, to } under the pieces, which are level.
 * @yields {void}
 */
export function* heightsFor(xs, ys, top, field, pulls = [], levels = []) {
  const n = xs.length;
  const long = n * STEP;
  const shed = field.shed ?? 0;
  const from = STATION + shed + liftLength(top);
  const to = long - LEVEL_IN;
  if (from + 4 > to || top > CEILING) return 'short';
  const h = new Float64Array(n);
  const lo = new Float64Array(n);
  const hi = new Float64Array(n);
  const fixed = new Array(n).fill(null);
  const first = Math.ceil(from / STEP);
  const free = { from: first, to: Math.floor(to / STEP) };
  // where the line goes over paths or things, the valleys all lie above them, or each would be a little hill
  let crosses = false;
  for (let i = free.from; i < free.to - 12; i++) crosses ||= field.floor(xs[i], ys[i]) > LOWEST;
  const valley = crosses || levels.length ? Math.min(WALK + 0.15, top - 0.9) : LOWEST;
  const wanted = levels.length ? between(from, to, top, pulls, valley, levels) : knots(from, to, top, pulls, valley);
  if (!wanted) return 'short';
  for (let i = 0; i < n; i++) {
    const s = i * STEP;
    const x = xs[i];
    const y = ys[i];
    const under = field.floor(x, y);
    // a little over what has to be, because the saved points round the shape off
    lo[i] = under > 0 ? under + 0.1 : RAIL;
    // the hills stay below the lift, and lower the further the train has rolled
    hi[i] = Math.max(lo[i], top - (s < from + 3 ? 0 : 0.25 + top * 0.3 * (s - from) / (long - from)));
    if (s <= from) fixed[i] = liftAt(s - shed, top);
    else if (s >= to) fixed[i] = RAIL;
    if (fixed[i] !== null && under > fixed[i] + 0.001) return s <= from ? 'lift-blocked' : 'brakes-blocked';
    h[i] = fixed[i] ?? clamp(shape(wanted, s), lo[i], hi[i]);
  }
  widen(lo, free);
  for (const level of levels) {
    const [a, b] = [Math.max(free.from + 1, Math.floor(level.from / STEP)), Math.min(free.to - 1, Math.ceil(level.to / STEP))];
    let high = level.low ?? valley;
    for (let i = a; i <= b; i++) high = Math.max(high, lo[i]);
    for (let i = a; i <= b; i++) h[i] = lo[i] = hi[i] = fixed[i] = high;
  }
  for (let i = free.from; i < free.to; i++) {
    hi[i] = Math.max(hi[i], lo[i]);
    h[i] = Math.max(h[i], lo[i]);
  }
  const over = sides(crossings(xs, ys), fixed, lo, hi);
  if (over.some(([u, l]) => fixed[u] !== null && fixed[l] !== null && fixed[u] - fixed[l] < APART)) return 'crossing';
  const held = Float64Array.from(fixed, (v) => v ?? NaN);
  for (let pass = 0; pass < 24; pass++) {
    bend(h, lo, hi, held, over, free);
    yield;
  }
  // a later hill that came out higher than an earlier one: lift the earlier one over it, if the ceiling allows
  for (let round = 0; round < 3; round++) {
    const tops = peaks(h, first, free.to);
    let wrong = false;
    for (let k = tops.length - 2; k >= 0; k--) {
      const need = h[tops[k + 1]] + 0.15;
      if (h[tops[k]] >= need) continue;
      if (need > top - 0.15) return 'hills';
      lo[tops[k]] = need;
      hi[tops[k]] = Math.max(hi[tops[k]], need);
      h[tops[k]] = need;
      wrong = true;
    }
    if (!wrong) break;
    for (let pass = 0; pass < 8; pass++) {
      bend(h, lo, hi, held, over, free);
      yield;
    }
  }
  return h;
}
