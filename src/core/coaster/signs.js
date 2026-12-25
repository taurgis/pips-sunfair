/**
 * @file What a child means with a line: small signs in it that stand for a piece of a real coaster (docs/loops.md). The large
 * line is the way over the ground, seen from above; the signs are drawn as one draws a coaster from the side. Each sign is
 * taken out of the line, so that the rest is a plain way, and told with its place on that way.
 *
 * - a small curl: a looping. Curls that touch, as a row of e's: a corkscrew, which a tap turns into loopings in a row.
 *   Curls round one middle, a snail: a helix.
 * - a sharp point, out and back: a steep drop. A row of points or waves: hills.
 *
 * Only crossings, lengths, areas and turns to left and right are looked at. None of them changes with the side that the
 * park is seen from, and all of them hold for a shaky line.
 */
import { atan2, clamp, length, PI, TAU } from './maths.js';
import { lengthOf, resample } from './stroke.js';

const FINE = 0.25; // tiles between two places of the line that is read
export const CURL_MOST = 8; // tiles across: a larger curl is a bend that crosses itself, and stays as it was drawn
const CURL_LEAST = 0.55; // a smaller one is a shaky finger
const CURL_PART = 0.4; // and never more than this part of the whole line
const ROUND = 0.16; // area against length, 1 for a circle: a curl seen slanted is flat, a crossing that is a sliver is none
const NEARLY = 0.3; // a curl that does not quite close: its ends this near, as a part of how far it is across
const TOUCH = 1.35; // curls whose places on the way are nearer than this many times their size belong together
const SAME = 0.45; // curls whose middles are nearer than this many times their size go round the same middle

const LEG = 5; // tiles from one turn of a zigzag to the next, at most
const SWING = 1.25; // radians that the way turns there, at least
const POINT_LONG = 12; // tiles out and back along a point, at most
const POINT_LEAST = 2; // and how far it sticks out, from
const POINT_MOST = 4.7; // to
const FOOT_FROM = 2; // tiles before and after it that tell which way the line goes there

/** @typedef {'loop'|'corkscrew'|'helix'|'hops'|'drop'} SignKind */
/**
 * `at`: tiles along the plain way. `size`: how large it was drawn, in tiles across (or high). `count`: curls, rounds or hills.
 * `side`: 1 when it turns towards (-y, x), else -1. `x`, `y`: its middle, to light it up.
 * @typedef {{ kind: SignKind, at: number, size: number, count: number, side: 1|-1, x: number, y: number }} Sign
 */

const areaOf = (points) => {
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const [ax, ay] = points[i];
    const [bx, by] = points[(i + 1) % points.length];
    sum += ax * by - bx * ay;
  }
  return sum / 2;
};

const middleOf = (points) => {
  let x = 0;
  let y = 0;
  for (const p of points) {
    x += p[0];
    y += p[1];
  }
  return [x / points.length, y / points.length];
};

const between = (a) => a - TAU * Math.floor(a / TAU + 0.5);

/** How far a row of places turns from its first step to its last, with its sign. */
function turning(points) {
  let sum = 0;
  let last = null;
  for (let i = 1; i < points.length; i++) {
    const dx = points[i][0] - points[i - 1][0];
    const dy = points[i][1] - points[i - 1][1];
    if (dx === 0 && dy === 0) continue;
    const now = atan2(dy, dx);
    if (last !== null) sum += between(now - last);
    last = now;
  }
  return sum;
}

/** Where step a→b crosses step c→d, or null. */
function crossing(a, b, c, d) {
  const rx = b[0] - a[0];
  const ry = b[1] - a[1];
  const sx = d[0] - c[0];
  const sy = d[1] - c[1];
  const den = rx * sy - ry * sx;
  if (den === 0) return null;
  const t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / den;
  const u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / den;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + rx * t, a[1] + ry * t] : null;
}

/** What a piece of line that comes back to where it began is: a curl, a wobble, or neither. */
function curlOf(piece, most) {
  const long = lengthOf(piece, true);
  const area = areaOf(piece);
  const across = 2 * Math.sqrt(Math.abs(area) / PI);
  if (long < 1.5 || across < CURL_LEAST) return { wobble: true };
  const turned = Math.abs(turning(piece)) / TAU;
  // a snail goes round several times before it crosses itself: its area is counted once for every round
  const rounds = Math.max(1, Math.floor(turned + 0.35));
  const wide = 2 * Math.sqrt(Math.abs(area) / rounds / PI);
  if (wide > most || long > most * PI * rounds * 1.7 || Math.abs(area) * 4 * PI / (long * long) * rounds < ROUND) return null;
  const [x, y] = middleOf(piece);
  return { size: wide, count: rounds, side: area > 0 ? 1 : -1, x, y };
}

