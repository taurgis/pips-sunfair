/**
 * @file The ride on the giant elephant (docs/rides/elephant.md). She stands where she is, breathes, puts her weight
 * from one side to the other so that the basket leans, flaps her ears one after the other, lifts her trunk once a
 * round and sprays. A real elephant never jumps: her feet stay where they are.
 *
 * The way on is up the stairs of the tower beside her and over a bridge to the back of the basket, then along the
 * aisle between the two benches; the way off is down the slide outside the stairs, on the side that is seen, and then
 * under her chin to the way out. Who is in the aisle walks behind the backs of those who sit, so that nobody passes
 * through anybody.
 */
import RIDE from '../../shared/catalog/rides/elephant.js';
import { AT, DEED, allShown, deedAt } from '../../shared/elephant/park.js';
import { rig } from '../../shared/elephant/rig.js';
import { GET_ON, angleOf, friendPart, livePart, lotOf, partList, rideShow, speedOf, turn01 } from './form.js';

const TAU = Math.PI * 2;
const lot = lotOf(RIDE);

/**
 * The basket, in her own measures (x to her left, z to where she looks): the height of its floor, half its width, its
 * two ends, the rows of seats and how far they are from the aisle.
 */
export const BASKET = { floor: 3.75, half: 0.85, back: -2.4, front: 0.25, out: 0.46, seat: 4.0, rows: [0.15, -0.16, -0.47, -0.78, -1.09, -1.4, -1.71] };
/** The tower beside her and the slide, in the measures of the ride: x, y, height. */
export const TOWER = { x: 1.3, foot: 0.55, top: -2.3, back: -2.85, floor: BASKET.floor, half: 0.23 };
/** The slide goes from the platform down outside the stairs, on the side that is seen: x, y, height. */
export const SLIDE = [[1.53, -2.6, BASKET.floor], [1.85, -2.45, 3.45], [1.92, -1.65, 2.05], [1.92, -0.75, 0.65], [1.92, -0.3, 0.24], [1.92, 0.1, 0.2]];
/** Who got off walks at this y, under her chin: before her front feet and behind the tip of her trunk. */
const CHIN = 0.95;
const WALK = 0.5;
const SLIDING = 1.1;
const DROPS = 22;

/* ------------------------------------------------------------------ the seats and the ways */

/** Seat n: the rows from the front, the side away from the tower first, so that the farthest sits first. */
const SEATS = Array.from({ length: 14 }, (_, n) => {
  const side = n % 2 ? 1 : -1;
  return { side, z: BASKET.rows[Math.floor(n / 2)] };
});

/** Where seat `n` is while the basket leans by `lean`: x, y, height, turn, pitch, roll. */
function seatAt(n, lean) {
  const { side, z } = SEATS[n];
  const x = BASKET.out * side;
  const c = Math.cos(lean), s = Math.sin(lean);
  return [AT.x + x * c - BASKET.seat * s, AT.y + z, x * s + BASKET.seat * c, side > 0 ? 0.25 : 0.75, 0, turn01(lean / TAU)];
}

/**
 * A way through places [x, y, height, speed, sits], each reached from the one before it at its speed. `length` is
 * in the ticks that it takes, times the speed of walking, so that `walk` and `rideShow` read it the same.
 */
function way(places, last) {
  const legs = places.slice(1).map((to, i) => {
    const from = places[i];
    const far = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    return { from, to, length: far * (WALK / (to[3] ?? WALK)) };
  });
  const length = legs.reduce((sum, leg) => sum + leg.length, 0);
  return {
    length,
    /** @param {number} u @param {number[]} out */
    at(u, out) {
      let far = Math.max(0, Math.min(1, u)) * length;
      let i = 0;
      while (i < legs.length - 1 && far > legs[i].length) far -= legs[i++].length;
      const { from, to, length: long } = legs[i];
      const s = long ? Math.min(1, far / long) : 1;
      for (let k = 0; k < 3; k++) out[k] = from[k] + (to[k] - from[k]) * s;
      const flat = Math.hypot(to[0] - from[0], to[1] - from[1]) > 0.01;
      out[3] = flat ? angleOf(to[0] - from[0], to[1] - from[1]) : last;
      if (u >= 1) out[3] = last;
      /* 1 while they walk; on the slide they sit. */
      out[4] = to[4] ? 0 : 1;
      return out;
    },
  };
}

