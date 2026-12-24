/**
 * @file Mends what a settled round still has against the table: a bend that is too tight is rounded off, and
 * a stretch along a path with nowhere for a support moves towards the grass. It looks at the smooth track itself.
 */
import { curvature, pointAt } from './ride.js';
import { longSpans, supportsOf } from './supports.js';
import { AFTER, BEFORE } from './shape.js';
import { length } from './maths.js';
import { HIGH, RADIUS_HIGH, RADIUS_LOW } from './rules.js';

const PASSES = 3;
const SHIFT = 0.7; // tiles by which a bare stretch moves at a time
const REACH = 4; // and how far beyond it the track moves along
const AROUND = 1.5; // tiles to each side of a tight place that are rounded off with it
const SPARE = 1.05; // a little wider than asked, as the hills change nothing in the flat

/** The places along a finished track, in tiles from its start, where it bends tighter than the table allows. */
function tight(track) {
  const bend = curvature(track.x, track.y);
  const bad = [];
  bend.forEach((k, i) => {
    if (Math.abs(k) * (track.h[i] > HIGH ? RADIUS_HIGH : RADIUS_LOW) * SPARE > 1) bad.push(i * track.step);
  });
  return bad;
}

/**
 * Where a stretch runs along a path with nowhere to stand a support: for each, the place in the middle and how
 * far to the side of it the grass begins.
 */
function aside(track, ground) {
  return longSpans(track, supportsOf(track, ground), ground).map(({ from, to }) => {
    const mid = (from + to) / 2;
    const p = pointAt(track, mid);
    const q = pointAt(track, mid + 0.5);
    const far = length(q.x - p.x, q.y - p.y) || 1;
    const across = [-(q.y - p.y) / far, (q.x - p.x) / far];
    for (let d = 0.5; d <= 4; d += 0.5) {
      for (const side of [1, -1]) {
        const x = p.x + across[0] * d * side;
        const y = p.y + across[1] * d * side;
        if (!ground.walk(x, y) && ground.stands(x, y)) return { at: mid, half: (to - from) / 2, x: across[0] * side, y: across[1] * side };
      }
    }
    return { at: mid, half: (to - from) / 2, x: across[0], y: across[1] };
  });
}

/**
 * @param {number[][]} way the places of a round from the start of the station, about `GAP` apart
 * @param {any} track what was built of it: a whole track, or only its samples when no heights fit
 * @param {ReturnType<import('./field.js').makeField>} ground
 * @returns {number[][]|null} the way with tight bends opened and bare stretches moved off their path, or null
 *   when there is nothing of either to mend
 */
export function mend(way, track, ground) {
  const bad = tight(track);
  // supports can only be asked of a track that has its heights
  const bare = bad.length || !track.lift ? [] : aside(track, ground);
  if (!bad.length && !bare.length) return null;
  const sums = [0];
  for (let i = 1; i < way.length; i++) sums.push(sums[i - 1] + length(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]));
  const long = sums[way.length - 1] + length(way[0][0] - way[way.length - 1][0], way[0][1] - way[way.length - 1][1]);
  // the straight of the station stays where it is
  const held = (s) => s <= AFTER - 1 || s >= long - BEFORE + 1;
  let out = way.map((p, i) => {
    let [x, y] = p;
    for (const span of held(sums[i]) ? [] : bare) {
      const near = 1 - Math.abs(sums[i] - span.at) / (span.half + REACH);
      if (near <= 0) continue;
      x += span.x * SHIFT * near * near * (3 - 2 * near);
      y += span.y * SHIFT * near * near * (3 - 2 * near);
    }
    return [x, y];
  });
  for (let pass = 0; pass < PASSES; pass++) {
    const was = out;
    out = was.map((p, i) => {
      const s = sums[i];
      if (held(s) || !bad.some((at) => Math.abs(at - s) <= AROUND)) return p;
      const a = was[(i + was.length - 1) % was.length];
      const b = was[(i + 1) % was.length];
      return [p[0] + 0.3 * ((a[0] + b[0]) / 2 - p[0]), p[1] + 0.3 * ((a[1] + b[1]) / 2 - p[1])];
    });
  }
  return out;
}
