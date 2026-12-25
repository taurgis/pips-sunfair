/**
 * @file What holds the track up. Low: the ties lie on blocks. Higher: one column under the spine. Higher still,
 * and along the whole lift: an A-frame across the track. A low stretch over a path gets one too, astride it, and
 * where that is too narrow a portal: two upright posts further out and a beam between them under the spine. No
 * foot stands on a path or a yard, no leg goes through the roof of a ride or a stall, and no leg comes where a car
 * of another piece of the track passes. Then the neighbours take over, at most three tiles apart.
 */
import { clamp, length } from './maths.js';
import { hungOn, outside, piecePosts } from './piece-posts.js';
import { curvature, pointAt } from './ride.js';
import {
  ABOVE, AFRAME_OVER, BELOW, BLOCKS_UNDER, BRIDGE, POST_EVERY, POST_GAP, SIDE, SIZE, SPINE, STATION, STEP,
} from './rules.js';

const OWN = 2.5; // the piece of track that a post holds is not in its way
const STEEP = 0.75; // the slope of a piece, in radians, from which it is held from behind
const LAID_OVER = 0.75; // and how far its rails lean, in radians, from which it is held from the outside only
const NEXT_TO = 2; // samples of the track
const BESIDE_GROWN = 0.6; // tiles from what grows to the foot of a gate that stays beside it
const BESIDE_PUT = 0.3; // and from the room of what was put down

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

/**
 * True when a leg or a beam from `a` to `b`, both [x, y, height], stays out of the room round every other piece
 * of the track.
 */
function freeLeg(track, cells, own, [ax, ay, ah], [bx, by, bh]) {
  const { n, step, x, y, h } = track;
  const low = Math.min(ah, bh);
  const high = Math.max(ah, bh);
  // the few samples that could be in the way are gathered first: nearly always there is none
  const near = [];
  for (let v = Math.floor(Math.min(ay, by) - SIDE); v <= Math.floor(Math.max(ay, by) + SIDE); v++) {
    for (let u = Math.floor(Math.min(ax, bx) - SIDE); u <= Math.floor(Math.max(ax, bx) + SIDE); u++) {
      for (const j of cells.get(v * SIZE + u) ?? []) {
        if (h[j] - BELOW > high || h[j] + ABOVE < low) continue;
        if (Math.min(Math.abs(j - own), n - Math.abs(j - own)) * step > OWN) near.push(j);
      }
    }
  }
  if (!near.length) return true;
  const steps = Math.max(2, Math.floor(Math.max(high, length(bx - ax, by - ay)) / 0.15) + 1);
  for (let k = 0; k <= steps; k++) {
    const f = k / steps;
    const px = ax + (bx - ax) * f;
    const py = ay + (by - ay) * f;
    const ph = ah + (bh - ah) * f;
    for (const j of near) {
      if (ph >= h[j] - BELOW && ph <= h[j] + ABOVE && length(px - x[j], py - y[j]) < SIDE) return false;
    }
  }
  return true;
}

/** True when a leg or a beam from `a` to `b`, both [x, y, height], stays out of everything that stands there. */
function pastSolids(solids, a, b) {
  for (const box of solids) {
    if (Math.min(a[2], b[2]) >= box.top || Math.abs((a[0] + b[0]) / 2 - box.x) > box.w + Math.abs(a[0] - b[0]) / 2
      || Math.abs((a[1] + b[1]) / 2 - box.y) > box.h + Math.abs(a[1] - b[1]) / 2) continue;
    const steps = Math.floor(Math.max(Math.abs(b[2] - a[2]), length(b[0] - a[0], b[1] - a[1])) / 0.15) + 2;
    for (let k = 0; k <= steps; k++) {
      const f = k / steps;
      if (a[2] + (b[2] - a[2]) * f < box.top && Math.abs(a[0] + (b[0] - a[0]) * f - box.x) < box.w
        && Math.abs(a[1] + (b[1] - a[1]) * f - box.y) < box.h) return false;
    }
  }
  return true;
}

const wetAt = (ground, x, y) => ground.site?.wet?.(Math.floor(x), Math.floor(y)) === true;