const AISLE = AT.x;
const REAR = AT.y - 2.15;

/** From the door to seat n. */
function wayIn(n) {
  const [x, y, height, turn] = seatAt(n, 0);
  const floor = BASKET.floor;
  return way([
    [lot.door[0], lot.door[1], 0],
    [TOWER.x, TOWER.foot, 0],
    [TOWER.x, TOWER.top, floor],
    [TOWER.x, REAR, floor],
    [AISLE, REAR, floor],
    [AISLE, y, floor],
    [x, y, height],
  ], turn);
}

/** From seat n to the exit. */
function wayOut(n) {
  const [x, y, height] = seatAt(n, 0);
  const floor = BASKET.floor;
  return way([
    [x, y, height],
    [AISLE, y, floor],
    [AISLE, REAR, floor],
    ...SLIDE.map(([u, v, h], i) => [u, v, h, i ? SLIDING : WALK, i > 0]),
    [SLIDE.at(-1)[0], SLIDE.at(-1)[1] + 0.3, 0],
    [SLIDE.at(-1)[0], CHIN, 0],
    [AT.x - 1.9, CHIN, 0],
    [lot.exit[0], lot.exit[1], 0],
  ], 0);
}

const WAYS = { in: SEATS.map((_, n) => wayIn(n)), out: SEATS.map((_, n) => wayOut(n)) };

/** Ticks that the ride stands still at its end: nobody may have to leave their seat before it stands. */
const OFF = Math.ceil(Math.max(...WAYS.out.map((w, n) => w.length / WALK - n))) + 1;

/** @type {WeakMap<object, number[]>} */
const moves = new WeakMap();

/** The ticks between which she moves her weight and her trunk, in one round of the day plan. */
export function movesOf(round) {
  let found = moves.get(round);
  if (!found) moves.set(round, (found = reckonMoves(round)));
  return found;
}

/** A round of the plan never changes, so this is asked once for each: every rider asks in every frame. */
function reckonMoves(round) {
  let start = round.from + GET_ON;
  for (let n = 0; n < round.seats.length; n++) {
    if (round.seats[n] >= 0) start = Math.max(start, round.from + 2 * n + 1 + WAYS.in[n].length / WALK + 1);
  }
  return [start, Math.max(start + 4, round.to - OFF)];
}

/* ------------------------------------------------------------------ her movement */

const bump = (u) => (u <= 0 || u >= 1 ? 0 : Math.sin(u * Math.PI));
const rise = (u) => { const s = Math.max(0, Math.min(1, u)); return s * s * (3 - 2 * s); };

/** How far her weight is to one side at `k`: all that whoever sits on her asks, many times in every frame. */
function leanAt(k, calm, long = 20) {
  if (k < 0) return 0;
  return speedOf(k, 0.15, 0.15) * (calm ? 0.018 : 0.036) * Math.sin((k * long * TAU) / (calm ? 14 : 10));
}

/**
 * How she is at tick `t`, and `k` of a round (-1 between rounds). Follows from these alone, so the sun can go back.
 * `long` is how many ticks she moves in a round.
 */
function posture(k, calm, t, long = 20) {
  const deed = deedAt(t);
  const lifted = Math.max(
    k < 0 ? 0 : rise((k - 0.28) / 0.24) * rise((0.88 - k) / 0.24),
    deed ? rise((t - deed.at) / 3) * rise((deed.at + DEED - t) / 3) : 0,
  );
  const flap = (offset) => bump(((t + offset) % 13) / 3) * (calm ? 0.18 : 0.45) + bump(((t + offset) % 13 - 3.4) / 2.6) * (calm ? 0 : 0.25);
  return {
    lean: leanAt(k, calm, long),
    breath: 0.3 + 0.4 * (0.5 - 0.5 * Math.cos((t * TAU) / 8)),
    flapLeft: flap(0),
    flapRight: flap(11),
    /* A blink, at the end of its time: the day stands still at tick 0 in the morning, and her eyes are open then. */
    lid: t % 17 >= 16.5 ? 1 : 0,
    look: 0.22,
    droop: -0.1 * lifted,
    swish: Math.sin((t * TAU) / 11) * (calm ? 0.3 : 1),
    trunk: ['hang', 'high', lifted],
    curl: (1 - lifted) * Math.sin((t * TAU) / 21) * (calm ? 0.1 : 0.3),
    lifted,
  };
}

