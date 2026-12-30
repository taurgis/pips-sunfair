/**
 * @file Changing the pieces of a coaster that is there (docs/loops.md): larger or smaller, another one in its place, or
 * none. The line on the ground stays; the heights are laid anew by the rules that the track was planned with.
 */
import { faultsSteps } from './check.js';
import { heightsFor } from './heights.js';
import { fitsPark } from './fits.js';
import { firstDrop, levelsOf, placed, topOf } from './marks.js';
import { SHAPES, besideOf, dipped, dipsOf, drySplash, pondNear, restored, shapeOf, spotsFor } from './splash.js';
import { length } from './maths.js';
import { pieceFaults } from './pieced.js';
import { curvature } from './ride.js';
import { PIECES, fitting, footOf, packPiece, readPiece } from './pieces.js';
import { CEILING, LEVEL_IN, STEP, TOP_MIN } from './rules.js';
import { keptOf, sortOf } from './sorts.js';
import { readSteps } from './track.js';

/**
 * What a tap makes of a hill, and of each piece in turn; after the last the way is plain again. A tap on a corkscrew gives
 * loopings in a row, for one who meant those with a row of e's. The roll is not offered: from the side a child looks from it
 * is a plain hill, with no turning over to be seen. The splash comes first: only where there is water by the hill.
 */
const NEXT = ['splash', 'loop', 'lean', 'serpent', 'corkscrew', 'curls', 'helix', 'hops', 'drop', 'overbank', 'tunnel'];
/** Those that grow by one more of the same, and how far a finger goes for it, in tiles. */
const MORE = { curls: 1.5, corkscrew: 1.5, helix: 1.5, hops: 1.2, tunnel: 1.2 };
/** Pulled so much lower than its smallest, a piece is gone. */
const GONE = 0.7;
/** So much less is tried each time that a pull does not fit, in tiles. */
const LESS = 0.25;
const STAY = 5; // what a tile of moving costs a piece that is there already
const TRIES = 4; // places by the water that are tried for a splash

const topIn = (points) => Math.ceil(Math.max(...points.filter((_, i) => i % 3 === 2)) / 4) / 4;

/** `piece` pulled up or down by `by` tiles; null when that takes it away. */
function resized(piece, by) {
  const { least, counts } = PIECES[piece.kind];
  const each = MORE[piece.kind];
  if (each) {
    const count = piece.count + Math.round(by / each);
    return count < counts[0] ? null : fitting({ ...piece, count });
  }
  const size = piece.size + by;
  return size < least - GONE ? null : fitting({ ...piece, size });
}

const piecesOf = (data) => (data.pieces ?? []).map(readPiece).filter((one) => one !== null);

/** Not a splash whose water has gone: its rails are laid as any others again when something else changes. */
const stillWet = (one, way, field) => one.kind !== 'splash' || !drySplash(way, one.at, field, shapeOf(one));

/**
 * The track with a splash near `near` tiles along it, or at the best place when `near` is null. `others`: its pieces,
 * none of them a splash. Null when no water, or no place by it, will do.
 * @yields {void}
 */
function* withSplash(data, track, others, near, field) {
  const way = track.base ?? track;
  const taken = others.map((one) => [one.at, one.at + (one.kind === 'plunge' ? firstDrop(track.top) : footOf(one))]);
  // the long one where it goes, else the short one
  for (const count of sortOf(data).splashes) {
    const shape = shapeOf({ count });
    const to = way.length - LEVEL_IN - shape.long - besideOf(shape);
    // the glide of a boat begins where the first drop has come down, or later
    const from = track.lift.to + besideOf(shape) + (data.sort ? firstDrop(track.top) - 0.5 : 0);
    const spots = spotsFor(way, field, { from, to, taken, near, shape });
    const by = spots.filter((spot) => near === null || Math.abs(spot + shape.long / 2 - near) < 9);
    for (const at of by.slice(0, TRIES)) {
      const one = fitting({ kind: 'splash', at, size: 0, count, side: 1 });
      const made = yield* refitSteps(data, { pieces: [...others, one].sort((a, b) => a.at - b.at) }, field);
      // never at the cost of a piece that the child drew
      if (made && made.track.pieces?.length === others.length + 1) return made;
    }
  }
  return null;
}

/**
 * The track of a new line with a splash where it goes over water, or the same when there is no room for one.
 * @param {import('../../contracts.js').Track} track
 * @yields {void}
 */
export function* splashed(track, field) {
  const pieces = piecesOf(track.data);
  if (pieces.some((one) => one.kind === 'splash')) return track;
  return (yield* withSplash(track.data, track, pieces, null, field))?.track ?? track;
}

