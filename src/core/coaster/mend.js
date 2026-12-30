/**
 * @file What a placed curve may still have against the table, and only that piece moves: a stretch that runs into
 * something, one along a path with nowhere to stand a support, and a bend or two that are just too tight.
 */
import { curvature, pointAt } from './ride.js';
import { longSpans, supportsOf } from './supports.js';
import { length } from './maths.js';
import { liftAt } from './profile.js';
import { DROP, HIGH, LEVEL_IN, RADIUS_HIGH, RADIUS_LOW, RAIL, STATION, STEP } from './rules.js';

const SHIFT = 0.8; // tiles by which a bare stretch moves at a time
const REACH = 4; // and how far beyond it the track moves along
const AROUND = 1.5; // tiles to each side of a tight place that are rounded off with it
const SPARE = 1.05; // a little wider than asked

/** The way to the side of a place where the rail is free at height `h`, as a push for `shifted`. */
function aside(field, at, x, y, dx, dy, h) {
  const far = length(dx, dy) || 1;
  const across = [-dy / far, dx / far];
  for (let d = 0.5; d <= 6; d += 0.5) {
    const side = [1, -1].find((way) => field.clear(x + across[0] * d * way, y + across[1] * d * way, h));
    if (side) return { at, half: 0, x: across[0] * side, y: across[1] * side };
  }
  return null;
}

/** How far along its way every place lies, and how long the whole round is. */
function along(way) {
  const sums = [0];
  for (let i = 1; i < way.length; i++) sums.push(sums[i - 1] + length(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]));
  const long = sums[way.length - 1] + length(way[0][0] - way[way.length - 1][0], way[0][1] - way[way.length - 1][1]);
  return { sums, long };
}

/**
 * The places where the brakes or the start of the lift, which lie low, would run into something or over a path.
 * @param {number[][]} way
 */
export function endsAt(way, field, top) {
  const { sums, long } = along(way);
  const shed = field.shed ?? 0;
  const out = [];
  for (let i = 0; i < way.length; i++) {
    const s = sums[i];
    const before = s >= long - LEVEL_IN - 0.5;
    if (!before && (s <= STATION + shed || s > STATION + shed + 5)) continue;
    const [x, y] = way[i];
    const h = before ? RAIL : liftAt(s - shed, top);
    if (field.clear(x, y, h)) continue;
    const next = way[(i + 1) % way.length];
    const push = aside(field, s, x, y, next[0] - x, next[1] - y, h);
    if (push) out.push(push);
  }
  return out;
}

/**
 * Where the rail runs into something or out over the sea.
 * @param {import('../../contracts.js').Track} track
 * @param {ReturnType<import('./field.js').makeField>} field
 */
export function roomAt(track, field) {
  const out = [];
  for (let i = 0; i < track.n; i++) {
    const x = track.x[i];
    const y = track.y[i];
    const h = track.h[i] + 0.01;
    const at = i * track.step;
    if (field.clear(x, y, h) || (out.length && at - out[out.length - 1].at < 1.5)) continue;
    const j = (i + 1) % track.n;
    const push = aside(field, at, x, y, track.x[j] - x, track.y[j] - y, h);
    if (push) out.push(push);
  }
  return out;
}

/**
 * Where a stretch runs along a path with nowhere to stand a support: for each, the place in the middle and the
 * way to the side where the grass begins.
 * @param {import('../../contracts.js').Track} track
 * @param {ReturnType<import('./field.js').makeField>} ground
 */
export function bareAt(track, ground) {
  return longSpans(track, supportsOf(track, ground), ground).map(({ from, to }) => {
    const at = (from + to) / 2;
    const half = (to - from) / 2;
    const p = pointAt(track, at);
    const q = pointAt(track, at + 0.5);
    const far = length(q.x - p.x, q.y - p.y) || 1;
    const across = [-(q.y - p.y) / far, (q.x - p.x) / far];
    for (let d = 0.5; d <= 4; d += 0.5) {
      for (const side of [1, -1]) {
        const x = p.x + across[0] * d * side;
        const y = p.y + across[1] * d * side;
        if (!ground.walk(x, y) && ground.stands(x, y)) return { at, half, x: across[0] * side, y: across[1] * side };
      }
    }
    return { at, half, x: across[0], y: across[1] };
  });
}

/**
 * The way with the places at fault moved aside, their neighbours with them; the straight up to `begin` stays.
 * @param {number[][]} way the places of a round from the start of the station
 * @param {{ at: number, half: number, x: number, y: number }[]} pushes
 */
export function shifted(way, pushes, begin = STATION) {
  if (!pushes.length) return way;
  const { sums, long } = along(way);
  return way.map((p, i) => {
    let dx = 0;
    let dy = 0;
    if (sums[i] <= begin || sums[i] >= long - 1) return p;
    for (const span of pushes) {
      const near = 1 - Math.abs(sums[i] - span.at) / (span.half + REACH);
      if (near <= 0) continue;
      const by = SHIFT * near * near * (3 - 2 * near);
      // places beside each other push once, not together
      dx = span.x > 0 ? Math.max(dx, span.x * by) : Math.min(dx, span.x * by);
      dy = span.y > 0 ? Math.max(dy, span.y * by) : Math.min(dy, span.y * by);
    }
    return [p[0] + dx, p[1] + dy];
  });
}

/** The places along a finished track, in tiles from its start, where it bends tighter than the table allows. */
export function tightAt(track) {
  const bend = curvature(track.x, track.y);
  const bad = [];
  bend.forEach((k, i) => {
    if (Math.abs(k) * (track.h[i] > HIGH ? RADIUS_HIGH : RADIUS_LOW) * SPARE > 1) bad.push(i * track.step);
  });
  return bad;
}

/** The way with the few places that bend too tight rounded off. */
export function opened(way, tight, begin = STATION) {
  const { sums, long } = along(way);
  const share = way.map((_, i) => sums[i] > begin && sums[i] < long - 1 && tight.some((at) => Math.abs(at - sums[i]) <= AROUND));
  let out = way;
  for (let pass = 0; pass < 3; pass++) {
    const was = out;
    out = was.map((p, i) => {
      if (!share[i]) return p;
      const a = was[(i + was.length - 1) % was.length];
      const b = was[(i + 1) % was.length];
      return [p[0] + 0.3 * ((a[0] + b[0]) / 2 - p[0]), p[1] + 0.3 * ((a[1] + b[1]) / 2 - p[1])];
    });
  }
  return out;
}

/** Whether the way of a try stays on land and clear of what stands there, as high as it can come down by its end. */
export function dryAt(way, field, top) {
  for (let i = 0; i < way.length; i += 3) {
    const [x, y] = way[i];
    const left = (way.length - 1 - i) * STEP;
    const high = Math.max(RAIL, Math.min(top - 0.55, RAIL + DROP * Math.max(0, left)));
    if (!field.open(x, y) || field.floor(x, y) > high) return false;
  }
  return true;
}
