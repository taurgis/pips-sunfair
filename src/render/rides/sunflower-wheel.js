/**
 * @file The sunflower wheel (docs/rides/sunflower-wheel.md): where the wheel, its six gondolas and its riders are at
 * a moment. Pure numbers, which the models in art/models/rides/ read too, so that the pictures and the movement
 * cannot drift apart. Places are as in ./form.js: tiles from the middle of the ride, x to the right and down on the
 * screen, y to the left and down. The wheel turns in the plane of x and the height; y is its depth.
 *
 * Seen from the front it turns clockwise: over the top to the right. An angle is in turns from the lowest point,
 * the way the wheel goes, so a pivot stands at x = -R sin, height = AXLE - R cos.
 */
import { RIDES } from '../../shared/catalog/rides/index.js';
import { friendPart, GET_OFF, GET_ON, livePart, lotOf, partList, rideShow, soft, speedOf, turn01 } from './form.js';

const TAU = Math.PI * 2;
const spec = RIDES['sunflower-wheel'];

/** The height of the axle, how far the pivots are from it, and the depth at which the whole wheel stands. */
export const AXLE = 2.9;
export const R = 1.6;
export const Y = -0.35;
/**
 * A gondola: from its pivot down to its floor, and half its width and depth at the rim. Seen from above it is a
 * square with round corners (`square`, the power of that curve), so that two fit in it. `foot`: how much narrower
 * it is at the floor.
 */
export const DROP = 1.1;
export const BOWL = Object.freeze({ x: 0.56, y: 0.35, height: 0.29, foot: 0.96, square: 4 });
/** The roof, a dome: from the floor to its edge, and how high it rises from there. */
export const ROOF = Object.freeze({ eaves: 0.87, rise: 0.19 });
/**
 * Both ends of a gondola are a little door: in at the right, out at the left. `END` is where a door begins and
 * ends, in radians round from the front.
 */
export const END = 0.8;
/** How far a door swings open, in radians. */
export const SWUNG = 1.7;
/** How long the little doors take to swing shut or open, in seconds. */
export const DOOR_SECONDS = 1.2;

const squared = (v) => Math.sign(v) * Math.abs(v) ** (2 / BOWL.square);
/**
 * A point on the rim of a gondola, x and y from its middle: `a` radians from the front (+y) towards +x, `k` of the
 * way out from the middle, `inset` tiles back again.
 */
export const rim = (a, k = 1, inset = 0) => [squared(Math.sin(a)) * (BOWL.x * k - inset), squared(Math.cos(a)) * (BOWL.y * k - inset)];
/** Where the door at the right (`side` 1) or left (-1) hangs: on its back edge. x and y from the middle of the gondola. */
export const hinge = (side) => rim(side > 0 ? Math.PI - END : Math.PI + END);
/**
 * A seat is a cushion this high on the floor of the gondola. The rim is low over it, so that every face is free of
 * it, also the mole's: her nose is 0.19 above her seat.
 */
export const CUSHION = 0.12;
/** How far the petals stand above the rim. */
export const PETAL = 0.04;
/** The deck under the wheel: a little below the floor of the lowest gondola, which may swing over it. */
export const DECK = Object.freeze({ height: AXLE - R - DROP - 0.075, x: 1, back: -0.89, front: 0.02, stepEnd: 1.34 });
/** How far in front of and behind the middle of the wheel the two A-shaped supports stand, and their feet. */
export const LEG = Object.freeze({ depth: 0.66, foot: 1.15, top: 0.06, r: 0.085 });
/** Each ring stands this far in front of and behind the middle of the wheel; the gondolas pass between them. */
export const RING = 0.42;
export const GONDOLAS = 6;

/** The seconds of the time in which the wheel moves, and how much of it starts and stops. */
export const SECONDS = (spec.round - GET_ON - GET_OFF) * 0.6;
const UP = 6 / SECONDS;
const DOWN = 7 / SECONDS;
/** Turns in one round: one and a half, about 3 a minute; calm one, at 2. Both end with a gondola at the deck. */
const TURNS = 1.5;
const CALM_TURNS = 1;

/** The boarding order of the positions, so that the weight stays even: the lowest first, then the top. */
export const ORDER = Object.freeze([0, 3, 1, 4, 2, 5]);

/** How far a gondola lags at most, and how long it swings. */
export const SWING = 6 / 360;
const PERIOD = 1.9;
const FADE = 1.6;

