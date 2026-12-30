/**
 * @file The Moonflower (docs/rides/moonflower.md) as a `RideShow`: what moves is put together here from the flower of
 * this moment (moonflower-time.js). The cup, the fence and the big leaves are one still picture.
 */
import { flowerAt, veinLit, EVENING, SHOW } from './moonflower-time.js';
import { PETALS, PIECES, bearing, heading, petalPose, pieceShape } from './moonflower-petals.js';
import { BRIDGE, LEAF, fenceOf } from './moonflower-stage.js';
import { TONGUE_SHAPES, tongueName } from './moonflower-tongue.js';
import { SEATS, leafAt, leafYaw, lot, seatAt, ticksOf, turntable, wayTo } from './moonflower-walk.js';
import { GET_OFF, GET_ON, WALK, friendPart, livePart, partList, place, rideShow, turn01 } from './form.js';
import RIDE from '../../shared/catalog/rides/moonflower.js';

const TAU = Math.PI * 2;
/** The bridge leans this far from upright when it is down, and this far when it is a door before the bud. */
const DOWN = 2.68;
const FOLDED = -0.03;
/** How far the bar of a leaf swings away, down under its edge. */
const AWAY = 2.6;
const FLIES = 16;
/** Where the hawkmoth sleeps by day: on the wall of the cup beside the bridge. */
const BED = Object.freeze({ x: 0.97, y: 1.76, height: 0.52, turn: turn01(0.5 / TAU) });

/* Whether the round that was asked about last began in the evening: `parts` is told only its number. */
let began = 0;
const eveningAt = (k, t) => (k < 0 ? t : began) >= EVENING;
const flower = (k, calm, t) => flowerAt(k < 0 ? -1 : k * SHOW, t, eveningAt(k, t), calm);

/* ------------------------------------------------------------------ the parts */

const list = partList(160);
const fence = fenceOf(lot);
const poses = Array.from({ length: PIECES }, () => ({ x: 0, y: 0, height: 0, turn: 0, pitch: 0 }));
const at = [0, 0, 0];

/** The order of the parts: the turntable first, then the six leaves, on which those who ride sit. */
const LEAVES = 1;

function partsAt(k, round, calm, t) {
  const o = flower(k, calm, t);
  const table = turntable(o);
  let n = 0;
  const add = (model, x, y, height, turn, pitch = 0, roll = 0, shape = 'e') => {
    list.length = Math.max(list.length, n + 1);
    list[n] ??= partList(1)[0];
    const part = livePart(list[n], model, x, y, height, turn, pitch, roll, shape);
    part.on = undefined;
    part.joins = undefined;
    part.paint = undefined;
    n++;
    return part;
  };
  table.at(0, 0, 0, at);
  add('moonflower-disc', at[0], at[1], at[2], ...table.turned(0));
  for (let i = 0; i < LEAF.count; i++) {
    const a = leafAt(i);
    table.at(Math.sin(a) * LEAF.ring, 0, Math.cos(a) * LEAF.ring, at);
    add('moonflower-leaf', at[0], at[1], at[2], ...table.turned(leafYaw(i, o))).on = 0;
  }
  for (let i = 0; i < LEAF.count; i++) {
    const a = leafAt(i);
    const yaw = leafYaw(i, o);
    table.at(Math.sin(a) * LEAF.ring + Math.sin(yaw) * 0.22, LEAF.seat - 0.1, Math.cos(a) * LEAF.ring + Math.cos(yaw) * 0.22, at);
    add('moonflower-leaf', at[0], at[1], at[2], ...table.turned(yaw, AWAY * (1 - o.bars)), 'bar').on = LEAVES + i;
  }
  for (let i = 0; i < PETALS; i++) {
    const pose = petalPose(i, o.open[i], poses, o.twist);
    const first = n;
    for (let p = 0; p < PIECES; p++) {
      const q = pose[p];
      const vein = o.veins >= 0 && veinLit(i, p, o.veins);
      const part = add('moonflower-petal', q.x, q.y, q.height, q.turn, q.pitch, 0, pieceShape(i, p, o.open[i], vein));
      part.on = 0;
      part.joins = p ? first : undefined;
    }
  }
  const way = heading(0, o.twist) - bearing(0);
  const lean = DOWN + (FOLDED - DOWN) * o.bridge;
  add('moonflower-bridge', Math.sin(way) * BRIDGE.top, Math.cos(way) * BRIDGE.top, BRIDGE.height, turn01(0.5 + way / TAU), turn01(-lean / TAU));
  if (o.asleep) add('moth', BED.x, BED.y, BED.height, BED.turn, 0, 0, 'rest');
  const moth = o.moth;
  if (moth) {
    const turn = turn01(moth.way / TAU);
    const pitch = turn01(moth.pitch / TAU);
    add('moth', moth.x, moth.y, moth.height, turn, pitch);
    const body = n - 1;
    add('moth-tongue', moth.x, moth.y, moth.height, turn, pitch, 0, tongueName(Math.round(moth.tongue * (TONGUE_SHAPES - 1)))).on = body;
    add('moth-wing', moth.x, moth.y, moth.height, turn, pitch, turn01(-moth.wing / TAU), 'l').on = body;
    add('moth-wing', moth.x, moth.y, moth.height, turn, pitch, turn01(moth.wing / TAU), 'r').on = body;
  }
  if (o.flies > 0.01) fireflies(o, calm, add);
  const picture = () => {
    list.length = Math.max(list.length, n + 1);
    list[n] ??= partList(1)[0];
    return list[n++];
  };
  for (const side of fence) for (const [x, y] of side.at) place(picture(), 'moonflower-fence', side.name, x, y, 0, 0);
  place(picture(), 'moonflower-booth', 'e', lot.booth[0], lot.booth[1], 0, 0);
  friendPart(picture(), lot, k, calm);
  list.length = n;
  return list;
}

