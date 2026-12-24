/**
 * @file The train in motion: how long it takes from stop to stop, its timetable, where it is at any tick, and when
 * it is on a crossing. All of it follows from the rails and the timetable, so the picture and the day agree.
 */
import { CAR, CARS, ENGINE, LENGTH, PULL, SPEED, STOP } from './constants.js';
import { pointAt } from './curve.js';

/** @typedef {import('./read.js').Rails} Rails */
/** @typedef {import('./read.js').Crossing} Crossing */
/** @typedef {import('../../contracts.js').TrainDay} TrainDay */

/** The parts of a train from the front: the engine and three baskets, their middle behind the front, and half their wheel base. */
const PARTS = [{ behind: ENGINE / 2, wheels: 0.5 }];
for (let car = 0; car < CARS; car++) PARTS.push({ behind: ENGINE + CAR * car + CAR / 2, wheels: 0.4 });

/** Ticks for `d` tiles from standstill to standstill. */
export const ticksFor = (d) => (d < SPEED * SPEED / PULL ? 2 * Math.sqrt(d / PULL) : d / SPEED + SPEED / PULL);

/** How far it is, `u` ticks into a run of `d` tiles, and how fast. Writes into `out`. */
function gone(d, u, out) {
  const whole = ticksFor(d);
  const top = Math.min(SPEED, PULL * whole / 2);
  const ramp = top / PULL;
  if (u <= 0) out.x = out.speed = 0;
  else if (u >= whole) {
    out.x = d;
    out.speed = 0;
  } else if (u < ramp) {
    out.x = PULL * u * u / 2;
    out.speed = PULL * u;
  } else if (u > whole - ramp) {
    out.x = d - PULL * (whole - u) * (whole - u) / 2;
    out.speed = PULL * (whole - u);
  } else {
    out.x = top * (u - ramp / 2);
    out.speed = top;
  }
  return out;
}

/** The other way round: the tick of the run at which it has gone `x` tiles. */
function whenAt(d, x) {
  const whole = ticksFor(d);
  const top = Math.min(SPEED, PULL * whole / 2);
  const ramp = top / PULL;
  const climb = PULL * ramp * ramp / 2;
  if (x <= 0) return 0;
  if (x >= d) return whole;
  if (x < climb) return Math.sqrt(2 * x / PULL);
  if (x > d - climb) return whole - Math.sqrt(2 * (d - x) / PULL);
  return ramp + (x - climb) / top;
}

/** From stop `a` to stop `b`: how many tiles, and forwards (1) or backwards (-1) along the line. */
function leg(rails, a, b) {
  const from = rails.stops[a].s;
  const to = rails.stops[b].s;
  if (!rails.closed) return { d: Math.abs(to - from), go: to < from ? -1 : 1 };
  const d = to - from - rails.line.length * Math.floor((to - from) / rails.line.length);
  return { d: d || rails.line.length, go: 1 };
}

/**
 * The timetable of a train that is there from `from` to `to`. It waits at its first stop until `ready`, then drives
 * round its loop, or to and fro. The last visit may begin after `to`: then it says where the train was going.
 * @param {Rails} rails @returns {TrainDay}
 */
export function timetable(rails, from, to, ready = from) {
  const n = rails.stops.length;
  const visits = [{ stop: 0, from, to: Math.max(from, ready) + STOP }];
  let stop = 0;
  let dir = 1;
  for (let last = visits[0]; last.from <= to; ) {
    let next = stop + dir;
    if (rails.closed) next = (stop + 1) % n;
    else if (next < 0 || next >= n) {
      dir = -dir;
      next = stop + dir;
    }
    const arrives = last.to + Math.ceil(ticksFor(leg(rails, stop, next).d));
    last = { stop: next, from: arrives, to: arrives + STOP };
    visits.push(last);
    stop = next;
  }
  return { from, to, visits };
}

/** The place in the visits of the last one that began at or before `t`. */
function visitAt(visits, t) {
  let a = 0;
  let b = visits.length - 1;
  while (a < b) {
    const m = Math.floor((a + b + 1) / 2);
    if (visits[m].from <= t) a = m;
    else b = m - 1;
  }
  return a;
}

/** Ticks of the timetable for a run, turned into ticks of the run itself: the timetable has whole ticks only. */
const stretch = (d, visit, next) => ticksFor(d) / (next.from - visit.to);

const RUN = { x: 0, speed: 0 };
const BACK = { x: 0, y: 0 };
const AHEAD = { x: 0, y: 0 };

