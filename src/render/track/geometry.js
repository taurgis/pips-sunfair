/**
 * @file The triangles of one coaster's track (docs/rides/coaster.md): two bright rails, the thick spine under them
 * with the ties in a V, the chain in the lift and the fins of the brakes, the supports from `supportsOf`, a walk
 * with a rail beside the lift, flags on top of it and lamps along it. In pieces of two tiles from the station on,
 * so that a track can be seen being laid.
 */
import { PIECES } from '../../core/coaster/pieces.js';
import { STATION as LONG } from '../../core/coaster/rules.js';
import { GAUGE, RAIL_HALF, SPINE_HALF, SPINE_UNDER, STATION } from '../../core/coaster/shape.js';
import { createTris } from '../gl/tris.js';
import { cornersOf, frameAt } from './frame.js';
import { add, createBrush } from './ribbon.js';
import { moonArm } from './boathouse.js';
import { buried, lightsOf, mounds } from './tunnel.js';

/** Tiles of track in one piece. */
export const PIECE = 2;
const TIE_EVERY = 0.5;
/** The walk beside the lift: how far from the middle line it begins and ends, and its rail. */
const WALK_FROM = 0.45;
const WALK_TO = 0.66;

/** How far the flags stand from the middle: clear of who leans out of a car on the ride along. */
const FLAG_OUT = 0.58;

const CHAIN = 0.17;
const FIN = 0.3;
const LAMP_EVERY = 1.3;
/** Posts from this height on are tied to their neighbour, if it stands no further than this. */
const HIGH = 3;
const BRACE_SPAN = 3.2;

/** The posts of `supportsOf` as rods. */
function support(brush, post, c) {
  const { tris } = brush;
  const top = [post.x, post.top, post.y];
  const rod = (a, b, half = 0.034) => brush.rod([a, b], half, c.post, c.postInk);
  const stone = ([x, y]) => tris.box([x, y], [1, 0], 0.17, 0.17, post.wet ? -0.3 : 0, 0.09, c.stone);
  if (post.kind === 'block') {
    // in the water of a splash there is nothing: the rails go through it
    if (!post.wet) tris.box([post.x, post.y], [1, 0], 0.2, 0.2, 0, Math.max(0.06, post.top), c.stone);
    return;
  }
  const feet = post.feet.map(([x, y]) => [x, 0.07, y]);
  post.feet.forEach(stone);
  if (post.kind === 'column') {
    const [foot] = feet;
    const head = [foot[0], post.top, foot[2]];
    rod(foot, head, 0.042);
    if (Math.hypot(foot[0] - post.x, foot[2] - post.y) > 0.01) {
      rod(head, top, 0.028);
      rod([foot[0], post.top * 0.6, foot[2]], add(head, [top[0] - head[0], 0, top[2] - head[2]], 0.7), 0.014);
    }
    return;
  }
  // the arms from a gate or a mast to the rails that hang beside it
  for (const { from, to } of post.arms ?? []) rod([from[0], from[2], from[1]], [to[0], to[2], to[1]], 0.026);
  if (post.kind === 'mast') {
    rod(feet[0], [feet[0][0], post.top, feet[0][2]], 0.075);
    return;
  }
  if (post.kind === 'portal' || post.kind === 'gate') {
    for (const foot of feet) rod(foot, [foot[0], post.top, foot[2]], 0.042);
    rod([feet[0][0], post.top - 0.02, feet[0][2]], [feet[1][0], post.top - 0.02, feet[1][2]], 0.034);
    return;
  }
  const part = (foot, k) => add(foot, [top[0] - foot[0], top[1] - foot[1], top[2] - foot[2]], k);
  for (const foot of feet) rod(foot, top);
  const rungs = post.top > 2.6 ? [0.36, 0.68] : [0.5];
  for (const k of rungs) rod(part(feet[0], k), part(feet[1], k), 0.016);
  brush.rod([part(feet[0], 0.04), part(feet[1], rungs[0])], 0.012, c.iron);
}

/** True when a slanting rod from `a` to `b` stays clear of what stands there and of the rails above and beside it. */
function open(track, a, b, clear) {
  for (let k = 0; k <= 12; k++) {
    const [x, h, y] = add(a, [b[0] - a[0], b[1] - a[1], b[2] - a[2]], k / 12);
    if (!clear(x, y, h)) return false;
    for (let i = 0; i < track.n; i++) {
      if (Math.hypot(track.x[i] - x, track.y[i] - y) < 0.4 && track.h[i] > h - 0.6 && track.h[i] < h + 0.45) return false;
    }
  }
  return true;
}

