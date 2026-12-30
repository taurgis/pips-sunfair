/**
 * @file From what a finger drew to a smooth closed curve with bends that a coaster can take. Only the shape is
 * looked at here: where it fits in the park comes later (fit.js).
 */
import { length, nearest } from './maths.js';
import { BEND_HIGH, SHORTEST_LINE, SHORTEST_STROKE, SIZE } from './rules.js';
import { lengthOf, resample, smooth } from './stroke.js';

const OPEN = 0.3; // ends further apart than this part of the line: it gets a way back beside itself
const BESIDE = 6; // tiles between a line and its way back
const THIN = 6; // a loop narrower than this is made wider
const GROWN = 3; // a small line is made at most this much bigger
const RADIUS = BEND_HIGH + 0.3;
const BESIDE_LEAST = 1.9; // two stretches that run along each other are kept this far apart
const ALONG = 0.7; // the cosine under which two pieces cross each other and do not run along
const SOFT = 6; // places to each side whose middle a softened line takes

/** The closed line `ring` as places `each` apart. */
export function spaced(ring, each = 1) {
  const count = Math.max(12, nearest(lengthOf(ring, true) / each));
  return resample(ring, lengthOf(ring, true) / count, true);
}

/** The middle of a ring. */
export function middleOf(ring) {
  let x = 0;
  let y = 0;
  for (const p of ring) {
    x += p[0];
    y += p[1];
  }
  return [x / ring.length, y / ring.length];
}

/** A line whose ends lie far apart goes back beside itself, on the side where it stays out of its own way. */
function closedOf(line) {
  const a = line[0];
  const b = line[line.length - 1];
  const gap = length(b[0] - a[0], b[1] - a[1]);
  if (gap <= OPEN * lengthOf(line)) return line;
  let nx = -(b[1] - a[1]) / gap;
  let ny = (b[0] - a[0]) / gap;
  let left = 0;
  let right = 0;
  for (const [x, y] of line) {
    const d = (x - a[0]) * nx + (y - a[1]) * ny;
    left = Math.max(left, d);
    right = Math.max(right, -d);
  }
  const [mx, my] = middleOf(line);
  const inward = nx * (SIZE / 2 - mx) + ny * (SIZE / 2 - my) > 0;
  const side = left < right - 1 || (left <= right + 1 && inward) ? 1 : -1;
  const off = (side > 0 ? left : right) + BESIDE;
  nx *= side;
  ny *= side;
  return resample([...line, [b[0] + nx * off, b[1] + ny * off], [a[0] + nx * off, a[1] + ny * off], a], 0.5);
}

/** Which part of the closed curve of a stroke was drawn: the rest is the way back. */
export const drawnPart = (stroke) => {
  const line = smooth(resample(stroke, 0.5));
  return lengthOf(line) / lengthOf(closedOf(line), true);
};

/** A loop that is nearly a stripe is pulled wider, across its long side. */
function widened(ring) {
  const [cx, cy] = middleOf(ring);
  let xx = 0;
  let xy = 0;
  let yy = 0;
  for (const [x, y] of ring) {
    xx += (x - cx) * (x - cx);
    xy += (x - cx) * (y - cy);
    yy += (y - cy) * (y - cy);
  }
  const most = (xx + yy) / 2 + Math.sqrt((xx - yy) * (xx - yy) / 4 + xy * xy);
  let [ux, uy] = Math.abs(xy) > 1e-9 ? [most - yy, xy] : xx >= yy ? [1, 0] : [0, 1];
  const l = length(ux, uy) || 1;
  ux /= l;
  uy /= l;
  let low = 0;
  let high = 0;
  for (const [x, y] of ring) {
    const d = (y - cy) * ux - (x - cx) * uy;
    low = Math.min(low, d);
    high = Math.max(high, d);
  }
  const wide = high - low;
  if (wide >= THIN || wide < 0.3) return ring;
  const times = THIN / wide - 1;
  return ring.map(([x, y]) => {
    const d = (y - cy) * ux - (x - cx) * uy;
    return [x - uy * d * times, y + ux * d * times];
  });
}

/** `ring`, `times` as big round its middle and moved by (dx, dy). */
export function moved(ring, times, dx = 0, dy = 0) {
  const [cx, cy] = middleOf(ring);
  return ring.map(([x, y]) => [cx + (x - cx) * times + dx, cy + (y - cy) * times + dy]);
}

/**
 * The closed curve of a stroke, a place a tile, as the finger drew it: closed, wide enough and long enough.
 * Null for a tap.
 * @param {[number, number][]} stroke
 */
export function ringOf(stroke) {
  const kept = [];
  for (const p of stroke) {
    if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue;
    const last = kept[kept.length - 1];
    if (!last || length(p[0] - last[0], p[1] - last[1]) >= 0.25) kept.push([p[0], p[1]]);
  }
  if (kept.length < 3 || lengthOf(kept) < SHORTEST_STROKE) return null;
  let ring = widened(spaced(closedOf(smooth(resample(kept, 0.5)))));
  const long = lengthOf(ring, true);
  if (long < SHORTEST_LINE) ring = moved(ring, Math.min(GROWN, SHORTEST_LINE / long));
  return spaced(ring);
}

/** Marks every place whose bend is tighter than `radius`, and its neighbours; gives how many such places. */
export function tightOf(p, radius, marks) {
  const n = p.length;
  let count = 0;
  marks.fill(0);
  for (let i = 0; i < n; i++) {
    const a = p[(i - 2 + n) % n];
    const b = p[i];
    const c = p[(i + 2) % n];
    const all = length(b[0] - a[0], b[1] - a[1]) * length(c[0] - b[0], c[1] - b[1]) * length(c[0] - a[0], c[1] - a[1]);
    const cross = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    if (all > 0 && 2 * Math.abs(cross) / all <= 1 / radius) continue;
    marks[i] = 1;
    marks[(i + 1) % n] = 1;
    marks[(i - 1 + n) % n] = 1;
    count++;
  }
  return count;
}