/**
 * Sixteen fireflies. They wake inside the closed bud, low round the stamens and between those who sit, and when she is
 * open they fly wide and high above the heads.
 */
function fireflies(o, calm, add) {
  const out = Math.max(0, Math.min(1, (o.u - 14) / 8));
  const wake = Math.ceil(o.flies * FLIES);
  for (let i = 0; i < wake; i++) {
    const own = (i * 0.618034) % 1;
    const other = (i * 0.381966 + 0.21) % 1;
    const a = i * 2.39996 + o.u * (calm ? 0.08 : 0.22) * (i % 2 ? 1 : -1) * (0.6 + other);
    const bob = Math.sin(o.u * (calm ? 0.8 : 1.7) + i * 4.1);
    const r = 0.14 + 0.42 * own + out * (0.5 + 1.5 * other);
    const height = 2.08 + 0.3 * other + 0.07 * bob + out * (1.15 + 0.7 * own + 0.12 * bob);
    add('moonflower-fly', Math.sin(a) * r, Math.cos(a) * r, height, 0).on = 0;
  }
}

/* ------------------------------------------------------------------ the riders */

const seat = [0, 0, 0, 0, 0, 0];

const ways = new Map();
/** Each round's ways, by seat and by before or after: the flower is worked out only once for each. @type {WeakMap<object, any[]>} */
const roundWays = new WeakMap();

/**
 * The way of seat `n` to or from where it is before the show (`done` false) or after it. In calm motion too the
 * turntable ends half a turn on, so the ways are the same.
 */
function wayOf(n, done, round) {
  let mine = roundWays.get(round);
  if (!mine) roundWays.set(round, (mine = []));
  return (mine[2 * n + (done ? 1 : 0)] ??= reckonWay(n, done, round));
}

function reckonWay(n, done, round) {
  const o = flowerAt(done ? SHOW : 0, round.from, round.from >= EVENING, false);
  const got = seatAt(n, o, turntable(o), seat);
  const key = `${n},${done},${Math.round(got[0] * 100)},${Math.round(got[1] * 100)}`;
  let way = ways.get(key);
  if (!way) ways.set(key, (way = wayTo(done ? lot.exit : lot.door, got)));
  return way;
}

/** @type {WeakMap<object, number[]>} */
const moves = new WeakMap();

/** The ticks between which the show plays, in one round of the day plan: nobody is on their way then. */
function movesOf(round) {
  began = round.from;
  let found = moves.get(round);
  if (!found) moves.set(round, (found = reckonMoves(round)));
  return found;
}

/** A round of the plan never changes, so this is asked once for each: every rider asks in every frame. */
function reckonMoves(round) {
  let start = round.from + GET_ON;
  let end = round.to - GET_OFF;
  let riders = 0;
  for (let n = 0; n < round.seats.length; n++) riders += round.seats[n] >= 0 ? 1 : 0;
  start += 2 * riders;
  for (let n = 0; n < Math.min(round.seats.length, SEATS.length); n++) {
    if (round.seats[n] < 0) continue;
    start = Math.max(start, round.from + 2 * n + 1 + ticksOf(wayOf(n, false, round)) + 0.5);
    end = Math.min(end, round.to + n - ticksOf(wayOf(n, true, round)) - 0.5);
  }
  return [start, Math.max(start + 4, end)];
}

const show = rideShow({
  kind: 'moonflower',
  parts: partsAt,
  speed: (k) => Math.max(0, Math.min(1, k / 0.1, (1 - k) / 0.1)),
  seat: (n, k, round, calm, t) => {
    const o = flower(k, calm, t);
    return seatAt(n, o, turntable(o), seat);
  },
  on: (n) => LEAVES + SEATS[n].leaf,
  way: { spec: RIDE },
});

const rider = [0, 0, 0, 0, 0, 0, 0];

/** As `rideShow`, but the ways are longer than round a ring, and the show waits for the last one who sits down. */
const moonflower = {
  ...show,
  time(round, t) {
    const [start, end] = movesOf(round);
    return Math.max(0, Math.min(1, (t - start) / (end - start)));
  },
  /* The seconds into the show of an evening, for her waltz (audio/music/show-tune.js). */
  tune(round, t) {
    if (round.from < EVENING) return -1;
    const was = began;
    const [start, end] = movesOf(round);
    began = was;
    return t > start && t < end ? ((t - start) / (end - start)) * SHOW : -1;
  },
  rider(n, round, t, nth = 0, calm = false) {
    const [start, end] = movesOf(round);
    const from = round.from + 2 * n + 1;
    let way = wayOf(n, false, round);
    let u = (t - from) / ticksOf(way);
    let back = false;
    if (t >= start || u >= 1) {
      way = wayOf(n, true, round);
      /* Off: each is at the exit one tick after the one before (core/day). */
      const leaves = round.to + n - ticksOf(way);
      if (t <= leaves || t <= end) return show.carry(n, t <= start ? 0 : Math.min(1, (t - start) / (end - start)), t, nth, calm);
      u = 1 - ((t - leaves) * WALK) / way.length;
      back = true;
    }
    way.at(Math.max(0, u), rider);
    if (back) rider[3] = turn01(rider[3] + 0.5);
    rider[4] = 1;
    rider[5] = rider[6] = 0;
    return rider;
  },
};
export default moonflower;