/**
 * The track with other pieces, a higher or lower lift, or a pulled hill; null when the rules do not let it.
 * @param {import('./track.js').Saved} data
 * @param {{ pieces: any[], top?: number, pulls?: number[] }} how
 * @param {ReturnType<import('./field.js').makeField>} field of the park without this coaster
 * @returns {Generator<void, { points: number[], track: import('../../contracts.js').Track }|null>}
 * @yields {void}
 */
export function* refitSteps(data, { pieces, top = 0, pulls = [] }, field) {
  const kept = keptOf(data);
  field.lay(sortOf(data), kept.shed ?? 0);
  const plain = yield* readSteps(data.sort ? { points: data.points, ...kept } : data.points);
  field.setHome(plain.station);
  const { x, y } = plain;
  const before = topIn(data.points);
  const wanted = Math.max(top || Math.max(before, TOP_MIN), topOf(pieces));
  if (wanted > CEILING) return null;
  const asked = pieces.map((one) => ({ ...one, share: (one.at + (one.kind === 'plunge' ? 1 : footOf(one) / 2)) / (x.length * STEP) }));
  const laid = placed(asked, { xs: [...x], ys: [...y] }, 0, wanted, field, STAY);
  if (!laid) return null;
  const levels = levelsOf(laid.pieces, field.sort);
  const after = yield* heightsFor(x, y, wanted, field, pulls, levels);
  if (typeof after === 'string') return null;
  const old = yield* heightsFor(x, y, before, field, [], levelsOf(piecesOf(data), field.sort));
  const apart = plain.length / (data.points.length / 3);
  const at = (row, s) => row[Math.round(s / plain.step) % row.length];
  const inLevel = (s) => levels.some(({ from, to }) => s > from - 1 && s < to + 1);
  // splashes that are not where they were: there the heights come back
  const stay = new Set(laid.pieces.map(packPiece));
  const gone = piecesOf(data).filter((one) => !stay.has(packPiece(one)));
  // hills that were pulled before stay so where nothing changes; where that does not go, everything is laid anew
  for (const keeps of typeof old === 'string' ? [false] : [true, false]) {
    const level = data.points.map((value, i) => {
      if (i % 3 !== 2) return value;
      const s = (i - 2) / 3 * apart;
      return keeps && !inLevel(s) ? value + Math.round((at(after, s) - at(old, s)) * 16) : Math.round(at(after, s) * 16);
    });
    const back = restored(level, gone, apart, (s) => at(after, s));
    const points = dipped(back, laid.pieces, apart, { from: plain.lift.to, to: plain.length - LEVEL_IN });
    const next = { points, pieces: laid.pieces.map(packPiece), ...kept };
    const made = yield* readSteps(next.pieces.length || next.sort ? next : points);
    const base = made.base ?? made;
    const faults = (yield* faultsSteps(base, field, { dips: dipsOf(laid.pieces) })).filter((fault) => !next.pieces.length || fault !== 'supports');
    if (faults.length || (made.pieces && (yield* pieceFaults(made, field)).length)) continue;
    const track = { ...made, data: { ...made.data, low: [...made.data.low] } };
    if (fitsPark(track, plain.station, field.site)) return { points, track };
  }
  return null;
}


/**
 * A hill or a piece pulled by `by` tiles, on a track with pieces.
 * @yields {void}
 */
export function* pullPieces(data, hill, by, field) {
  const track = yield* readSteps(data);
  const held = track.hills[hill];
  if (!held) return null;
  const all = piecesOf(data);
  const mine = held.piece === undefined ? null : all[held.piece];
  const pieces = all.filter((one) => one === mine || stillWet(one, track.base ?? track, field));
  const top = topIn(data.points);
  if (held.piece === undefined) {
    const wanted = hill === 0 || by > 0 ? Math.min(CEILING, top + by) : top;
    const later = track.hills.slice(0, hill + 1).filter((one) => one.piece === undefined).length - 1;
    const pulls = [];
    if (hill) pulls[later] = by;
    const made = yield* refitSteps(data, { pieces, top: Math.max(TOP_MIN, wanted), pulls }, field);
    return made && Math.abs(made.track.top - track.top) + Math.abs(by) * (hill ? 1 : 0) > 0.12 ? made : null;
  }
  let last = packPiece(mine);
  // Pulled further than it goes, it stays at the largest or smallest that fits: what was lit is what comes.
  for (let far = by; far * by > 0; far -= Math.sign(by) * LESS) {
    const next = resized(mine, far);
    if (next && packPiece(next) === last) continue;
    last = next ? packPiece(next) : '';
    const made = yield* refitSteps(data, { pieces: pieces.flatMap((one) => (one !== mine ? [one] : next ? [next] : [])) }, field);
    if (made) return made;
  }
  return null;
}

/** How far, in radians, the way has to turn under an overbanked turn, and how tight it may be at most: 1 / tiles round. */
const BENT = 0.9;
const TIGHT = 1 / 3;

