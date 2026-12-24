/**
 * @file What a settled round may still have against the table. A track may not run along a path for longer than
 * a bridge reaches, as there is nowhere to stand a support: such a stretch moves a little towards the grass. And
 * a bend or two that are just too tight are rounded off.
 */
import { curvature, pointAt } from './ride.js';
import { longSpans, supportsOf } from './supports.js';
import { BEFORE } from './shape.js';
import { length } from './maths.js';
import { HIGH, RADIUS_HIGH, RADIUS_LOW, STATION } from './rules.js';

const SHIFT = 0.8; // tiles by which a bare stretch moves at a time
const REACH = 4; // and how far beyond it the track moves along
const AROUND = 1.5; // tiles to each side of a tight place that are rounded off with it
const SPARE = 1.05; // a little wider than asked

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
 * The way with its bare stretches moved towards the grass; the straight of the station stays.
 * @param {number[][]} way the places of a round from the start of the station
 * @param {ReturnType<typeof bareAt>} bare
 */
export function shifted(way, bare) {
  if (!bare.length) return way;
  const sums = [0];
  for (let i = 1; i < way.length; i++) sums.push(sums[i - 1] + length(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]));
  const long = sums[way.length - 1] + length(way[0][0] - way[way.length - 1][0], way[0][1] - way[way.length - 1][1]);
  return way.map((p, i) => {
    let [x, y] = p;
    for (const span of sums[i] <= STATION || sums[i] >= long - BEFORE + 1 ? [] : bare) {
      const near = 1 - Math.abs(sums[i] - span.at) / (span.half + REACH);
      if (near <= 0) continue;
      x += span.x * SHIFT * near * near * (3 - 2 * near);
      y += span.y * SHIFT * near * near * (3 - 2 * near);
    }
    return [x, y];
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
export function opened(way, tight) {
  const sums = [0];
  for (let i = 1; i < way.length; i++) sums.push(sums[i - 1] + length(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]));
  const long = sums[way.length - 1] + length(way[0][0] - way[way.length - 1][0], way[0][1] - way[way.length - 1][1]);
  const share = way.map((_, i) => sums[i] > STATION && sums[i] < long - BEFORE + 1 && tight.some((at) => Math.abs(at - sums[i]) <= AROUND));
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
