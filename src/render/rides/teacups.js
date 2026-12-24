/**
 * @file The teacups (docs/rides/teacups.md): a turning floor that carries three cups, a teapot that stands still in
 * the middle, and the way of each rider from the gate into a cup and out again. Everything follows from the numbers
 * of a round, so that the park, the ride along and the model read the same places.
 *
 * Turns are 0 to 1 round. An angle of 0 looks to +y, a quarter to +x, and counts up anticlockwise seen from above.
 */
import { friendPart, livePart, lotOf, onRing, onRingInto, partList, rideShow, soft, speedOf, turn01 } from './form.js';
import teacups from '../../shared/catalog/rides/teacups.js';

const lot = lotOf(teacups);
const TICK = 0.6;

/* ------------------------------------------------------------------ measures, shared with art/models/rides/ */

/** Tiles. Heights are above the ground. */
export const CUPS = Object.freeze({
  floor: 1.38, ring: 1.48, deck: 0.14, out: 0.8,
  saucer: 0.575, saucerTop: 0.21, stepTop: 0.34, sill: 0.48, rim: 0.78, wide: 0.54,
  /** Riders sit this far from the middle of their cup, on a bench at the height of the sill. */
  seat: 0.24, walk: 0.27,
  /** Riders sit turned this far past the middle, as in a pinwheel: so their feet lie beside each other's. */
  askew: 0.04,
  /** The door of a cup: this much of a turn wide. */
  door: 0.13,
  /** The wall of a cup above the bench: [how far from its middle, height], outside; and how thick it is. */
  bowl: Object.freeze([[0.47, 0.48], [0.515, 0.6], [0.54, 0.78]]), thick: 0.03,
  /** The wheel: a flat plate that everybody holds. */
  wheel: 0.085, wheelTop: 0.73,
  /** Under this nothing of the teapot sticks out further than `potWide`, so that no head or ear meets it. */
  potHigh: 1.36, potWide: 0.38,
});

/** Where the three cups stand when the floor stands: front right, back, front left. */
export const POSITIONS = Object.freeze([1 / 6, 1 / 2, 5 / 6]);
/** Which way the door of the cup at each of those places looks then, so that there is a way to it. */
export const DOORS = Object.freeze([2 / 16, 4 / 16, 14 / 16]);

/* ------------------------------------------------------------------ the turning */

/** The floor goes round one time and a third: every cup comes to the next place. */
const FLOOR_TURNS = 4 / 3;
/** A calm round: a third only, to the same places. */
const CALM_TURNS = 1 / 3;
/** A full turn of each cup, in seconds: in a real one the riders decide, so each has its own. */
const PERIOD = [5, 6, 7];
const CALM_PERIOD = [11, 13, 15];
/** The cups start when the floor has started, after this many seconds, and take this long to start and to stop. */
const CUP_FROM = 4;
const CUP_RAMP = 3;
/** Every cup stands still again this many seconds before the floor does. */
const CUP_BY = 1.5;

/** The seconds that a ride moves. */
export const MOVING = (teacups.round - 20) * TICK;
const UP = 4 / MOVING;
const DOWN = 5 / MOVING;

/** Which place cup `c` has before round `round`. */
export const placeOf = (c, round) => (((c + round) % 3) + 3) % 3;

/**
 * How far cup `c` spins on the floor in a round, backwards, so that its door comes to where it is boarded: the most
 * turns of its own length that fit, and then exactly to the door of its next place.
 */
function spinOf(c, round, calm) {
  const from = placeOf(c, round);
  const to = placeOf(c, round + 1);
  const need = turn01(DOORS[from] + (calm ? CALM_TURNS : FLOOR_TURNS) - DOORS[to]);
  const period = (calm ? CALM_PERIOD : PERIOD)[c];
  const fits = (MOVING - CUP_BY - CUP_FROM - CUP_RAMP) / period;
  return need + Math.max(0, Math.floor(fits - need));
}

/** How far the floor went at `k`. */
export const floorTurn = (k, calm = false) => soft(k, UP, DOWN) * (calm ? CALM_TURNS : FLOOR_TURNS);

/** How far cup `c` has spun on the floor at `k`. */
function spun(c, k, round, calm) {
  const spin = spinOf(c, round, calm);
  const length = spin * (calm ? CALM_PERIOD : PERIOD)[c] + CUP_RAMP;
  const s = Math.max(0, Math.min(1, (Math.max(0, k) * MOVING - CUP_FROM) / length));
  /* A short spin is all starting and stopping: the two halves may not overlap. */
  const ramp = Math.min(0.5, CUP_RAMP / length);
  return soft(s, ramp, ramp) * spin;
}

