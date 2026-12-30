/**
 * @file The pieces of real coasters that a track can have (docs/loops.md): each a curve of its own that takes the place of
 * a level stretch of the way. In the frame of that stretch: `g` tiles along it, `l` to the side of it (towards (dy, -dx) of
 * its direction), `z` up, and how far the rails roll. The way on the ground may bend under a piece: the piece bends along.
 *
 * Nothing here knows of a park. Where a piece comes is in marks.js, how it gets into a track in weave.js.
 */
import { atan, clamp, cos, radians, sin, TAU } from './maths.js';
import { serpent } from './serpent.js';
import { shapeOf } from './splash.js';
import { corkscrew, leaned, RISE } from './twists.js';

const DS = 0.05; // tiles between two places of a curve
const APART = 0.98; // the two legs of a looping, from middle to middle
const LEAN = radians(35); // a leaning looping
const OVERBANK = radians(100); // how far an overbanked turn leans at its top
const BETWEEN = 0.3; // tiles of level way from one curl to the next
const HEART = 0.3; // the middle of who rides, over the rail: a roll goes round it
const TURN_DOWN = 1.55; // tiles that a helix goes down in a round, so that heads stay clear of the rails above
export const HELIX = 2.35; // its radius

/**
 * The sizes that a piece may have (its height in tiles), how many times it may be repeated, and `over` when it goes upside down.
 * `give`: how much higher than the top of the piece the lift has to be, so that a train goes through at a good speed.
 */
export const PIECES = Object.freeze({
  loop: { least: 2.5, usual: 3.2, most: 4.4, counts: [1, 1], give: 1, over: true },
  lean: { least: 2.5, usual: 3.2, most: 4.4, counts: [1, 1], give: 1, over: true },
  serpent: { least: 2.8, usual: 3.2, most: 3.8, counts: [1, 1], give: 1, over: true },
  curls: { least: 2.3, usual: 2.6, most: 3.2, counts: [1, 3], give: 1.2, over: true },
  corkscrew: { least: 1.8, usual: 2.2, most: 2.6, counts: [1, 3], give: 1.2, over: true },
  roll: { least: 1.4, usual: 1.9, most: 2.6, counts: [1, 1], give: 1, over: true },
  helix: { least: 1.55, usual: 1.55, most: 1.55, counts: [1, 3], give: 0.8, over: false },
  hops: { least: 1.1, usual: 1.4, most: 2, counts: [2, 4], give: 0.8, over: false },
  hill: { least: 1, usual: 2, most: 5, counts: [1, 1], give: 0.7, over: false },
  overbank: { least: 0.8, usual: 1.4, most: 2, counts: [1, 1], give: 0.7, over: false },
  drop: { least: 4.25, usual: 4.5, most: 5.5, counts: [1, 1], give: 0.6, over: false },
  plunge: { least: 0, usual: 0, most: 0, counts: [1, 1], give: 0, over: false },
  tunnel: { least: 0, usual: 0, most: 0, counts: [1, 3], give: 0, over: false },
  splash: { least: 0, usual: 0, most: 0, counts: [1, 3], give: 0, over: false },
});

/** @typedef {keyof typeof PIECES} PieceKind */
/** @typedef {{ kind: PieceKind, at: number, size: number, count: number, side: 1|-1 }} Piece `at`: tiles along the way */
/** @typedef {{ g: number, l: number, z: number, roll: number, loop: number|null }} Spot `loop`: how far round it is, only in a looping */

const smooth = (t) => {
  const u = clamp(t, 0, 1);
  return u * u * u * (u * (u * 6 - 15) + 10);
};
/** @returns {Spot} */
const spot = (g, l, z, roll = 0, loop = null) => ({ g, l, z, roll, loop });

/** A curve in the upright plane from a list of slopes: bends `[radians, radius]` and straights `[tiles]`. */
function slopes(list) {
  const pitch = [];
  let now = 0;
  for (const part of list) {
    if (part.length === 1) for (let s = 0; s < part[0] - DS / 2; s += DS) pitch.push(now);
    else {
      const [by, radius] = part;
      const steps = Math.max(1, Math.floor(Math.abs(by) * radius / DS));
      for (let k = 0; k < steps; k++) pitch.push(now + by * (k + 0.5) / steps);
      now += by;
    }
  }
  // a bend that begins at once is felt as a knock: the slope is evened out over a little of the way
  const soft = pitch.map((_, i) => {
    let sum = 0;
    for (let d = -7; d <= 7; d++) sum += pitch[clamp(i + d, 0, pitch.length - 1)];
    return sum / 15;
  });
  let g = 0;
  let z = 0;
  const out = [spot(0, 0, 0)];
  for (const p of soft) {
    g += cos(p) * DS;
    z += sin(p) * DS;
    out.push(spot(g, 0, z));
  }
  return out;
}

