/**
 * @file The rails as they would lie without stops: along the whole line of the finger, over ground that hangs together,
 * a piece at a time so that they never cross themselves. The stops are made in these afterwards.
 */
import { N, TILES } from '../../shared/iso.js';
import { DIR } from './constants.js';
import { crossable, open } from './ground.js';
import { claim } from './leg.js';
import { clipped } from './way.js';
import { fieldOf, route } from './route.js';

/** So much of the line is laid at a time, and so much further is looked, so the rails do not turn into a dead end. */
const PIECE = 20;
const AHEAD = 10;
/**
 * How the line is followed: how dear it is to stray, how far apart are the points that the search is led past, how near
 * to them the rails pass and how far from the line they may ever be. Loosely, when keeping close to the line leads nowhere.
 */
const CLOSE = { hold: 0.3, every: 5, pass: 2.6, near: 2.3, reach: 11 };
const LOOSE = { hold: 0.04, every: 10, pass: 5, near: 5, reach: 16 };
/** From where along the line the rails may start. */
const STARTS = [0, 0.33, 0.66];
/** A loop is joined to one of these tiles of the way, counted from its start, and is at least so long. */
const JOINS = [0, 4, 9, 15];
const SMALLEST = 20;
/** What a loop that closes is worth, in tiles of length. */
const HOME = 25;
/** How far from the line a join may be, in tiles. */
const JOIN = 11;
/** A join is short: a search that looks at more places than this has lost its way. */
const MOST = 8000;

/**
 * Numbers each piece of ground that rails can get about on, straight over a path included.
 * @yields {void}
 * @returns {Generator<void, Int32Array>}
 */
function* pieces(ground) {
  const of = new Int32Array(TILES);
  let count = 0;
  for (let first = 0; first < TILES; first++) {
    if (of[first] || !open(ground, first)) continue;
    of[first] = ++count;
    const todo = [first];
    for (let i = 0; i < todo.length; i++) {
      const at = todo[i];
      for (let dir = 0; dir < 8; dir++) {
        const [dx, dy] = DIR[dir];
        let next = at + dx + dy * N;
        if (dir % 2 && !(open(ground, at + dx) && open(ground, at + dy * N))) continue;
        while (!open(ground, next) && crossable(ground, next, dir)) next += dx + dy * N;
        if (!open(ground, next) || of[next]) continue;
        of[next] = count;
        todo.push(next);
      }
    }
  }
  yield;
  return of;
}

/**
 * The tiles round a point, two each way.
 * @yields {number}
 */
function* round([u, v]) {
  const [x, y] = [Math.floor(u), Math.floor(v)];
  for (let b = -2; b <= 2; b++) {
    for (let a = -2; a <= 2; a++) {
      const tile = (y + b) * N + x + a;
      if (tile >= 0 && tile < TILES) yield tile;
    }
  }
}

const apart = (tile, [u, v]) => {
  const a = (tile % N) + 0.5 - u;
  const b = Math.floor(tile / N) + 0.5 - v;
  return a * a + b * b;
};

/** The tile of piece `main` nearest to a point, or -1. */
function nearest(of, main, point) {
  let best = -1;
  for (const tile of round(point)) if (of[tile] === main && (best < 0 || apart(tile, point) < apart(best, point))) best = tile;
  return best;
}

/** The pieces of ground that most of the line passes, the one with the most first. */
function mainPieces(of, points) {
  const votes = new Map();
  for (const point of points) {
    const seen = new Set();
    for (const tile of round(point)) if (of[tile]) seen.add(of[tile]);
    for (const piece of seen) votes.set(piece, (votes.get(piece) ?? 0) + 1);
  }
  return [...votes.keys()].sort((a, b) => votes.get(b) - votes.get(a) || a - b).slice(0, 3);
}

/** The eight directions, the one the line goes first, and then ever further from it. */
function directions([u, v], [a, b]) {
  let best = 0;
  let most = -1e9;
  for (let dir = 0; dir < 8; dir++) {
    const along = (DIR[dir][0] * (a - u) + DIR[dir][1] * (b - v)) / (dir % 2 ? 1.41421356 : 1);
    if (along > most) {
      most = along;
      best = dir;
    }
  }
  return [0, 1, -1, 2, -2, 3, -3, 4].map((off) => (best + off + 8) % 8);
}

/** How many points of the line have a rail within three tiles. */
function beside(points, way) {
  return points.filter((point) => way.some(([tile]) => apart(tile, point) <= 9)).length;
}

/**
 * Brings the end of the rails back into them near where they began, and gives up what was before that.
 * @param {Uint8Array} ground @param {ReturnType<import('./route.js').searchRoom>} room
 * @param {[number, number][]} way @param {[number, number][]} line the piece of line round the join
 * @yields {void}
 * @returns {Generator<void, [number, number][]|null>} the loop, or null
 */
function* joined(ground, room, way, line) {
  fieldOf(line, room.field, JOIN);
  for (const k of JOINS) {
    if (k >= way.length / 3) break;
    const used = new Uint8Array(TILES);
    const rest = way.slice(k);
    for (let i = 0; i < rest.length; i++) {
      used[rest[i][0]] = 1;
      if (i) for (const corner of clipped(rest[i - 1][0], rest[i][1])) used[corner] ||= 2;
    }
    const [tile, dir] = rest[rest.length - 1];
    const map = { ground, used, end: -1, hold: CLOSE.hold, most: MOST };
    const found = yield* route(map, room, { tile, dir, straight: !open(ground, tile) }, { tile: way[k][0], dir: way[k][1] });
    if (!found) continue;
    const steps = found.slice(1).map(([next, d], i) => /** @type {[number, number, number]} */ ([found[i][0], d, next]));
    const arrive = steps.pop();
    if (claim(used, steps) && clipped(arrive[0], arrive[1]).every((corner) => used[corner] !== 1)) {
      return [...rest, ...found.slice(1, -1)];
    }
  }
  return null;
}