/** A swing that begins still, is widest after a third of a swing and has died out after two. */
function wobble(u) {
  if (u <= 0 || u >= 4.5) return 0;
  const onset = Math.min(1, u / 0.4);
  const over = Math.max(0, u - 3.5);
  return Math.sin((u / PERIOD) * TAU) * Math.exp(-u / FADE) * onset * onset * (3 - 2 * onset) * (1 - over * over * (3 - 2 * over));
}
const PEAK = Math.max(...Array.from({ length: 450 }, (_, i) => Math.abs(wobble(i / 100))));

/** How far the wheel has turned, in turns, since the day began. */
export function turned(k, round, calm) {
  const per = calm ? CALM_TURNS : TURNS;
  return (round + (k < 0 ? 0 : soft(k, UP, DOWN))) * per;
}

/**
 * How a gondola hangs, in turns, at angle `a` and `k` of the time: it lags when the wheel starts and stops. At the
 * start it waits until the doors are shut.
 */
export function tilt(a, k, calm) {
  if (calm || k <= 0 || k >= 1) return 0;
  const s = k * SECONDS;
  return (SWING * Math.cos(a * TAU) * (wobble(s - DOOR_SECONDS) - wobble(s - (1 - DOWN) * SECONDS))) / PEAK;
}

/** The pivot of the gondola at angle `a`: x and height. */
export const pivot = (a) => pivotInto([0, 0], a);
function pivotInto(out, a) {
  out[0] = -R * Math.sin(a * TAU);
  out[1] = AXLE - R * Math.cos(a * TAU);
  return out;
}
const hung = [0, 0];

/** Which gondola (its colour) stands at position `p` when round `round` begins. */
export const gondolaAt = (p, round, calm) => (((p - Math.round(round * (calm ? CALM_TURNS : TURNS) * GONDOLAS)) % GONDOLAS) + GONDOLAS) % GONDOLAS;

/** The three colours of the gondolas, as the names of their shapes. */
export const COLOURS = ['a', 'b', 'c'];

/**
 * The two seats of a gondola, from its pivot: x, height, y, turn. They face each other, along the wheel, and a
 * little to the front. Who looks to the left sits turned further, because the park is seen from the front and the
 * right, so that both faces show there. The first to come takes the one on the left, so that the second need
 * not pass them, and gets out first, at the left.
 */
export const SEATS = Object.freeze([
  [-0.24, CUSHION - DROP, 0.04, 0.21],
  [0.24, CUSHION - DROP, -0.04, 0.89],
]);

/** The angle of the position that seat `n` is in, at `k` of round `round`. */
const angleOfSeat = (n, k, round, calm) => ORDER[n >> 1] / GONDOLAS + turned(k, 0, calm);

const at = [0, 0, 0, 0, 0, 0];
function seat(n, k, round, calm) {
  const a = angleOfSeat(n, k, round, calm);
  const lean = tilt(a, k, calm);
  const { 0: px, 1: ph } = pivotInto(hung, a);
  const { 0: dx, 1: dh, 2: dy, 3: turn } = SEATS[n % 2];
  const cos = Math.cos(lean * TAU);
  const sin = Math.sin(lean * TAU);
  at[0] = px + dx * cos - dh * sin;
  at[1] = Y + dy;
  at[2] = ph + dx * sin + dh * cos;
  at[3] = turn;
  // They swing as one piece with their gondola, however they are turned: so much of it nods, and so much leans.
  at[4] = -lean * Math.sin(turn * TAU);
  at[5] = lean * Math.cos(turn * TAU);
  return at;
}

/* ------------------------------------------------------------------ the way on and off */

/** How far to the side of the lowest gondola somebody stands before they step in, or when they are out. */
export const MOUTH = 0.86;

/**
 * The corners of the way from a gate to the door of the lowest gondola: x, y, height. Aslant to the top of the
 * steps and on along the middle of the wheel, between its two rings and its two supports.
 */
function wayTo([gx, gy], side) {
  const s = side === 'in' ? 1 : -1;
  return [
    [gx, gy, 0],
    [s * (DECK.x + 0.22), Y, DECK.height],
    [s * MOUTH, Y, DECK.height],
  ];
}