/** The line without its curls, and the curls. `at`: the place in the line that is left. */
function curls(line, most) {
  const out = [line[0]];
  const found = [];
  for (let i = 1; i < line.length; i++) {
    const next = line[i];
    const last = out[out.length - 1];
    // the nearest crossing back along the line is the smallest curl
    for (let k = out.length - 3; k >= 0 && (out.length - k) * FINE < most * 14; k--) {
      const hit = crossing(last, next, out[k], out[k + 1]);
      if (!hit) continue;
      const curl = curlOf([hit, ...out.slice(k + 1)], most);
      if (!curl) break;
      out.length = k + 1;
      while (found.length && found[found.length - 1].at > k + 1) {
        // a curl within this one: together they are a snail
        const inner = found.pop();
        if (!curl.wobble) curl.count += inner.count;
      }
      out.push(hit);
      if (!curl.wobble) found.push({ ...curl, at: out.length - 1 });
      break;
    }
    if (length(next[0] - out[out.length - 1][0], next[1] - out[out.length - 1][1]) > 0.02) out.push(next);
  }
  return { out, found };
}

/** Curls that a quick finger left a little open: the way comes back close to itself after nearly a whole round. */
function openCurls(line, most) {
  const out = [];
  const found = [];
  for (let i = 0; i < line.length; i++) {
    out.push(line[i]);
    const here = line[i];
    let best = null;
    for (let k = out.length - 6; k >= 0 && (out.length - k) * FINE < most * 4; k--) {
      const gap = length(out[k][0] - here[0], out[k][1] - here[1]);
      if (gap > NEARLY * most) continue;
      const piece = out.slice(k);
      const curl = curlOf(piece, most);
      if (!curl || curl.wobble || gap > NEARLY * curl.size || Math.abs(turning(piece)) < TAU * 0.7) continue;
      best = { curl, k, gap };
      break;
    }
    if (!best) continue;
    out.length = best.k + 1;
    found.push({ ...best.curl, at: best.k });
  }
  return { out, found };
}

/** A snail that is not walked out of again: the line ends (or begins) in its middle. */
function snail(line, most) {
  // from the end back, as long as the way keeps turning to one side
  let sum = 0;
  let last = null;
  let best = 0;
  let from = line.length - 1;
  for (let i = line.length - 1; i > 0; i--) {
    const now = atan2(line[i][1] - line[i - 1][1], line[i][0] - line[i - 1][0]);
    if (last !== null) sum += between(now - last);
    last = now;
    if (Math.abs(sum) > Math.abs(best)) {
      best = sum;
      from = i - 1;
    } else if (Math.abs(best) - Math.abs(sum) > 0.9) break;
  }
  if (Math.abs(best) < TAU * 1.6) return null;
  // the last round and a half is the snail; what comes before it is a bend of the way
  const piece = line.slice(from);
  const [x, y] = middleOf(piece);
  const far = piece.reduce((most2, p) => Math.max(most2, length(p[0] - x, p[1] - y)), 0);
  if (far * 2 > most * 1.6) return null;
  return { from, sign: { size: far * 1.6, count: Math.floor(Math.abs(best) / TAU + 0.3), side: best > 0 ? -1 : 1, x, y } };
}

/** Curls beside each other are one thing: round one middle a helix, in a row a corkscrew. */
function grouped(found) {
  const out = [];
  for (const curl of found) {
    const before = out[out.length - 1];
    const size = before ? (before.size + curl.size) / 2 : 0;
    if (before && length(before.x - curl.x, before.y - curl.y) < SAME * size) {
      before.count += curl.count;
      before.kind = 'helix';
      before.size = Math.max(before.size, curl.size);
    } else if (before && before.kind !== 'helix' && (curl.at - before.end) * FINE < TOUCH * size) {
      before.kind = 'corkscrew';
      before.count += curl.count;
      before.end = curl.at;
      before.size = Math.max(before.size, curl.size);
      before.x = (before.x + curl.x) / 2;
      before.y = (before.y + curl.y) / 2;
    } else out.push({ ...curl, kind: curl.count > 1 ? 'helix' : 'loop', end: curl.at });
  }
  return out;
}