/** The steepest slope up to `most` with which a bend of `r` below and one of `q` above fit within a height, and the straight. */
function slopeFor(high, most, r, q) {
  let a = most;
  while (a > 0.1 && (r + q) * (1 - cos(a)) > high) a -= 0.02;
  return { a, long: Math.max(0, (high - (r + q) * (1 - cos(a))) / sin(a)) };
}

/** Brings the end of a curve that has to come back to its height there, over all of it. */
function levelled(curve, wanted) {
  const last = curve[curve.length - 1];
  const off = wanted - last.z;
  return curve.map((p, i) => ({ ...p, z: p.z + off * smooth(i / (curve.length - 1)) }));
}

/** An egg in the upright plane, wide below and narrow above, `high` high: where each of its places is, along and up. */
function egg(high, wide) {
  const steps = 240;
  // how sharp it bends, round it: least where the train is fastest
  const bend = (a) => wide + (1 - wide) * (1 - cos(a)) / 2;
  const plain = [[0, 0]];
  for (let k = 0; k < steps; k++) {
    const a = TAU * (k + 0.5) / steps;
    const long = TAU / steps / bend(a);
    const [g, z] = plain[plain.length - 1];
    plain.push([g + cos(a) * long, z + sin(a) * long]);
  }
  const k = high / plain[steps / 2][1];
  return plain.map(([g, z]) => [g * k, z * k]);
}

/**
 * Loopings in a row. The way moves over to one side before them, a little further in each, and back after them, so that the
 * train passes itself; `loop` goes on round from one to the next.
 */
function loops(high, count, side, round = 0.26) {
  const shape = egg(high, round);
  const wide = APART * count;
  const out = [];
  for (let s = 0; s < side; s += DS) out.push(spot(s, -wide / 2 * smooth(s / side), 0));
  let from = side;
  for (let n = 0; n < count; n++) {
    if (n) {
      for (let s = DS; s < BETWEEN - DS / 2; s += DS) out.push(spot(from + s, wide * (n / count - 0.5), 0, 0, TAU * n));
      from += BETWEEN;
    }
    shape.forEach(([g, z], i) => {
      const t = i / (shape.length - 1);
      out.push(spot(from + g, wide * ((n + smooth(t)) / count - 0.5), z, 0, TAU * (n + t)));
    });
    from += shape[shape.length - 1][0];
  }
  for (let s = DS; s <= side + DS / 2; s += DS) out.push(spot(from + s, wide / 2 * (1 - smooth(s / side)), 0));
  return out;
}

/** A hill: up at one slope, over the top, and down at another. */
function hill(high, up, down, top, foot) {
  const a = slopeFor(high, up, foot, top);
  const b = slopeFor(high, down, foot, top * 0.8);
  const list = [[a.a, foot], [a.long], [-a.a, top], [-b.a, top * 0.8], [b.long], [b.a, foot]];
  const curve = slopes(list);
  return levelled(curve, 0);
}

function chained(...curves) {
  const out = [];
  for (const curve of curves) {
    const last = out[out.length - 1] ?? spot(0, 0, 0);
    const first = curve[0];
    for (const p of out.length ? curve.slice(1) : curve) out.push({ ...p, g: p.g - first.g + last.g, l: p.l - first.l + last.l, z: p.z - first.z + last.z });
  }
  return out;
}

/** A bend that rises and leans over until the rails are past upright: laid only where the way bends, leaning into it. */
function overbank(high, side) {
  const long = 7.5;
  const steps = Math.floor(long / DS);
  return Array.from({ length: steps + 1 }, (_, k) => {
    const t = k / steps;
    // it climbs over half its length, gently, and is over on its side a little sooner
    return spot(long * t, 0, high * smooth(Math.min(t, 1 - t) * 2), side * OVERBANK * smooth(Math.min(t, 1 - t) * 2.4));
  });
}

/** Over a hill, and once round about the middle of who rides. */
function roll(high) {
  const over = hill(high - HEART, radians(34), radians(34), 1.7, 2);
  const last = over.length - 1;
  return over.map((p, i) => {
    const a = TAU * smooth((i / last - 0.2) / 0.6);
    return spot(p.g, HEART * sin(a), p.z + HEART * (1 - cos(a)), a);
  });
}

