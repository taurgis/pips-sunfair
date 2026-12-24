/**
 * @file Keeps the drawn shape and changes as little of it as a track asks. The line is a chain of places one
 * tile apart, as the saved points are. Each link keeps its length, so the chain cannot draw together; where it
 * bends too tight it is opened, where no rail can be it is pushed away, and two pieces that would run side by
 * side are held apart. The station's straight stays where it is put.
 */
import { length, nearest } from './maths.js';
import { liftAt, liftLength } from './profile.js';
import { DROP, LEVEL_IN, RAIL, SIZE, STATION } from './rules.js';

export const GAP = 1; // between two places of the chain
export const BEFORE = 4; // the straight begins this far before the station ...
export const AFTER = 6; // ... and ends this far after its start
const HIGH_UP = 3; // a rail this high flies over what a track may fly over
const BEND = 2.3; // design radius of the bends
const BEND_END = 2.1; // and on the way down to the brakes, where the train is low
const BEND_LIFT = 2.5; // the lift turns only as wide as this, so that it still reads as one climb
const APART = 1.4; // two pieces side by side keep this far from each other
const POLISH = 60;
const PASSES = 240; // how long the chain is given to settle
const EVEN = 20; // passes after which the places are spread evenly along the chain again
const MARGIN = 0.4;
const SHORTEST = 0.8; // of a link: less than this and it would not be the drawn shape

/** How high the rail can be `s` tiles after the start of the station, on a round `total` long. */
function capAt(s, total, top) {
  if (s <= STATION || s >= total - LEVEL_IN) return RAIL;
  const down = RAIL + DROP * 0.8 * (total - LEVEL_IN - s);
  const up = s < STATION + liftLength(top) ? liftAt(s, top) - 0.1 : HIGH_UP;
  return Math.max(RAIL, Math.min(HIGH_UP, up, down));
}

/** The radius that the chain keeps at `s`. */
function radiusAt(s, total, top) {
  if (s > STATION && s < STATION + liftLength(top)) return BEND_LIFT;
  return s > total - 12 ? BEND_END : BEND;
}

/**
 * For each tile, the nearest tile where the rail can be at `height`: a flood from all of them at once.
 * Kept for each height that is asked, so a field is looked at only once.
 */
export function makeShores(field) {
  const known = new Map();
  return (height) => {
    const level = height <= RAIL + 0.05 ? RAIL : height < 1.6 ? 1.5 : HIGH_UP;
    let near = known.get(level);
    if (near) return near;
    near = new Int16Array(SIZE * SIZE).fill(-1);
    const queue = [];
    for (let t = 0; t < SIZE * SIZE; t++) {
      if (roomy(field, t % SIZE + 0.5, Math.floor(t / SIZE) + 0.5, level)) {
        near[t] = t;
        queue.push(t);
      }
    }
    for (let at = 0; at < queue.length; at++) {
      const t = queue[at];
      const x = t % SIZE;
      const y = Math.floor(t / SIZE);
      for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const next = (y + v) * SIZE + x + u;
        if (x + u < 0 || x + u >= SIZE || y + v < 0 || y + v >= SIZE || near[next] >= 0) continue;
        near[next] = near[t];
        queue.push(next);
      }
    }
    known.set(level, near);
    return near;
  };
}