/** The turns of a way from left to right and back: where it goes one way as far as it does, with how it goes there. */
function swings(line) {
  const n = line.length;
  const reach = 2;
  const head = [];
  let last = 0;
  for (let i = 0; i < n; i++) {
    const a = line[Math.max(0, i - reach)];
    const b = line[Math.min(n - 1, i + reach)];
    const raw = atan2(b[1] - a[1], b[0] - a[0]);
    last = i ? last + between(raw - last) : raw;
    head.push(last);
  }
  const out = [{ i: 0, head: head[0] }];
  let low = 0;
  let high = 0;
  let going = 0;
  for (let i = 1; i < n; i++) {
    if (head[i] > head[high]) high = i;
    if (head[i] < head[low]) low = i;
    if (going >= 0 && head[high] - head[i] > SWING) {
      out.push({ i: high, head: head[high] });
      going = -1;
      low = i;
      high = i;
    } else if (going <= 0 && head[i] - head[low] > SWING) {
      out.push({ i: low, head: head[low] });
      going = 1;
      low = i;
      high = i;
    }
  }
  out.push({ i: going > 0 ? high : low, head: head[going > 0 ? high : low] });
  return { out, head };
}

/**
 * Points that stick out of the way: out and back at once, and on in the direction that it had. How high a point is counts
 * against how wide its foot is, so that a bend of the way is none.
 */
function points(line) {
  const n = line.length;
  const found = [];
  const reach = Math.floor(FOOT_FROM / FINE);
  for (let i = 0; i < n; i++) {
    for (let j = i + 8; j < n && (j - i) * FINE <= POINT_LONG; j++) {
      const [a, b] = [line[i], line[j]];
      const wide = length(b[0] - a[0], b[1] - a[1]);
      if (wide > (j - i) * FINE * 0.62 || wide < 0.2) continue;
      const [ux, uy] = [(b[0] - a[0]) / wide, (b[1] - a[1]) / wide];
      let high = 0;
      let at = i;
      for (let k = i; k <= j; k++) {
        const off = (line[k][0] - a[0]) * uy - (line[k][1] - a[1]) * ux;
        if (Math.abs(off) > Math.abs(high)) [high, at] = [off, k];
      }
      const size = Math.abs(high);
      const score = size - 0.9 * wide;
      if (size < POINT_LEAST || size > POINT_MOST || score < 0) continue;
      // the way comes to the foot and leaves it more or less along it
      const ahead = (from, to) => {
        const l = length(line[to][0] - line[from][0], line[to][1] - line[from][1]);
        return l < 0.5 || ((line[to][0] - line[from][0]) * ux + (line[to][1] - line[from][1]) * uy) / l > 0.45;
      };
      if (!ahead(Math.max(0, i - reach), i) || !ahead(j, Math.min(n - 1, j + reach))) continue;
      const [x, y] = line[at];
      found.push({ kind: 'drop', from: i, to: j, size, count: 1, side: /** @type {1|-1} */ (high > 0 ? 1 : -1), x, y, score });
    }
  }
  found.sort((p, q) => q.score - p.score);
  const out = [];
  for (const one of found) if (!out.some((other) => one.from < other.to && other.from < one.to)) out.push(one);
  return out.map(({ score: _score, ...one }) => one);
}