/**
 * `head`: the front of the engine, in tiles along the line. `far`: the distance driven, for the wheels, backwards
 * counts down. `stop`: the stop where it stands, or -1; `leaves`: when it drives on. `go`: 1 forwards, -1 backwards.
 * `parts`: the engine and the three baskets, each with its middle and the way it points, which is up the line.
 * @typedef {{
 *   head: number, far: number, speed: number, go: 1|-1, stop: number, leaves: number,
 *   parts: { x: number, y: number, dx: number, dy: number }[],
 * }} TrainAt
 */

/**
 * Where the train is at tick `t`, written into `out`. Null when it is not there.
 * @param {Rails} rails @param {TrainDay} day
 * @param {Partial<TrainAt>} out
 * @returns {TrainAt|null}
 */
export function trainAt(rails, day, t, out) {
  if (t < day.from || t > day.to) return null;
  const { visits } = day;
  const i = visitAt(visits, t);
  const visit = visits[i];
  const next = visits[i + 1];
  let far = 0;
  if (rails.closed) for (let k = 0; k < i; k++) far += leg(rails, visits[k].stop, visits[k + 1].stop).d;
  else far = rails.stops[visit.stop].s - rails.stops[visits[0].stop].s;
  const to = next ? leg(rails, visit.stop, next.stop) : { d: 0, go: /** @type {1} */ (1) };
  const moving = next && t > visit.to;
  const run = moving ? gone(to.d, (t - visit.to) * stretch(to.d, visit, next), RUN) : null;
  const x = run ? run.x : 0;
  out.head = rails.stops[visit.stop].s + to.go * x;
  out.far = far + to.go * x;
  out.speed = run ? run.speed * stretch(to.d, visit, next) : 0;
  out.go = /** @type {1|-1} */ (to.go);
  out.stop = moving ? -1 : visit.stop;
  out.leaves = visit.to;
  out.parts ??= PARTS.map(() => ({ x: 0, y: 0, dx: 1, dy: 0 }));
  PARTS.forEach(({ behind, wheels }, p) => {
    pointAt(rails.line, out.head - behind - wheels, BACK);
    pointAt(rails.line, out.head - behind + wheels, AHEAD);
    const part = out.parts[p];
    const dx = AHEAD.x - BACK.x;
    const dy = AHEAD.y - BACK.y;
    const long = Math.sqrt(dx * dx + dy * dy) || 1;
    part.x = (AHEAD.x + BACK.x) / 2;
    part.y = (AHEAD.y + BACK.y) / 2;
    part.dx = dx / long;
    part.dy = dy / long;
  });
  return /** @type {TrainAt} */ (out);
}

/** Every time the front is between `low` and `high` while it stands or drives this leg, as [enter, leave]. */
function within(rails, visit, next, low, high, found) {
  const start = rails.stops[visit.stop].s;
  const loop = rails.closed ? rails.line.length : 0;
  const { d, go } = next ? leg(rails, visit.stop, next.stop) : { d: 0, go: 1 };
  const first = loop ? Math.floor((start - high) / loop) : 0;
  const last = loop ? Math.floor((start + d - low) / loop) + 1 : 0;
  for (let m = first; m <= last; m++) {
    const a = low + m * loop;
    const b = high + m * loop;
    if (start > a && start < b) found.push([visit.from, visit.to]);
    // In tiles driven on this leg.
    const enter = Math.max(0, go > 0 ? a - start : start - b);
    const leave = Math.min(d, go > 0 ? b - start : start - a);
    if (!next || leave <= enter) continue;
    const slow = stretch(d, visit, next);
    found.push([visit.to + whenAt(d, enter) / slow, visit.to + whenAt(d, leave) / slow]);
  }
}

/**
 * From when to when any part of the train is on a crossing, for the whole day, in the order of time.
 * @param {Rails} rails @param {TrainDay} day @param {Crossing} crossing
 * @returns {[number, number][]}
 */
export function passes(rails, day, crossing) {
  const found = [];
  for (let i = 0; i < day.visits.length; i++) {
    within(rails, day.visits[i], day.visits[i + 1], crossing.from, crossing.to + LENGTH, found);
  }
  found.sort((a, b) => a[0] - b[0]);
  /** @type {[number, number][]} */
  const times = [];
  for (const [enter, leave] of found) {
    const last = times[times.length - 1];
    const [a, b] = [Math.max(enter, day.from), Math.min(leave, day.to)];
    if (b < a) continue;
    if (last && a <= last[1] + 1e-9) last[1] = Math.max(last[1], b);
    else times.push([a, b]);
  }
  return times;
}