/** The open polyline through `points` as places about `GAP` apart, without its two ends. */
function spread(points, least = 2) {
  const sums = [0];
  for (let i = 1; i < points.length; i++) sums.push(sums[i - 1] + length(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  const total = sums[sums.length - 1];
  const count = Math.max(least, nearest(total / GAP));
  const out = [];
  let i = 1;
  for (let k = 1; k < count; k++) {
    const s = total * k / count;
    while (i < points.length - 1 && sums[i] < s) i++;
    const f = (s - sums[i - 1]) / (sums[i] - sums[i - 1] || 1);
    out.push([points[i - 1][0] + (points[i][0] - points[i - 1][0]) * f, points[i - 1][1] + (points[i][1] - points[i - 1][1]) * f]);
  }
  return out;
}

/** Brings two neighbours back to one link apart; a place of the straight does not move. */
function link(c, i, j) {
  const dx = c.x[j] - c.x[i];
  const dy = c.y[j] - c.y[i];
  const d = length(dx, dy) || 1;
  const wi = i < c.head ? 0 : 1;
  const wj = j < c.head ? 0 : 1;
  if (!(wi + wj)) return;
  // a link may give way a little, so that a chain can draw in where the ground is short
  const want = Math.max(GAP * SHORTEST, Math.min(GAP * 1.3, d));
  if (want === d) return;
  const f = (d - want) / d / (wi + wj);
  c.x[i] += dx * f * wi;
  c.y[i] += dy * f * wi;
  c.x[j] -= dx * f * wj;
  c.y[j] -= dy * f * wj;
}

/**
 * Opens the bend at `i`, seen over `span` links to each side: the middle place and, the other way, its two
 * neighbours move until it stands no further off their chord than an arc of the radius does. Gives the excess.
 */
function unbend(c, i, span) {
  const { x, y, n, head } = c;
  const a = (i + n - span) % n;
  const b = (i + span) % n;
  const ex = (x[a] + x[b]) / 2 - x[i];
  const ey = (y[a] + y[b]) / 2 - y[i];
  const off = length(ex, ey);
  // over short links the same offset is a tighter bend
  const reach = span === 1 ? Math.min(GAP, (length(x[i] - x[a], y[i] - y[a]) + length(x[b] - x[i], y[b] - y[i])) / 2) : span * GAP * SHORTEST;
  const most = reach * reach / c.radius[i] / 2;
  if (off <= most) return 0;
  const wa = a < head ? 0 : 1;
  const wi = i < head ? 0 : 1;
  const wb = b < head ? 0 : 1;
  // how far the middle's distance from the chord changes when each of the three moves
  const sum = wi + (wa + wb) / 4;
  if (!sum) return 0;
  const f = (off - most) / off / sum;
  x[i] += ex * f * wi;
  y[i] += ey * f * wi;
  x[a] -= ex * f * wa / 2;
  y[a] -= ey * f * wa / 2;
  x[b] -= ex * f * wb / 2;
  y[b] -= ey * f * wb / 2;
  // a chain folded flat has no side to open to: it is given one
  if (span === 1 && wi && (x[i] - x[a]) * (x[b] - x[i]) + (y[i] - y[a]) * (y[b] - y[i]) < 0) {
    const l = length(x[i] - x[a], y[i] - y[a]) || 1;
    x[i] -= (y[i] - y[a]) / l * 0.2;
    y[i] += (x[i] - x[a]) / l * 0.2;
  }
  return off - most;
}

/** True when the rail can be here and a little to every side: the smooth track cuts its corners. */
function roomy(field, x, y, height) {
  return field.steer(x, y, height) && field.steer(x + MARGIN, y, height) && field.steer(x - MARGIN, y, height)
    && field.steer(x, y + MARGIN, height) && field.steer(x, y - MARGIN, height);
}

/** Pushes what lies where no rail can be towards the nearest place where it can. Gives how many places did. */
function ashore(c, field, shores) {
  let wrong = 0;
  for (let i = c.head; i < c.n; i++) {
    const x = c.x[i];
    const y = c.y[i];
    if (roomy(field, x, y, c.cap[i])) continue;
    wrong++;
    const near = shores(c.cap[i])[Math.min(SIZE - 1, Math.max(0, Math.floor(y))) * SIZE + Math.min(SIZE - 1, Math.max(0, Math.floor(x)))];
    if (near < 0) continue;
    const dx = near % SIZE + 0.5 - x;
    const dy = Math.floor(near / SIZE) + 0.5 - y;
    const far = length(dx, dy) || 1;
    const step = Math.min(0.25, far) / far;
    // the neighbours come along a little, so that no kink comes of the push
    for (let d = -3; d <= 3; d++) {
      const j = (i + d + c.n) % c.n;
      if (j < c.head) continue;
      c.x[j] += dx * step * (1 - Math.abs(d) / 4);
      c.y[j] += dy * step * (1 - Math.abs(d) / 4);
    }
  }
  return wrong;
}

/** Holds apart the pieces that run side by side; where they cross, the heights will take care of it. */
function part(c) {
  const { x, y, n, head } = c;
  const cells = new Map();
  for (let i = 0; i < n; i++) {
    const key = Math.floor(y[i] / 2) * 64 + Math.floor(x[i] / 2);
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(i);
  }
  const along = (i) => {
    const a = (i + n - 1) % n;
    const b = (i + 1) % n;
    const l = length(x[b] - x[a], y[b] - y[a]) || 1;
    return [(x[b] - x[a]) / l, (y[b] - y[a]) / l];
  };
  for (let i = head; i < n; i++) {
    for (let v = -1; v <= 1; v++) {
      for (let u = -1; u <= 1; u++) {
        for (const j of cells.get((Math.floor(y[i] / 2) + v) * 64 + Math.floor(x[i] / 2) + u) ?? []) {
          const arc = Math.min(Math.abs(i - j), n - Math.abs(i - j)) * GAP;
          if (arc <= 5 || length(x[i] - x[j], y[i] - y[j]) >= APART) continue;
          const [tx, ty] = along(i);
          const [ux, uy] = along(j);
          if (Math.abs(tx * ux + ty * uy) < 0.8) continue;
          // across the way it runs, to the side it is on already
          const side = (x[i] - x[j]) * -ty + (y[i] - y[j]) * tx >= 0 ? 1 : -1;
          x[i] -= ty * side * 0.12;
          y[i] += tx * side * 0.12;
        }
      }
    }
  }
}

/** A chain of the fixed places of the straight and the free ones after them. */
function chain(head, free, top) {
  const ring = [...head, ...free];
  const n = ring.length;
  const total = n * GAP;
  return {
    n, head: head.length,
    x: Float64Array.from(ring, (p) => p[0]), y: Float64Array.from(ring, (p) => p[1]),
    radius: ring.map((_, i) => radiusAt(i * GAP - BEFORE, total, top)),
    cap: ring.map((_, i) => capAt(i * GAP - BEFORE, total, top)),
  };
}

const places = (c, from = 0) => Array.from({ length: c.n - from }, (_, i) => [c.x[from + i], c.y[from + i]]);

/**
 * The round that the chain settles into. `head`: the fixed places of the straight, `GAP` apart from `BEFORE`
 * the start of the station on; `way`: the rest of the drawn line, in the order it is driven.
 * The places come back from the start of the station on.
 */
export function settle(head, way, top, field, shores) {
  let c = chain(head, spread([head[head.length - 1], ...way, head[0]]), top);
  // it may grow, but never draw together to less than it was drawn
  const least = c.n - c.head + 1;
  for (let pass = 0; pass < PASSES; pass++) {
    // the chain takes as many places as it has become long, or short
    if (pass % EVEN === EVEN - 1 && pass < PASSES - EVEN) c = chain(head, spread([head[head.length - 1], ...places(c, c.head), head[0]], least), top);
    // there and back again, so that neither end of the chain has the last word
    const back = pass % 2 === 1;
    // the ground first and the bends after it, so that no push leaves a kink behind
    const wrong = ashore(c, field, shores);
    let excess = 0;
    for (let k = 0; k < c.n; k++) {
      const i = back ? c.n - 1 - k : k;
      excess = Math.max(excess, unbend(c, i, 1));
      if (pass < PASSES / 2) unbend(c, i, 3);
    }
    if (pass % 4 === 0) part(c);
    for (let r = 0; r < 3; r++) {
      for (let k = 0; k < c.n; k++) {
        const i = back !== (r === 1) ? c.n - 1 - k : k;
        link(c, i, (i + 1) % c.n);
      }
    }
    if (!wrong && excess < 0.02 && pass > 8) break;
  }
  // last, what is still too tight is opened without minding the links, and the places are spread once more
  for (let pass = 0; pass < POLISH; pass++) {
    ashore(c, field, shores);
    let excess = 0;
    for (let k = 0; k < c.n; k++) excess = Math.max(excess, unbend(c, pass % 2 ? c.n - 1 - k : k, 1));
    if (excess < 0.02) break;
  }
  const out = places(c);
  const start = nearest(BEFORE / GAP);
  return [...out.slice(start), ...out.slice(0, start)];
}