/**
 * Cup `c` at `k` of round `round`: the middle [x, y] and which way its door looks, into `into` or a new list.
 * @returns {number[]}
 */
export function cupAt(c, k, round, calm = false, into = [0, 0, 0]) {
  const from = placeOf(c, round);
  const floor = floorTurn(Math.max(0, k), calm);
  onRingInto(into, POSITIONS[from] + floor, CUPS.out);
  into[2] = turn01(DOORS[from] + floor - spun(c, k, round, calm));
  return into;
}

/* Used again and again: these are asked for in every frame. */
const cup = [0, 0, 0];
const beside = [0, 0];
const sat = [0, 0, 0, 0, 0];

/** How far a rider leans out of the middle of their cup, at the fastest, in turns. */
const LEAN = 0.008;

/** The lean of cup `c` at `k`: as its spin, a full turn in five seconds leans them the most. None when calm. */
export function leanAt(c, k, round, calm = false) {
  if (calm || k <= 0 || k >= 1) return 0;
  const d = 0.001;
  const perSecond = (spun(c, k + d, round, calm) - spun(c, k - d, round, calm)) / (2 * d * MOVING);
  return LEAN * Math.min(1, (perSecond * PERIOD[0]) ** 2);
}

/* ------------------------------------------------------------------ the seats */

/**
 * Rider `n` sits in cup `n % 3`. The first of a cup sits beside the door on one side, the second across from it,
 * the third beside the door on the other side. They get off in the order they got on, so the second comes past the
 * seat of the first, who has left, and nobody ever has to pass somebody who sits.
 */
const SEAT = [1 / 6, 1 / 2, 5 / 6];
export const cupOfSeat = (n) => n % 3;
const slotOfSeat = (n) => Math.floor(n / 3);

/** Where rider `n` sits at `k`: x, y, height, turn, pitch. They face the wheel, a little past it. */
function seatAt(n, k, round, calm) {
  const c = cupOfSeat(n);
  cupAt(c, k, round, calm, cup);
  const a = cup[2] + SEAT[slotOfSeat(n)];
  onRingInto(beside, a, CUPS.seat);
  sat[0] = cup[0] + beside[0];
  sat[1] = cup[1] + beside[1];
  sat[2] = CUPS.sill;
  sat[3] = turn01(a + 0.5 + CUPS.askew);
  /* Leaning out is the nose coming up, so that the back goes out. */
  sat[4] = turn01(-leanAt(c, k, round, calm));
  return sat;
}

/* ------------------------------------------------------------------ the way on and off */

/** The front aisle, between the front cups and the fence, and the side aisle, between the right cup and the fence. */
const FRONT = 1.26;
const SIDE = 1.33;

/** From a gate to the foot of the step of the cup at each place: [x, y] on the way, counted from the gate. */
const AISLE = {
  in: [[], [[SIDE, 0.55], [SIDE, 0.2], [1.12, -0.45]], [[1.05, FRONT], [-1.02, FRONT]]],
  out: [[[-1.05, FRONT], [1.12, FRONT]], [[-1.05, FRONT], [1.12, FRONT], [SIDE, 0.55], [SIDE, 0.2], [1.12, -0.45]], []],
};

/** How high somebody stands on the ground of the ride at [x, y], when the cups stand at their places. */
function groundAt(x, y) {
  for (const at of POSITIONS) {
    const [cx, cy] = onRing(at, CUPS.out);
    if (Math.hypot(x - cx, y - cy) < CUPS.saucer) return CUPS.saucerTop;
  }
  return Math.hypot(x, y) < CUPS.ring ? CUPS.deck : 0;
}

/** A way through points [x, y, height], as `walk` in form.js gives one. */
function pathOf(points) {
  const lengths = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1], p[2] - points[i][2]));
  const length = lengths.reduce((a, b) => a + b, 0);
  return {
    length,
    /** Where somebody is at the share `u` of the way, into `out`: x, y, height and the way they look. */
    at(u, out) {
      let left = Math.max(0, Math.min(1, u)) * length;
      let i = 0;
      while (i < lengths.length - 1 && left > lengths[i]) left -= lengths[i++];
      const a = points[i];
      const b = points[i + 1];
      const s = lengths[i] ? Math.min(1, left / lengths[i]) : 1;
      for (let j = 0; j < 3; j++) out[j] = a[j] + (b[j] - a[j]) * s;
      out[3] = turn01(Math.atan2(b[0] - a[0], b[1] - a[1]) / (Math.PI * 2));
      return out;
    },
  };
}