/**
 * Between two posts that stand high and near each other: one slanting rod and one level one, so that they read as
 * one frame and not as two sticks. Left out where something stands under them.
 */
function braces(brush, track, a, b, c, clear) {
  if (Math.min(a.top, b.top) < HIGH || a.kind === 'block' || b.kind === 'block') return;
  // nor across a piece that goes over: who hangs there reaches out of the room that a brace is held clear of
  if (track.pieces?.some((one) => PIECES[one.kind].over && a.s < one.to * track.step && b.s > one.from * track.step)) return;
  const near = (from, to) => from.feet.map(([x, y]) => [x, y])
    .sort((p, q) => Math.hypot(p[0] - to.x, p[1] - to.y) - Math.hypot(q[0] - to.x, q[1] - to.y))[0];
  const [p, q] = [near(a, b), near(b, a)];
  if (Math.hypot(p[0] - q[0], p[1] - q[1]) > BRACE_SPAN) return;
  /* A post that is one upright is the same all the way up; a leg of an A-frame leans in to the rail. */
  const at = (post, foot, height) => {
    const lean = post.kind === 'aframe' ? Math.max(0, height / post.top) : 0;
    return [foot[0] + (post.x - foot[0]) * lean, height, foot[1] + (post.y - foot[1]) * lean];
  };
  const low = Math.min(a.top, b.top) * 0.45;
  const high = Math.min(a.top, b.top) * 0.82;
  for (const [from, to] of [[at(a, p, low), at(b, q, high)], [at(a, p, high), at(b, q, high)]]) {
    if (open(track, from, to, clear)) brush.rod([from, to], 0.016, c.post, c.postInk);
  }
}

/** The side of the lift that faces away from the rest of the track. */
function outerSide(track) {
  let [cx, cy] = [0, 0];
  for (let i = 0; i < track.n; i++) {
    cx += track.x[i] / track.n;
    cy += track.y[i] / track.n;
  }
  const middle = frameAt(track, (track.lift.from + track.lift.to) / 2);
  return (middle.p[0] - cx) * middle.flat[0] + (middle.p[2] - cy) * middle.flat[2] >= 0 ? 1 : -1;
}

/** The walk begins where the platforms of the station end: over them its rail went through who works there. */
const WALK_AFTER = 1.88;

/** Somebody can walk at `at`: no platform of the station lies there, and no other piece of the track comes past. */
function walkable(track, s, at) {
  const [x, h, y] = at;
  const { station } = track;
  if (Math.abs(x - station.x - LONG / 2) < WALK_AFTER && Math.abs(y - station.y - 1) < 1 && h < STATION.platform + 0.6) return false;
  for (let i = 0; i < track.n; i++) {
    const far = Math.abs(i * track.step - s);
    if (Math.min(far, track.length - far) < 3) continue;
    if (Math.hypot(track.x[i] - x, track.y[i] - y) < 0.55 && track.h[i] > h - 0.5 && track.h[i] < h + 0.9) return false;
  }
  return true;
}