/** A support at sample `i`, or null when none can stand there. */
function postAt(track, cells, bends, i, ground) {
  const { n, x, y, h, lift } = track;
  const s = i * track.step;
  const height = h[i];
  const j = (i + 1) % n;
  const l = length(x[j] - x[i], y[j] - y[i]) || 1;
  const across = [-(y[j] - y[i]) / l, (x[j] - x[i]) / l];
  // where a piece is nearly upright its spine is behind the rails, not under them: there a post meets it
  const steep = Math.abs(track.frames?.pitch[i] ?? 0) > STEEP;
  const [sx, sy, spine] = steep ? outside(track, i) : [x[i], y[i], height - SPINE];
  const at = { s, x: sx, y: sy, top: spine };
  // in water there is no block to see
  if (height < BLOCKS_UNDER) return { ...at, kind: 'block', feet: [], ...(wetAt(ground, x[i], y[i]) && { wet: true }) };
  // the deck of the station stands on its own posts
  if (s <= STATION) return { ...at, kind: 'column', feet: [[x[i], y[i]]] };
  const onGround = (foot) => !ground.walk(foot[0], foot[1]) && ground.stands(foot[0], foot[1]);
  const free = (a, b) => freeLeg(track, cells, i, a, b) && pastSolids(ground.site?.solid ?? [], a, b);
  const stands = (foot) => onGround(foot) && free([...foot, 0], [sx, sy, spine]);
  // the riders of an overbanked turn hang inwards over the low side: one column outside, with an arm to the spine
  if (Math.abs(track.frames?.roll[i] ?? 0) > LAID_OVER) {
    const [bx, by, under] = outside(track, i);
    const far = length(bx - x[i], by - y[i]) || 1;
    for (const off of [0.22, 0.45, 0.75]) {
      const foot = [bx + (bx - x[i]) / far * off, by + (by - y[i]) / far * off];
      if (onGround(foot) && free([...foot, 0], [...foot, under]) && free([...foot, under], [bx, by, under])) {
        return { ...at, x: bx, y: by, top: under, kind: 'column', feet: [foot] };
      }
    }
    return null;
  }
  const aframe = () => {
    for (const wide of [0.5 + 0.05 * height, 0.85, 0.35]) {
      const feet = [1, -1].map((side) => [sx + across[0] * wide * side, sy + across[1] * wide * side]);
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
    const foot = [sx + across[0] * off, sy + across[1] * off];
    if (stands(foot)) return { ...at, kind: 'column', feet: [foot] };
  }
  // low over a path that runs the same way: a frame that stands astride it
  const low = tall ? null : aframe();
  if (low) return low;
  // where paths and yards are wider than that: two posts further out, and a beam across; not where a piece is nearly
  // upright, for there the beam would lie across the way of the train
  if (steep) return null;
  for (const wide of [1.3, 1.8]) {
    const feet = [1, -1].map((side) => [sx + across[0] * wide * side, sy + across[1] * wide * side]);
    const posts = feet.every((foot) => onGround(foot) && free([...foot, 0], [...foot, spine]));
    if (posts && free([...feet[0], spine], [...feet[1], spine])) return { ...at, kind: 'portal', feet };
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
  const hung = hungOn(track);
  // where a piece is nearly upright no post goes: what would hold it from below would stand in the train's way
  // nor close before or after a piece: a car that is half in it leans or dips over the post
  const none = (i) => hung.some(([a, b]) => i >= a - NEXT_TO && i <= b + NEXT_TO);
  const posted = (i) => (none(i) ? null : postAt(track, cells, bends, i, ground));
  const stands = (i, a, b) => !ground.walk(a[0], a[1]) && ground.stands(a[0], a[1]) && freeLeg(track, cells, i, a, b)
    && pastSolids(ground.site?.solid ?? [], a, b);
  // beside what grows and what a child planted
  const clear = (foot) => !(ground.site?.wild ?? []).some((grows) => length(grows.x - foot[0], grows.y - foot[1]) < BESIDE_GROWN)
    && !(ground.site?.solid ?? []).some((box) => Math.abs(box.x - foot[0]) < box.w + BESIDE_PUT && Math.abs(box.y - foot[1]) < box.h + BESIDE_PUT);
  const out = track.pieces ? piecePosts(track, stands, clear).filter((post) => post !== null) : [];
  const count = Math.floor(long / POST_EVERY) + 1;
  for (let k = 0; k < count; k++) {
    const wanted = long * k / count;
    for (const off of [0, 1, -1, 2, -2]) {
      const s = wanted + off * STEP;
      const i = Math.floor(s / track.step + track.n) % track.n;
      const post = posted(i);
      if (post) {
        out.push(post);
        break;
      }
    }
  }
  if (track.pieces) out.sort((p, q) => p.s - q.s);
  // a second pass closes what is left open: any place in a long span may take a post. The first stands at the start
  // of the station, so no span is looked for past the end of the round
  for (let k = 0; k < out.length; k++) {
    const a = out[k].s;
    const b = k + 1 < out.length ? out[k + 1].s : out[0].s + long;
    if (b - a <= POST_GAP) continue;
    for (let s = Math.min(a + POST_GAP, b - 0.5); s > a + 0.4; s -= STEP) {
      const post = posted(Math.floor(s / track.step) % n);
      if (post) {
        out.splice(k + 1, 0, post);
        break;
      }
    }
  }
  // what stands in water goes down into it
  return out.sort((p, q) => p.s - q.s).map((post) => (post.feet.some(([u, v]) => wetAt(ground, u, v)) ? { ...post, wet: true } : post));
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
  // a piece that hangs in its own gate needs no post under it
  const hung = hungOn(track).map(([a, b]) => [a * track.step, b * track.step]);
  const held = (from, to) => hung.reduce((sum, [a, b]) => sum + Math.max(0, Math.min(to, b) - Math.max(from, a)), 0);
  return posts.map((p, k) => ({ from: p.s, to: k + 1 < posts.length ? posts[k + 1].s : posts[0].s + long }))
    .filter(({ from, to }) => to - from - held(from, to) > POST_GAP + 0.05 && (to - from - held(from, to) > BRIDGE || !overPath(from, to)));
}
