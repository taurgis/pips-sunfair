/**
 * @file What holds the track up. Low: the ties lie on blocks. Higher: one column under the spine. Higher still,
 * and along the whole lift: an A-frame across the track. A low stretch over a path gets one too, astride it, and
 * where that is too narrow a portal: two upright posts further out and a beam between them under the spine. No
 * foot stands on a path or a yard, and no leg comes where a car of another piece of the track passes. Then the
 * neighbours take over, at most three tiles apart.
 */
import { clamp, length } from './maths.js';
import { curvature, pointAt } from './ride.js';
import {
  ABOVE, AFRAME_OVER, BELOW, BLOCKS_UNDER, BRIDGE, POST_EVERY, POST_GAP, SIDE, SIZE, SPINE, STATION, STEP,
} from './rules.js';

const OWN = 2.5; // the piece of track that a post holds is not in its way

/** The samples near every tile, so that a leg is only held against what is close. */
function byTile(track) {
  const map = new Map();
  for (let i = 0; i < track.n; i++) {
    const key = Math.floor(track.y[i]) * SIZE + Math.floor(track.x[i]);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(i);
  }
  return map;
}

/** True when the leg from a foot on the ground to (x, y, h) stays out of the room round every other piece. */
function freeLeg(track, cells, own, foot, [x, y, h]) {
  const { n, step } = track;
  const steps = Math.max(2, Math.floor(h / 0.15) + 1);
  for (let k = 0; k <= steps; k++) {
    const f = k / steps;
    const px = foot[0] + (x - foot[0]) * f;
    const py = foot[1] + (y - foot[1]) * f;
    const ph = h * f;
    for (let v = -1; v <= 1; v++) {
      for (let u = -1; u <= 1; u++) {
        for (const j of cells.get((Math.floor(py) + v) * SIZE + Math.floor(px) + u) ?? []) {
          const arc = Math.min(Math.abs(j - own), n - Math.abs(j - own)) * step;
          if (arc <= OWN || ph < track.h[j] - BELOW || ph > track.h[j] + ABOVE) continue;
          if (length(px - track.x[j], py - track.y[j]) < SIDE) return false;
        }
      }
    }
  }
  return true;
}

/** A support at sample `i`, or null when none can stand there. */
function postAt(track, cells, bends, i, ground) {
  const { n, x, y, h, lift } = track;
  const s = i * track.step;
  const height = h[i];
  const j = (i + 1) % n;
  const l = length(x[j] - x[i], y[j] - y[i]) || 1;
  const across = [-(y[j] - y[i]) / l, (x[j] - x[i]) / l];
  const spine = height - SPINE;
  const at = { s, x: x[i], y: y[i], top: spine };
  if (height < BLOCKS_UNDER) return { ...at, kind: 'block', feet: [] };
  // the deck of the station stands on its own posts
  if (s <= STATION) return { ...at, kind: 'column', feet: [[x[i], y[i]]] };
  const onGround = (foot) => !ground.walk(foot[0], foot[1]) && ground.stands(foot[0], foot[1]);
  const stands = (foot) => onGround(foot) && freeLeg(track, cells, i, foot, [x[i], y[i], spine]);
  const aframe = () => {
    for (const wide of [0.5 + 0.05 * height, 0.85, 0.35]) {
      const feet = [1, -1].map((side) => [x[i] + across[0] * wide * side, y[i] + across[1] * wide * side]);
      if (feet.every(stands)) return { ...at, kind: 'aframe', feet };
    }
    return null;
  };
  const tall = height > AFRAME_OVER || (s > lift.from && s < lift.to + 0.5);
  const first = tall ? aframe() : null;
  if (first) return first;
  // one column: under the spine, in a bend a little to the outside, or else to either side with an arm
  const out = clamp(-bends[i] * 0.3, -0.12, 0.12);
  for (const off of [out, 0.45, -0.45]) {
    const foot = [x[i] + across[0] * off, y[i] + across[1] * off];
    if (stands(foot)) return { ...at, kind: 'column', feet: [foot] };
  }
  // low over a path that runs the same way: a frame that stands astride it
  const low = tall ? null : aframe();
  if (low) return low;
  // where paths and yards are wider than that: two posts further out, and a beam across
  for (const wide of [1.3, 1.8]) {
    const feet = [1, -1].map((side) => [x[i] + across[0] * wide * side, y[i] + across[1] * wide * side]);
    if (feet.every((foot) => onGround(foot) && freeLeg(track, cells, i, foot, [...foot, spine]))) return { ...at, kind: 'portal', feet };
  }
  return null;
}

/**
 * All supports, in the order of the track: { s, x, y, top, kind, feet }. `ground`: { walk(x, y), stands(x, y) }
 * of core/coaster/field.js. A path that comes later moves the posts, so this is worked out when it is drawn.
 */
export function supportsOf(track, ground) {
  const { n } = track;
  const cells = byTile(track);
  const bends = curvature(track.x, track.y);
  const long = track.n * track.step;
  const out = [];
  const count = Math.floor(long / POST_EVERY) + 1;
  for (let k = 0; k < count; k++) {
    const wanted = long * k / count;
    for (const off of [0, 1, -1, 2, -2]) {
      const s = wanted + off * STEP;
      const i = Math.floor(s / track.step + track.n) % track.n;
      const post = postAt(track, cells, bends, i, ground);
      if (post) {
        out.push(post);
        break;
      }
    }
  }
  // a second pass closes what is left open: any place in a long span may take a post. The first stands at the start
  // of the station, so no span is looked for past the end of the round
  for (let k = 0; k < out.length; k++) {
    const a = out[k].s;
    const b = k + 1 < out.length ? out[k + 1].s : out[0].s + long;
    if (b - a <= POST_GAP) continue;
    for (let s = Math.min(a + POST_GAP, b - 0.5); s > a + 0.4; s -= STEP) {
      const post = postAt(track, cells, bends, Math.floor(s / track.step) % n, ground);
      if (post) {
        out.splice(k + 1, 0, post);
        break;
      }
    }
  }
  return out.sort((p, q) => p.s - q.s);
}

/**
 * The stretches with nothing under them that are too long: further than three tiles, or, over a path or a yard,
 * further than the four of a bridge. As { from, to } in tiles along the track.
 */
export function longSpans(track, posts, ground) {
  const long = track.n * track.step;
  if (!posts.length) return [{ from: 0, to: long }];
  const overPath = (from, to) => {
    for (let s = from; s <= to; s += STEP) {
      const p = pointAt(track, s);
      if (ground.walk(p.x, p.y)) return true;
    }
    return false;
  };
  return posts.map((p, k) => ({ from: p.s, to: k + 1 < posts.length ? posts[k + 1].s : posts[0].s + long }))
    .filter(({ from, to }) => to - from > POST_GAP + 0.05 && (to - from > BRIDGE || !overPath(from, to)));
}