/** Planks and hand rail beside the lift, with a lamp now and then. */
function walk(brush, track, from, to, side, c, lamps) {
  const lift = track.lift;
  const rail = [];
  /* A beam under each side of the planks, so that they lie on something, also from close by. */
  const beams = [[], []];
  const flush = () => {
    if (rail.length > 1) brush.rod(rail.splice(0), 0.012, c.trim, c.trimInk);
    rail.length = 0;
    for (const beam of beams) {
      if (beam.length > 1) brush.rod(beam.splice(0), 0.016, c.deckDark);
      beam.length = 0;
    }
  };
  const step = 0.16;
  for (let k = Math.ceil((from - lift.from) / step); lift.from + k * step < Math.min(to, lift.to); k++) {
    const s = lift.from + k * step;
    const f = frameAt(track, s);
    const out = (w, up = 0) => add([f.p[0], f.p[1] + up, f.p[2]], f.flat, w * side);
    if (!walkable(track, s, out(WALK_TO))) {
      flush();
      continue;
    }
    const next = (w) => add(out(w, -0.015), [f.along[0], 0, f.along[2]], step * 0.72);
    brush.face(out(WALK_FROM, -0.015), out(WALK_TO, -0.015), next(WALK_TO), next(WALK_FROM), c.deck);
    [WALK_FROM, WALK_TO].forEach((w, i) => beams[i].push(out(w, -0.035)));
    rail.push(out(WALK_TO, 0.3));
    if (k % 4 === 0) {
      brush.rod([out(WALK_TO), out(WALK_TO, 0.3)], 0.012, c.post, c.postInk);
      // the walk hangs on the spine by an arm
      brush.rod([add(f.p, f.up, -SPINE_UNDER), out(WALK_TO, -0.05)], 0.014, c.post, c.postInk);
    }
    if (k % Math.round(LAMP_EVERY / step) === 2) {
      const bulb = out(WALK_TO, 0.38);
      brush.rod([out(WALK_TO), add(bulb, [0, -0.035, 0])], 0.012, c.post, c.postInk);
      brush.rod([add(bulb, [0, 0.035, 0]), add(bulb, [0, -0.035, 0])], 0.035, '#ffd84d', c.trimInk);
      lamps.push(bulb);
    }
  }
  // the rail and the beams of this piece go on to where those of the next begin
  if (rail.length && to < lift.to) {
    const f = frameAt(track, Math.min(lift.to, lift.from + Math.ceil((to - lift.from) / step) * step));
    rail.push(add([f.p[0], f.p[1] + 0.3, f.p[2]], f.flat, WALK_TO * side));
    [WALK_FROM, WALK_TO].forEach((w, i) => beams[i].push(add([f.p[0], f.p[1] - 0.035, f.p[2]], f.flat, w * side)));
  }
  flush();
}

/** Two flags where the lift is at its highest. */
function flags(brush, track, c) {
  const f = frameAt(track, track.lift.to);
  for (const side of [1, -1]) {
    const foot = add(add(f.p, f.flat, FLAG_OUT * side), [0, -0.12, 0]);
    const head = add(foot, [0, 0.82, 0]);
    brush.rod([add(f.p, f.up, -SPINE_UNDER), foot], 0.022, c.post, c.postInk);
    brush.rod([foot, head], 0.014, c.post, c.postInk);
    const hue = side > 0 ? c.flag : c.trim;
    const low = add(head, [0, -0.22, 0]);
    const tip = add(add(head, [0, -0.11, 0]), [f.along[0], 0, f.along[2]], -0.34);
    brush.face(head, head, tip, low, hue, [0.2, 1, 0.3]);
  }
}

/** The ties: from the spine to the inner side of both rails. */
function ties(brush, track, from, to, c) {
  for (let k = Math.ceil(from / TIE_EVERY - 1e-6); k * TIE_EVERY < to - 1e-6; k++) {
    const f = frameAt(track, k * TIE_EVERY);
    const low = add(f.p, f.up, -SPINE_UNDER);
    for (const side of [1, -1]) brush.rod([low, add(add(f.p, f.right, (GAUGE - 0.02) * side), f.up, -0.012)], 0.016, c.spine, c.spineInk);
  }
}

/** What lies between the rails: the chain of the lift, and the fins of the brakes. */
function between(brush, track, from, to, c) {
  const along = (start, end, every, draw) => {
    for (let k = Math.ceil((Math.max(from, start) - start) / every - 1e-6); start + k * every < Math.min(to, end) - 1e-6; k++) {
      draw(frameAt(track, start + k * every));
    }
  };
  const chain = [];
  along(track.lift.from, track.lift.to, CHAIN, (f) => {
    const p = add(f.p, f.up, -0.02);
    brush.rod([p, add(p, f.along, CHAIN * 0.55)], 0.02, c.ironInk);
    chain.push(p, add(p, f.along, CHAIN * 0.55));
  });
  // a thin line through the links, or from a seat they were a row of black blocks in the air
  if (chain.length) brush.rod(chain, 0.007, c.ironInk);
  along(track.brakes.from + 0.1, track.brakes.to, FIN, (f) => {
    const corner = (a, u) => add(add(f.p, f.along, a), f.up, u);
    brush.face(corner(-0.1, -0.06), corner(0.1, -0.06), corner(0.07, 0.05), corner(-0.07, 0.05), c.trim, [f.flat[0], 0.4, f.flat[2]]);
    brush.rod([corner(-0.07, 0.05), corner(0.07, 0.05)], 0.008, c.trimInk);
  });
}

/** Half the width of that board, tiles: it stands out past the rails, so that it shows from outside the bend too. */
const BOARD = 0.22;