/** Moves a place where it is: rounding does so many thousands of times for a line. */
function move(place, x, y) {
  place[0] += x;
  place[1] += y;
}

const ACROSS = 128; // places of two tiles that `parted` looks in
const firstIn = new Int32Array(ACROSS * ACROSS); // the first place in a square, plus 1; 0 for none
const squareOf = (v) => Math.min(ACROSS - 2, Math.max(1, Math.floor(v / 2) + 32));

/** Stretches that run along each other make way; those that cross each other stay. Returns how many moved. */
function parted(p, pinned) {
  const n = p.length;
  const squares = new Int32Array(n);
  const next = new Int32Array(n);
  const last = new Int32Array(n);
  const way = (i) => {
    const a = p[(i - 1 + n) % n];
    const b = p[(i + 1) % n];
    const l = length(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  };
  let count = 0;
  for (let i = 0; i < n; i++) {
    const square = squareOf(p[i][1]) * ACROSS + squareOf(p[i][0]);
    for (let row = square - ACROSS; row <= square + ACROSS; row += ACROSS) {
      for (let c = row - 1; c <= row + 1; c++) {
        for (let j = firstIn[c] - 1; j >= 0; j = next[j] - 1) {
          if (Math.min(i - j, n - i + j) < 7) continue;
          let dx = p[i][0] - p[j][0];
          let dy = p[i][1] - p[j][1];
          const d = length(dx, dy);
          if (d >= BESIDE_LEAST) continue;
          const [ax, ay] = way(i);
          const [bx, by] = way(j);
          if (Math.abs(ax * bx + ay * by) < ALONG) continue;
          if (d < 0.05) [dx, dy] = [-ay, ax];
          const push = (BESIDE_LEAST - d) * 0.25 / (length(dx, dy) || 1);
          if (!pinned?.[i]) move(p[i], dx * push, dy * push);
          if (!pinned?.[j]) move(p[j], -dx * push, -dy * push);
          count++;
        }
      }
    }
    // in the order of the curve, so that the same places make way first
    const head = firstIn[square] - 1;
    if (head < 0) firstIn[square] = i + 1;
    else next[last[head]] = i + 1;
    last[head < 0 ? i : head] = i;
    squares[i] = square;
  }
  for (let i = 0; i < n; i++) firstIn[squares[i]] = 0;
  return count;
}

/** Moves the places marked towards the middle of their neighbours, and evens out the steps along the line. */
function eased(p, marks, pinned) {
  const n = p.length;
  for (let i = 0; i < n; i++) {
    if (pinned?.[i]) continue;
    const a = p[(i - 1 + n) % n];
    const b = p[(i + 1) % n];
    const mx = (a[0] + b[0]) / 2 - p[i][0];
    const my = (a[1] + b[1]) / 2 - p[i][1];
    if (marks[i]) move(p[i], mx / 2, my / 2);
    else {
      // only along the line, so that a bend that fits stays as it is
      const l = length(b[0] - a[0], b[1] - a[1]) || 1;
      const t = (mx * (b[0] - a[0]) + my * (b[1] - a[1])) / (l * l) * 0.5;
      move(p[i], (b[0] - a[0]) * t, (b[1] - a[1]) * t);
    }
  }
}

/**
 * `ring` with every bend at least as wide as a coaster needs, changed only where it has to be. Places marked in
 * `pinned` stay where they are.
 * @param {number[][]} ring
 * @param {Uint8Array|null} [pinned]
 * @yields {void}
 */
export function* rounded(ring, pinned = null, radius = RADIUS) {
  const p = ring.map((q) => [q[0], q[1]]);
  const marks = new Uint8Array(p.length);
  const long = lengthOf(p, true);
  let apart = 0;
  for (let pass = 0; pass < 320; pass++) {
    if (pass % 4 === 0 && pass < 200) apart = parted(p, pinned);
    if (!tightOf(p, radius, marks) && !apart) break;
    eased(p, marks, pinned);
    // rounding pulls a curve together: without this, small loops would shrink to a dot
    if (!pinned && pass % 4 === 3) swell(p, long);
    if (pass % 12 === 11) yield;
  }
  return p;
}

/** Makes a curve that has lost length as long as it was again, round its middle. */
function swell(p, long) {
  const now = lengthOf(p, true);
  if (now >= long * 0.99) return;
  const times = Math.min(1.05, long / now);
  const [cx, cy] = middleOf(p);
  for (let i = 0; i < p.length; i++) {
    p[i] = [cx + (p[i][0] - cx) * times, cy + (p[i][1] - cy) * times];
  }
}

/** Every place in the middle of its neighbours, `SOFT` to each side, at about the size that the curve had. */
export function softened(ring) {
  const n = ring.length;
  const out = ring.map((_, i) => {
    let x = 0;
    let y = 0;
    for (let j = -SOFT; j <= SOFT; j++) {
      const p = ring[((i + j) % n + n) % n];
      x += p[0];
      y += p[1];
    }
    return [x / (2 * SOFT + 1), y / (2 * SOFT + 1)];
  });
  const grow = Math.min(1.5, lengthOf(ring, true) / lengthOf(out, true));
  const [mx, my] = middleOf(out);
  return out.map(([x, y]) => [mx + (x - mx) * grow, my + (y - my) * grow]);
}