/** Rows of points and waves, and single points. Each is replaced by the straight way past it. */
function peaks(line) {
  const { out: turns } = swings(line);
  const found = [];
  // a wave is a row of turns that follow each other quickly, each back to the other side
  let k = 1;
  while (k + 1 < turns.length) {
    let last = k;
    while (last + 1 < turns.length && (turns[last + 1].i - turns[last].i) * FINE <= LEG
      && Math.abs(turns[last + 1].head - turns[last].head) >= SWING) last++;
    const count = last - k;
    if (count >= 1) found.push({ from: turns[k].i, to: turns[last].i, count });
    k = Math.max(last, k) + 1;
  }
  const signs = [];
  for (const run of found) {
    // the feet of the row: where the way comes off its line, and goes on along it
    const back = Math.floor(LEG * 0.6 / FINE);
    const from = Math.max(0, run.from - Math.min(back, Math.floor((run.to - run.from) / Math.max(1, run.count) / 2)));
    const to = Math.min(line.length - 1, run.to + Math.min(back, Math.floor((run.to - run.from) / Math.max(1, run.count) / 2)));
    const [a, b] = [line[from], line[to]];
    const far = length(b[0] - a[0], b[1] - a[1]) || 1;
    let high = 0;
    let low = 0;
    for (let i = from; i <= to; i++) {
      const off = ((line[i][0] - a[0]) * (b[1] - a[1]) - (line[i][1] - a[1]) * (b[0] - a[0])) / far;
      high = Math.max(high, off);
      low = Math.min(low, off);
    }
    const size = high - low;
    // n tops drawn are 2n - 3 turns from one side to the other in the run; a run of one turn is too like a bend
    const hills = run.count >= 3 ? Math.floor((run.count + 3) / 2) : 0;
    const [x, y] = middleOf(line.slice(from, to + 1));
    const side = /** @type {1|-1} */ (high > -low ? 1 : -1);
    // higher than a sharp point can be is no wave of a small sign: that is the shape of the way itself
    if (hills >= 2 && size > 0.7 && size <= POINT_MOST) signs.push({ kind: 'hops', from, to, size, count: Math.min(4, hills), side, x, y });
  }
  const single = points(line).filter((one) => !signs.some((row) => one.from < row.to && row.from < one.to));
  return [...signs, ...single].sort((p, q) => p.from - q.from);
}

/**
 * The plain way of a stroke and the signs in it.
 * @param {[number, number][]} stroke in tiles
 * @param {{ curl?: number }} [limits] the largest curl that is a sign
 * @returns {{ way: [number, number][], signs: Sign[] }}
 */
export function readSigns(stroke, { curl = CURL_MOST } = {}) {
  if (stroke.length < 3 || lengthOf(stroke) < 3) return { way: stroke, signs: [] };
  const fine = resample(stroke, FINE);
  const most = Math.min(curl, lengthOf(fine) * CURL_PART / PI);
  let { out, found } = curls(fine, most);
  const more = openCurls(out, most);
  // places on the shorter line: what was cut out before a curl brings it nearer to the start
  if (more.found.length) {
    const kept = found.map((one) => ({ ...one, at: Math.min(one.at, more.out.length - 1) }));
    found = [...kept, ...more.found].sort((p, q) => p.at - q.at);
    out = more.out;
  }
  const atEnd = snail(out, most);
  if (atEnd) {
    out = out.slice(0, atEnd.from + 1);
    found = [...found.filter((one) => one.at < atEnd.from), { ...atEnd.sign, at: out.length - 1 }];
  }
  const signs = grouped(found);
  const marks = signs.map((one) => ({ ...one, i: (one.at + one.end) / 2 }));
  const even = out.length > 8 ? peaks(out).filter((one) => !marks.some((mark) => mark.i > one.from - 4 && mark.i < one.to + 4)) : [];
  // the points and waves are cut off: the way goes straight past them
  const way = [];
  const placed = [];
  let i = 0;
  const all = [...marks.map((mark) => ({ mark, i: mark.i })), ...even.map((wave) => ({ wave, i: wave.from }))].sort((p, q) => p.i - q.i);
  for (const { mark, wave, i: from } of all) {
    while (i <= from && i < out.length) way.push(out[i++]);
    if (mark) {
      const { kind, size, count, side, x, y } = mark;
      placed.push({ kind, size, count, side, x, y, k: way.length - 1 });
    } else {
      const { kind, size, count, side, x, y, to } = wave;
      const a = way[way.length - 1] ?? out[from];
      const b = out[to];
      const steps = Math.max(2, Math.floor(length(b[0] - a[0], b[1] - a[1]) / FINE));
      placed.push({ kind, size, count, side, x, y, k: way.length - 1 + steps / 2 });
      for (let s = 1; s < steps; s++) way.push([a[0] + (b[0] - a[0]) * s / steps, a[1] + (b[1] - a[1]) * s / steps]);
      i = to;
    }
  }
  while (i < out.length) way.push(out[i++]);
  const along = [0];
  for (let k = 1; k < way.length; k++) along.push(along[k - 1] + length(way[k][0] - way[k - 1][0], way[k][1] - way[k - 1][1]));
  return {
    way,
    signs: placed.map(({ k, ...sign }) => ({ ...sign, at: along[clamp(Math.floor(k + 0.5), 0, way.length - 1)] })),
  };
}