/** Up, and round and round down again. */
function helix(count, lean) {
  const high = TURN_DOWN * count;
  const { a, long } = slopeFor(high, radians(34), 1.8, 1.6);
  const up = slopes([[a, 1.8], [long], [-a, 1.6], [0.5]]);
  const rise = levelled(up, high);
  const steps = Math.floor(TAU * HELIX * count / DS);
  const round = [];
  for (let k = 0; k <= steps; k++) {
    const t = k / steps;
    const at = TAU * count * t;
    const soft = Math.min(1, Math.min(t, 1 - t) * steps * DS / 1.3);
    round.push(spot(HELIX * sin(at), HELIX * (1 - cos(at)), high * (1 - t), -lean * smooth(soft)));
  }
  return chained(rise, round, [spot(0, 0, 0), ...Array.from({ length: 10 }, (_, k) => spot((k + 1) * DS, 0, 0))]);
}

const known = new Map();

/** A level stretch: what stands round it makes it a piece. */
const level = (long) => Array.from({ length: Math.floor(long / DS) + 1 }, (_, k) => spot(k * DS, 0, 0));

/**
 * The curve of a piece from its first place to its last, both on the way at its height (but for `side`: mirrored).
 * @param {PieceKind} kind @param {number} size @param {number} count @param {1|-1} side
 * @returns {Spot[]}
 */
export function curveOf(kind, size, count, side) {
  const key = `${kind} ${size} ${count} ${side}`;
  let curve = known.get(key);
  if (curve) return curve;
  if (kind === 'loop') curve = loops(size, 1, 2.4);
  else if (kind === 'lean') curve = leaned(loops(size, 1, 2.4), LEAN, 2.4);
  else if (kind === 'serpent') curve = serpent(size);
  else if (kind === 'overbank') curve = overbank(size, side);
  else if (kind === 'curls') curve = loops(size, count, 2, 0.42);
  else if (kind === 'corkscrew') curve = corkscrew(size, count);
  else if (kind === 'roll') curve = roll(size);
  else if (kind === 'helix') curve = helix(count, atan(0.72));
  else if (kind === 'tunnel') curve = level(2.5 + 1.5 * count);
  else if (kind === 'splash') curve = level(shapeOf({ count }).long);
  else if (kind === 'hops') curve = chained(...Array.from({ length: count }, (_, k) => hill(size * (1 - 0.1 * k), radians(32), radians(32), 1.3, 1.9)));
  // up at an easy slope and down almost straight: which side the train falls is seen at once
  else if (kind === 'drop') curve = hill(size, radians(32), radians(84), 1.2, 1.9);
  else curve = hill(size, radians(38), radians(40), 1.9, 2);
  if (side < 0) curve = curve.map((p) => ({ ...p, l: -p.l, roll: -p.roll, ...(p.up && { up: [p.up[0], -p.up[1], p.up[2]] }) }));
  if (known.size > 200) known.clear();
  known.set(key, curve);
  return curve;
}

/** The first drop, from the top of the lift down to `low`: much steeper than the way planned it. Absolute heights. */
export function plungeFrom(top, low) {
  const { a, long } = slopeFor(top - low, radians(68), 1.9, 1.05);
  const curve = levelled(slopes([[0.15], [-a, 1.05], [long], [a, 1.9]]), low - top);
  return curve.map((p) => ({ ...p, z: p.z + top }));
}

/** Tiles of the way that a piece takes. */
export const footOf = ({ kind, size, count }) => {
  const curve = curveOf(kind, size, count, 1);
  return curve[curve.length - 1].g;
};

/** The highest that a piece comes over its way. */
export function highOf({ kind, size, count }) {
  if (kind === 'helix') return TURN_DOWN * count;
  if (kind === 'corkscrew') return size + RISE;
  return kind === 'plunge' ? 0 : size;
}

/** A piece within what it may be. @returns {Piece} */
export function fitting({ kind, at, size, count, side }) {
  const { least, most, counts } = PIECES[kind];
  return { kind, at, size: Math.floor(clamp(size, least, most) * 16 + 0.5) / 16, count: clamp(count, counts[0], counts[1]), side };
}

/** As it is saved, and back. Numbers in sixteenths, as the points are. A kind that this version does not know is no piece. */
export const packPiece = ({ kind, at, size, count, side }) => [kind, Math.floor(at * 16 + 0.5), Math.floor(size * 16 + 0.5), count, side].join(' ');
/** @returns {Piece|null} */
export function readPiece(text) {
  const [kind, at, size, count, side] = text.split(' ');
  if (!Object.keys(PIECES).includes(kind)) return null;
  return fitting({ kind, at: Number(at) / 16, size: Number(size) / 16, count: Number(count), side: Number(side) < 0 ? -1 : 1 });
}