/** The place whose cup holds [x, y]. */
const spotAt = (x, y) => POSITIONS.findIndex((at) => {
  const [cx, cy] = onRing(at, CUPS.out);
  return Math.hypot(x - cx, y - cy) < CUPS.wide;
});

/**
 * The way of rider `n` from a gate to their seat: along an aisle to the step of their cup, through its door and, for
 * the one across from it, along the bench. The way out is walked from the seat to the gate.
 * @param {'in'|'out'} side @param {number[]} to the seat, when the cup stands where it is boarded
 */
function way(side, to, n) {
  const spot = spotAt(to[0], to[1]);
  const [cx, cy] = onRing(POSITIONS[spot], CUPS.out);
  const door = DOORS[spot];
  const at = (turn, r) => {
    const [x, y] = onRing(turn, r);
    return [cx + x, cy + y];
  };
  /* The one across goes along the bench: in past where the third will sit, out past where the first sat. */
  const past = side === 'in' ? [2 / 3, 5 / 6] : [1 / 3, 1 / 6];
  const order = side === 'in' ? past : [...past].reverse();
  const bench = slotOfSeat(n) === 1 ? order.map((a) => [...at(door + a, CUPS.walk), CUPS.sill]) : [];
  const sill = [...at(door, CUPS.wide - 0.03), CUPS.sill];
  const step = [...at(door, CUPS.wide + 0.07), CUPS.stepTop];
  const gate = side === 'in' ? lot.door : lot.exit;
  const ground = [[gate[0], gate[1]], ...AISLE[side][spot], at(door, CUPS.wide + 0.2)].map(([x, y]) => [x, y, groundAt(x, y)]);
  return pathOf([...ground, step, sill, ...bench, to.slice(0, 3)]);
}

/* ------------------------------------------------------------------ what moves */

/** How high the lid of the teapot sits on its pot. */
const LID = 1.58;

/** Ticks that a door takes to slide open or shut. */
const SLIDE = 1.2 / TICK;
/**
 * How far the doors stand open at `k`, 0 shut to 1 open. They slide shut while the floor starts, before a cup turns
 * by itself, and open again as it comes to rest.
 */
export function doorAt(k) {
  if (k <= 0 || k >= 1) return 1;
  const s = Math.max(0, 1 - Math.min(k, 1 - k) / (SLIDE / (teacups.round - 20)));
  return s * s * (3 - 2 * s);
}

const list = partList(3 + 3 + 3);
/** The names of the shapes, one for each cup. */
const CUP_SHAPES = ['c0', 'c1', 'c2'];
const DOOR_SHAPES = ['d0', 'd1', 'd2'];

/**
 * The floor and its pattern, the three cups and their doors, the lid of the pot and the friend in the booth. Between
 * rounds the cups stand where the next round begins, with their doors open. The cups are the parts 1 to 3.
 */
function parts(k, round, calm) {
  const moving = k > 0 && k < 1;
  const open = doorAt(k);
  /* The pattern has a mark for each cup: a third of a turn for every round that was. */
  livePart(list[0], 'teacups-floor', 0, 0, 0, turn01(placeOf(0, round) / 3 + floorTurn(Math.max(0, k), calm)));
  for (let c = 0; c < 3; c++) {
    const { 0: x, 1: y, 2: door } = cupAt(c, k, round, calm, cup);
    livePart(list[1 + c], 'teacups-cup', x, y, 0, door, 0, 0, CUP_SHAPES[c]);
    /* The door slides round the outside of the cup. */
    livePart(list[4 + c], 'teacups-door', x, y, 0, turn01(door + open * CUPS.door * 0.98), 0, 0, DOOR_SHAPES[c]);
    list[4 + c].on = 1 + c; // it moves by the same whole pixels as its cup
  }
  /* The lid nods while the ride goes. */
  const nod = moving && !calm ? Math.abs(Math.sin((k * MOVING * Math.PI) / 1.4)) * speedOf(k, UP, DOWN) : 0;
  livePart(list[7], 'teacups-lid', 0, 0, LID + 0.03 * nod, 0, 0.012 * nod);
  friendPart(list[8], lot, moving ? k : 0, calm);
  return list;
}

export default rideShow({
  kind: 'teacups',
  speed: (k) => speedOf(k, UP, DOWN),
  parts,
  seat: seatAt,
  /* The part of `parts` that carries seat `n`: the cup. */
  on: (n) => 1 + cupOfSeat(n),
  way: { spec: teacups, path: way },
});