/** A way along corners, as `walk` in ./form.js. */
function along(points) {
  const lengths = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1], p[2] - points[i][2]));
  const length = lengths.reduce((sum, l) => sum + l, 0);
  return {
    length,
    at(u, out) {
      let far = Math.max(0, Math.min(1, u)) * length;
      let i = 0;
      while (i < lengths.length - 1 && far > lengths[i]) far -= lengths[i++];
      const a = points[i];
      const b = points[i + 1];
      const s = lengths[i] ? Math.min(1, far / lengths[i]) : 1;
      out[0] = a[0] + (b[0] - a[0]) * s;
      out[1] = a[1] + (b[1] - a[1]) * s;
      out[2] = a[2] + (b[2] - a[2]) * s;
      out[3] = (Math.atan2(b[0] - a[0], b[1] - a[1]) / TAU + 1) % 1;
      return out;
    },
  };
}

/**
 * The walk of seat `n`. Into the lowest gondola they step through its open door. A gondola higher up has no
 * stairs: the walk ends at the door, and they are in their seat (the sheet allows that).
 */
function path(side, to, n) {
  const lot = lotOf(spec);
  const points = wayTo(side === 'in' ? lot.door : lot.exit, side);
  const [dx, dh, dy] = SEATS[n % 2];
  const low = ORDER[n >> 1] === 0;
  // Up onto the sill of the door, and in at the height of the cushions, which they may step over.
  const sill = AXLE - R + dh + 0.01;
  if (low) points.push([(side === 'in' ? 1 : -1) * (BOWL.x + 0.12), Y, sill], [dx, Y + dy, AXLE - R + dh]);
  return along(points);
}

/* ------------------------------------------------------------------ the parts that move */

/** How far the doors of the gondola at angle `a` are open, 0 to 1: only those at the deck, while the wheel stands. */
export function door(a, k) {
  const low = Math.min(turn01(a), 1 - turn01(a));
  if (k <= 0 || k >= 1) return low < 1e-6 ? 1 : 0;
  if (low > 0.02) return 0;
  const shut = Math.min(1, (Math.min(k, 1 - k) * SECONDS) / DOOR_SECONDS);
  return 1 - shut * shut * (3 - 2 * shut);
}

/** In the list of parts: the spokes, the flower, the six gondolas by their place at the start, twelve doors, the friend. */
const FIRST_GONDOLA = 2;
const FIRST_DOOR = FIRST_GONDOLA + GONDOLAS;
const FRIEND = FIRST_DOOR + GONDOLAS * 2;
const out = partList(FRIEND + 1);
/** Worked out once: where the two doors hang, and the name of the shape of each door. */
const HINGES = [hinge(1), hinge(-1)];
const DOOR_SHAPES = Object.fromEntries(COLOURS.map((colour) => [colour, [`${colour}r`, `${colour}l`]]));

function parts(k, round, calm) {
  const wheel = turned(k, round, calm) % 1;
  // `roll` goes against the clock and the wheel with it.
  livePart(out[0], 'sunflower-wheel-spokes', 0, Y, AXLE, 0, 0, turn01(-wheel));
  livePart(out[1], 'sunflower-wheel-flower', 0, Y, AXLE, 0, 0, turn01(-wheel));
  for (let p = 0; p < GONDOLAS; p++) {
    const a = p / GONDOLAS + turned(k, 0, calm);
    const lean = tilt(a, k, calm);
    const { 0: x, 1: height } = pivotInto(hung, a);
    const colour = COLOURS[gondolaAt(p, round, calm) % 3];
    livePart(out[FIRST_GONDOLA + p], 'sunflower-wheel-gondola', x, Y, height, 0, 0, turn01(lean), colour);
    const open = door(a, k) * SWUNG;
    const cos = Math.cos(lean * TAU);
    const sin = Math.sin(lean * TAU);
    for (let d = 0; d < 2; d++) {
      const side = d ? -1 : 1;
      const { 0: hx, 1: hy } = HINGES[d];
      // The hinge hangs with the gondola: a door's own point is on it, at the floor.
      const part = out[FIRST_DOOR + p * 2 + d];
      livePart(part, 'sunflower-wheel-door', x + hx * cos + DROP * sin, Y + hy, height + hx * sin - DROP * cos,
        turn01((side * open) / TAU), 0, turn01(lean), DOOR_SHAPES[colour][d]);
      part.on = FIRST_GONDOLA + p;
    }
  }
  friendPart(out[FRIEND], lotOf(spec), k, calm);
  return out;
}

export default rideShow({
  kind: 'sunflower-wheel',
  speed: (k) => speedOf(k, UP, DOWN),
  parts,
  seat,
  on: (n) => FIRST_GONDOLA + ORDER[n >> 1],
  way: { spec, path },
});