/**
 * The best bend near `middle` for `long` tiles: [tiles along of its middle, radians turned], and nothing turned where
 * none will do. Of the bends that will, the board shows best on one that is seen face on from where the park is first
 * looked at.
 */
function bendNear({ x, y, step }, middle, long) {
  const bends = curvature(x, y);
  const at = (i) => ((i % x.length) + x.length) % x.length;
  let best = [middle, 0];
  let most = 0;
  for (const off of [0, -2, 2, -4, 4, -6, 6]) {
    const from = Math.floor((middle + off - long / 2) / step);
    let turned = 0;
    let tight = 0;
    for (let i = from; i < from + long / step; i++) {
      turned += bends[at(i)] * step;
      tight = Math.max(tight, Math.abs(bends[at(i)]));
    }
    const half = Math.floor((middle + off) / step);
    const [ax, ay] = [x[at(half + 2)] - x[at(half - 2)], y[at(half + 2)] - y[at(half - 2)]];
    // 1 where the way there runs level across the screen
    const facing = Math.abs(ax - ay) / (Math.SQRT2 * length(ax, ay) || 1);
    const worth = Math.abs(turned) * (0.3 + facing);
    if (tight <= TIGHT && Math.abs(turned) >= BENT && worth > most * 1.1) {
      best = [middle + off, turned];
      most = worth;
    }
  }
  return best;
}

/**
 * Another piece in the place of a hill or a piece: the next in the row that fits there.
 * @yields {void}
 */
export function* nextPiece(data, hill, field) {
  const track = yield* readSteps(data);
  const held = track.hills[hill];
  if (!held) return null;
  const pieces = piecesOf(data);
  const now = held.piece === undefined ? null : pieces[held.piece];
  const others = pieces.filter((one) => one !== now && stillWet(one, track.base ?? track, field));
  if (hill === 0 || now?.kind === 'plunge') {
    const steep = pieces.find((one) => one.kind === 'plunge');
    const next = steep ? pieces.filter((one) => one !== steep) : [fitting({ kind: 'plunge', at: track.lift.to, size: 0, count: 1, side: 1 }), ...pieces];
    return yield* refitSteps(data, { pieces: next }, field);
  }
  // where it is on the plain way
  const middle = now ? now.at + footOf(now) / 2 : placeOn(track, held);
  let missed = false;
  const row = NEXT.filter((kind) => !sortOf(data).not[kind]);
  for (let k = now ? row.indexOf(now.kind) + 1 : 0; k <= row.length; k++) {
    if (k === row.length) {
      const plain = now ? yield* refitSteps(data, { pieces: others }, field) : null;
      return plain && missed ? { ...plain, missed: /** @type {const} */ ('tunnel') } : plain;
    }
    const kind = /** @type {import('./pieces.js').PieceKind} */ (row[k]);
    if (kind === 'splash') {
      const by = !others.some((one) => one.kind === 'splash') && pondNear(field, held.x, held.y);
      const made = by ? yield* withSplash(data, track, others, middle, field) : null;
      if (made) return made;
      continue;
    }
    const { usual, counts } = PIECES[kind];
    // as many as there were, where the next piece comes in a row too
    const mine = now?.side ?? 1;
    const counted = new Set([Math.min(now && now.count > 1 ? now.count : 2, counts[1]), Math.min(2, counts[1]), counts[0]]);
    // a leaning looping leans the other way, and a sea serpent swings to the other side, where one side has no room
    for (const [count, side] of [...counted].flatMap((n) => (kind === 'lean' || kind === 'serpent' ? [[n, mine], [n, -mine]] : [[n, mine]]))) {
      let one = fitting({ kind, at: 0, size: usual, count, side: /** @type {1|-1} */ (side) });
      let centre = middle;
      if (kind === 'overbank') {
        // only where the way bends, and leaning into the bend
        const [where, turned] = bendNear(track.base ?? track, middle, footOf(one));
        if (Math.abs(turned) < BENT) break;
        [one, centre] = [fitting({ kind, at: 0, size: usual, count, side: turned > 0 ? 1 : -1 }), where];
      }
      const at = Math.max(0, centre - footOf(one) / 2);
      const made = yield* refitSteps(data, { pieces: [...others, { ...one, at }].sort((a, b) => a.at - b.at) }, field);
      if (made) return made;
    }
    missed ||= kind === 'tunnel';
  }
  return null;
}

/** Tiles along the plain way to a hill of a track that may have pieces before it. */
function placeOn(track, { x, y }) {
  const { base = track } = track;
  let best = 0;
  let near = Infinity;
  for (let i = Math.ceil(track.lift.to / base.step); i < base.n; i++) {
    const far = (base.x[i] - x) * (base.x[i] - x) + (base.y[i] - y) * (base.y[i] - y);
    if (far < near) [near, best] = [far, i];
  }
  return best * base.step;
}