/** A board under the rails of an overbanked turn, in one colour with a quiet edge: it shows how far the track leans. */
function board(brush, track, from, to, c) {
  for (const piece of track.pieces ?? []) {
    if (piece.kind !== 'overbank') continue;
    const [a, b] = [Math.max(from, piece.from * track.step), Math.min(to, piece.to * track.step)];
    for (let s = a; s < b - 1e-6; s += 0.25) {
      const [f, g] = [frameAt(track, s), frameAt(track, Math.min(b, s + 0.25))];
      // under the floor of the cars
      const corner = (at, side) => add(add(at.p, at.right, side), at.up, -0.095);
      // lit as flat ground, however it leans: turned from the sun a yellow board goes a muddy brown
      brush.face(corner(f, -BOARD), corner(f, BOARD), corner(g, BOARD), corner(g, -BOARD), c.trim, [0, 1, 0]);
      for (const side of [-BOARD, BOARD]) brush.rod([corner(f, side), corner(g, side)], 0.008, c.trimInk);
    }
  }
}

/** The pieces whose rails are seen from every side, also from the sides where a flat ribbon is only its edge. */
const OVER = new Set(['loop', 'lean', 'serpent', 'overbank', 'curls', 'corkscrew', 'roll', 'helix']);

/** Whether such a piece lies between `from` and `to`, tiles. */
const turnsOver = (track, from, to) => (track.pieces ?? []).some((one) => OVER.has(one.kind) && one.from * track.step < to && one.to * track.step > from);

/**
 * Everything of a track, piece by piece, so that the park goes on while a new one is made: after each piece the
 * triangles so far can be drawn.
 * @param {import('../../contracts.js').Track} track
 * @param {ReturnType<typeof import('../../core/coaster/index.js').supportsOf>} posts
 * @param {ReturnType<typeof import('./colours.js').coloursOf>} c
 * @param {{ bare?: boolean, clear?: (x: number, y: number, height: number) => boolean }} [how] `bare`: rails, ties and
 * spine only, as for a track that is not built yet; `clear`: is there room for a brace at this place
 * @yields {{ tris: ReturnType<typeof createTris>, ends: number[], lamps: { x: number, h: number, y: number, s: number }[] }}
 * `tris`: for `Painter.lines`; `ends`: how many of its numbers make the first pieces; `lamps`: their places, each
 * with how far along the track it hangs
 */
export function* laying(track, posts, c, { bare = false, clear = () => true } = {}) {
  const tris = createTris();
  const brush = createBrush(tris);
  const side = outerSide(track);
  const ends = [];
  const lamps = /** @type {{ x: number, h: number, y: number, s: number, size?: number }[]} */ (bare ? [] : lightsOf(track));
  const pieces = Math.ceil(track.length / PIECE);
  for (let i = 0; i < pieces; i++) {
    const [from, to] = [i * PIECE, Math.min(track.length, (i + 1) * PIECE)];
    if (!bare) {
      // the station stands on its own posts
      for (let k = 0; k < posts.length; k++) {
        const post = posts[k];
        if (post.s < from || post.s >= to || post.s <= track.lift.from || buried(track, post.s)) continue;
        support(brush, post, c);
        if (k && posts[k - 1].s > track.lift.from) braces(brush, track, posts[k - 1], post, c, clear);
      }
      const own = [];
      walk(brush, track, from, to, side, c, own);
      lamps.push(...own.map(([x, h, y]) => ({ x, h, y, s: from })));
    }
    ties(brush, track, from, to, c);
    board(brush, track, from, to, c);
    mounds(brush, track, from, to, c.land);
    moonArm(brush, track, from, to);
    const corners = cornersOf(track, from, to);
    const round = turnsOver(track, from, to);
    brush.rod(corners.map((f) => add(f.p, f.up, -SPINE_UNDER)), SPINE_HALF, c.spine, c.spineInk, undefined, round);
    if (!bare) between(brush, track, from, to, c);
    for (const side2 of [-1, 1]) brush.rod(corners.map((f) => add(f.p, f.right, GAUGE * side2)), RAIL_HALF, c.rail, c.railInk, undefined, round);
    if (!bare && from <= track.lift.to && track.lift.to < to) flags(brush, track, c);
    ends.push(tris.count * 36);
    yield { tris, ends, lamps };
  }
  return { tris, ends, lamps };
}