/** Water from her trunk, in her own measures: drop `i` at the time `t`, fanning out from the tip and falling. */
function drop(tip, i, t, calm) {
  const s = (t * (calm ? 0.25 : 0.45) + ((i * 0.618) % 1)) % 1;
  const side = ((i * 0.377) % 1) - 0.5;
  const out = 0.6 + ((i * 0.733) % 1);
  return {
    shape: i % 3 ? 'drop' : 'spray',
    x: tip[0] + side * 2.6 * s,
    y: Math.max(0.1, tip[1] + (0.6 + out) * s - 3.6 * s * s),
    z: tip[2] + out * 1.5 * s,
    turn: 0,
    pitch: 0,
    roll: 0,
  };
}

const parts = partList(64);

function partsAt(k, round, calm, t) {
  const pose = posture(k, calm, t);
  const elephant = rig({ ...pose, saddle: 0 });
  const all = [...elephant.parts];
  if (pose.lifted > 0.85) for (let i = 0; i < DROPS; i++) all.push(drop(elephant.trunkTip, i, t, calm));
  parts.length = all.length + 2;
  for (let i = 0; i < parts.length; i++) parts[i] ??= partList(1)[0];
  allShown(parts, all);
  /* The bridge from the tower comes down only between two rounds. */
  const up = k < 0 ? 0 : rise(k / 0.1) * rise((1 - k) / 0.1);
  livePart(parts[all.length], 'elephant-parts', TOWER.x - TOWER.half, REAR, BASKET.floor, 0, 0, turn01(-up * 0.19), 'bridge');
  friendPart(parts[all.length + 1], lot, k, calm);
  return parts;
}

const show = rideShow({
  kind: 'elephant',
  still: 'stand',
  speed: (k) => speedOf(k, 0.15, 0.15),
  parts: partsAt,
  seat: (n, k, round, calm) => seatAt(n, leanAt(k <= 0 || k >= 1 ? -1 : k, calm)),
  /* Everybody sits on the basket, the second of her parts (shared/elephant/rig.js). */
  on: () => 1,
  way: { spec: RIDE, path: (side, at, n) => (side === 'in' ? WAYS.in[n] : WAYS.out[n]) },
});

const rider = [0, 0, 0, 0, 0, 0, 0];
const at = [0, 0, 0, 0, 0];

/**
 * As `rideShow`, but the walking takes as long as the ways are: the stairs on, the slide off. Who sits leans with
 * the basket.
 */
export const elephant = {
  ...show,
  time(round, t) {
    const [start, end] = movesOf(round);
    return Math.max(0, Math.min(1, (t - start) / (end - start)));
  },
  rider(n, round, t, nth = 0, calm = false) {
    const [start, end] = movesOf(round);
    const from = round.from + 2 * n + 1;
    /* Off: each is at the exit one tick after the one before (core/day). */
    const leaves = round.to + n - WAYS.out[n].length / WALK;
    const walking = t < from + WAYS.in[n].length / WALK ? WAYS.in[n] : t > leaves && t > end ? WAYS.out[n] : null;
    if (!walking) {
      const k = t <= start ? 0 : t >= end ? 1 : (t - start) / (end - start);
      return show.carry(n, k, t, nth, calm);
    }
    const since = walking === WAYS.in[n] ? t - from : t - leaves;
    walking.at((since * WALK) / walking.length, at);
    for (let i = 0; i < 5; i++) rider[i] = at[i];
    rider[5] = rider[6] = 0;
    return rider;
  },
};