/**
 * The rails from one tile and direction along the line.
 * @param {Uint8Array} ground @param {ReturnType<import('./route.js').searchRoom>} room @param {Int32Array} of
 * @param {number} main @param {[number, number][]} line @param {[number, number]} start tile and direction
 * @param {typeof CLOSE} how
 * @yields {void}
 * @returns {Generator<void, [number, number][]>} each tile with the direction into it
 */
function* follow(ground, room, of, main, line, start, how) {
  const used = new Uint8Array(TILES);
  used[start[0]] = 1;
  const way = [start];
  const map = { ground, used, end: -1, hold: how.hold, pass: how.pass, partial: true };
  for (let k0 = 0; k0 < line.length - 1; k0 += PIECE) {
    const last = k0 + PIECE >= line.length - 1;
    const to = Math.min(line.length - 1, k0 + PIECE);
    const look = Math.min(line.length - 1, to + AHEAD);
    const via = [];
    // Only points where rails can be: one over a path would pull them into every corner beside it.
    for (let k = k0 + how.every; k < look - 3; k += how.every) {
      const at = nearest(of, main, line[k]);
      if (at >= 0 && apart(at, line[k]) < how.near) via.push(line[k]);
    }
    let goal = -1;
    for (let k = look; k > k0 && goal < 0; k--) goal = nearest(of, main, line[k]);
    if (goal < 0) continue;
    const [tile, dir] = way[way.length - 1];
    fieldOf(line.slice(Math.max(0, k0 - 6), look + 1), room.field, how.reach);
    const found = yield* route(map, room, { tile, dir, straight: !open(ground, tile) }, { near: goal, via });
    if (!found) continue;
    let end = found.length - 1;
    // Only as far as this piece of the line goes; the rest is looked at again from there.
    if (!last) for (let k = found.length - 1; k > 0; k--) if (apart(found[k][0], line[to]) < apart(found[end][0], line[to])) end = k;
    // It does not stop on a path, over which it has to go straight on.
    while (end > 0 && !open(ground, found[end][0])) end--;
    for (let k = 1; k <= end; k++) {
      const test = used.slice();
      if (!claim(test, [[found[k - 1][0], found[k][1], found[k][0]]])) break;
      used.set(test);
      way.push(found[k]);
    }
  }
  return way;
}

/**
 * The rails that follow a line of the finger most closely; null when there is no ground for them.
 * @param {Uint8Array} ground with its crossings marked @param {ReturnType<import('./route.js').searchRoom>} room
 * @param {{ points: [number, number][], closed: boolean }} stroke @param {boolean} [loose] further from the line
 * @yields {void}
 * @returns {Generator<void, { way: [number, number][], closed: boolean }|null>}
 */
export function* guide(ground, room, { points, closed }, loose = false) {
  const of = yield* pieces(ground);
  let best = null;
  // Where the finger began may be shut in: then it is tried from further along, or on the ground beside.
  const mains = mainPieces(of, points);
  yield;
  for (const main of mains) {
    for (const share of STARTS) {
      const at = Math.floor(share * points.length);
      const tried = yield* from(ground, room, of, main, points, closed, at, loose ? LOOSE : CLOSE);
      if (tried && (!best || tried.score > best.score)) best = tried;
      if (best && best.score > points.length * 0.7) break;
    }
    if (best && best.way.length >= SMALLEST) break;
  }
  return best && best.way.length > 1 ? { way: best.way, closed: best.home } : null;
}

/**
 * The best rails that start at about place `at` of the line.
 * @param {Uint8Array} ground @param {ReturnType<import('./route.js').searchRoom>} room @param {Int32Array} of
 * @param {number} main @param {[number, number][]} points @param {boolean} loop @param {number} at @param {typeof CLOSE} how
 * @yields {void}
 * @returns {Generator<void, { way: [number, number][], home: boolean, score: number }|null>}
 */
function* from(ground, room, of, main, points, loop, at, how) {
  const first = points.findIndex((point, k) => k >= at && nearest(of, main, point) >= 0);
  if (first < 0) return null;
  // A loop comes back to where it began.
  const line = loop ? [...points.slice(first), ...points.slice(0, first + 1)] : points.slice(first);
  if (line.length < 2) return null;
  const tile = nearest(of, main, line[0]);
  let best = null;
  for (const dir of directions(line[0], line[Math.min(line.length - 1, 4)])) {
    let way = yield* follow(ground, room, of, main, line, [tile, dir], how);
    const ring = loop && way.length > SMALLEST ? yield* joined(ground, room, way, [...line.slice(-20), ...line.slice(0, 20)]) : null;
    if (ring) way = ring;
    // What counts is how much of the line has rails near it, not how long they are.
    const score = beside(points, way) + (ring ? HOME : 0);
    if (!best || score > best.score) best = { way, home: Boolean(ring), score };
    if (best.score > line.length * 0.7 && (best.home || !loop)) break;
  }
  return best;
}
