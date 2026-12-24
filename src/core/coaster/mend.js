/**
 * @file A track may not run along a path for longer than a bridge reaches: there is nowhere to stand a support.
 * Such a stretch of a settled round moves a little towards the grass.
 */
import { pointAt } from './ride.js';
import { longSpans, supportsOf } from './supports.js';
import { BEFORE } from './shape.js';
import { length } from './maths.js';
import { STATION } from './rules.js';

const SHIFT = 0.8; // tiles by which a bare stretch moves at a time
const REACH = 4; // and how far beyond it the track moves along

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
