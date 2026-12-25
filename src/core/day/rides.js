/**
 * @file The rides of a day: their rounds, who boards, and what happens when one goes. A round starts at a
 * multiple of its cycle. The first in the line get on first.
 */
import { specOf } from '../../shared/catalog/index.js';
import { APART, ARRIVALS, CHANGES, DECIDES, ROUNDS, T } from './constants.js';
import { createLine } from './line.js';
import { goalOf } from './fields.js';
import { yardOf } from './yard.js';
import { begin, key, stepsAlong } from './trail.js';

/** Ticks of a ride with a track that its train does not move, and of boats: they wait while one gets in and out. */
const DOORS = 11;
const QUAY = 20;

/**
 * @param {any} sim
 * @param {import('../../contracts.js').Ride} ride
 * @param {import('../../contracts.js').RideSpec} spec as it looks south
 */
export function createRide(sim, ride, spec, index) {
  const yard = yardOf(spec, ride);
  const lies = specOf(ride);
  /* A ride with a track or boats takes as long as they are under way, and the doors; every other has its own time. */
  const length = ride.track ? ride.track.round + DOORS : ride.boats ? ride.boats.round + QUAY : spec.round;
  const run = {
    ride, spec, yard, index,
    id: ride.id,
    opens: ride.opens,
    until: ride.until ?? T,
    wild: spec.wild,
    mid: [ride.x + lies.cx, ride.y + lies.cy],
    /* The last stretch goes from the strip straight up to the last place. */
    line: createLine(yard.places, yard.door, yard.lead < 0.385 ? 2 : 1),
    /* From when the last one is on until the first gets off, and from one start to the next. */
    length,
    cycle: length + 2 * spec.seats + 4,
    exitFree: 0,
    rounds: [],
    /** The ride that stood on this ground before; this one is there only when that ground is empty. */
    after: [],
    clearAt: Infinity,
    /** How many are in a seat, and the tick from which the yard of a ride that goes would be empty without them. */
    aboard: 0,
    emptyAt: Infinity,
    /** The latest tick at which a rider was out. They do not set off in the order in which they are out. */
    outAt: 0,
    goal: goalOf([yard.gate]),
  };
  const first = Math.ceil(Math.max(1, ride.opens) / run.cycle) * run.cycle;
  if (first < run.until && first < T - 20) sim.push(first, ROUNDS, index, (t) => round(sim, run, t));
  return run;
}

export const visible = (run, t) => t >= run.opens && t < run.until && run.after.every((old) => old.clearAt <= t);

function round(sim, run, t) {
  if (t >= run.until || t >= T - 20) return;
  sim.push(t + run.cycle, ROUNDS, run.index, (next) => round(sim, run, next));
  const riders = run.line.board(t, run.spec.seats);
  if (!riders.length) return;
  const end = t + 2 * riders.length + run.length;
  const seats = new Int16Array(run.spec.seats).fill(-1);
  const nth = run.rounds.push({ from: t, to: end, seats }) - 1;
  /* On a track, seats go far side, near side, car by car: the far one climbs out after the near one. */
  const gone = new Set();
  for (const { leg, seat, at } of riders) {
    const v = leg.owner;
    const near = run.ride.track && seat % 2 === 0 && riders.some((other) => other.seat === seat + 1) ? seat + 1 : null;
    seats[seat] = v.n;
    run.aboard++;
    leg.off = true;
    const riding = begin(v.body, 'ride', at, { at: run.id, round: nth, place: seat });
    key(riding, at, run.mid[0], run.mid[1]);
    riding.to = end;
    v.rode.add(run.id);
    v.last = run.id;
    sim.push(end + (run.ride.track ? seat ^ 1 : seat), DECIDES, v.n, (now) => {
      v.gladFrom(now);
      v.place = exitPlace(run, () => near === null || gone.has(near), (off) => {
        gone.add(seat);
        run.aboard--;
        run.outAt = Math.max(run.outAt, off);
        settle(run, off);
      });
      sim.think(v, now);
    });
  }
}

/** A ride that goes is out of the way once its line has left and nobody is in a seat: who could not get off counts. */
function settle(run, t) {
  if (run.emptyAt < Infinity && !run.aboard) run.clearAt = Math.max(run.emptyAt, run.outAt, t);
}

/** Where somebody stands who got off; `may` holds them back, `left` tells that they set off. */
const exitPlace = (run, may, left) => ({
  cell: run.yard.out,
  points: run.yard.leave,
  ready: (dep) => dep >= run.exitFree && may(),
  go: (dep, k) => {
    run.exitFree = dep + 2;
    left(dep + k + 1);
  },
});

/** A way to the line of a ride. `why`: the picture above the head. */
export function rideGoal(sim, run, why) {
  const enter = stepsAlong(run.yard.enter);
  const k = enter.length;
  /* The last round of the day leaves nobody in line: who joins at `t` has to have moved up to the front by then. */
  const lastRound = (t) => run.cycle * (Math.ceil((t + run.line.length) / run.cycle) + Math.floor(run.line.count / run.spec.seats)) < T - 20;
  return {
    run,
    off: true,
    more: { why, at: run.id },
    field: (t) => sim.fields(run.goal, t),
    suits: (arrival) => run.line.may(arrival + k, APART) && lastRound(arrival + k),
    /** Would a round still take them who arrives then, before the ride stops and before they have to go home? */
    inTime(arrival, until) {
      const board = run.cycle * (Math.ceil((arrival + k) / run.cycle) + Math.floor(run.line.count / run.spec.seats));
      return board < T - 20 && board < until + 40;
    },
    commit(v, arrival) {
      run.line.expect(arrival + k);
      return () => run.line.drop(arrival + k);
    },
    arrive(v, t) {
      const leg = begin(v.body, 'queue', t, { at: run.id });
      enter.forEach(([x, y], i) => key(leg, t + i + 1, x, y));
      v.place = null;
      sim.push(t + k, ARRIVALS, v.n, (j) => join(sim, run, v, leg, j));
    },
  };
}

function join(sim, run, v, leg, t) {
  leg.owner = v;
  leg.to = t;
  run.line.join(t, leg);
  if (!run.line.closed) sim.joined(v, run, leg, t);
}

/** The ride goes: nobody else boards. Everybody who waits, or is on the way, leaves the yard again, the last first. */
export function closeRide(sim, run, t) {
  run.line.close();
  /* Nobody in it and nobody who comes: it is gone at this very tick, also while the sun stands still. */
  const over = run.rounds.length ? run.rounds[run.rounds.length - 1].to + 2 * run.spec.seats : t;
  if (!run.line.count && !run.aboard && over <= t && run.outAt <= t) {
    run.emptyAt = t;
    settle(run, t);
    return;
  }
  const free = Math.max(t, run.line.last) + 1;
  sim.push(free, CHANGES, run.index, (now) => clearLine(sim, run, now));
}

function clearLine(sim, run, t) {
  const last = run.rounds[run.rounds.length - 1];
  const empty = last ? last.to + 2 * run.spec.seats : t;
  const list = run.line.empty(t);
  if (!list.length) {
    run.emptyAt = Math.max(t, empty);
    settle(run, t);
    return;
  }
  let next = 0;
  let gap = t + 1;
  const leave = (now) => {
    const { leg, pos } = list[next];
    const v = leg.owner;
    v.place = {
      cell: run.yard.gate,
      points: run.yard.places.slice(pos).concat(run.yard.enter.slice(0, -1).reverse()),
      ready: (dep) => dep >= gap,
      go: (dep, k) => {
        gap = dep + 2;
        if (next === list.length - 1) {
          run.emptyAt = Math.max(empty, dep + k + 1);
          settle(run, run.emptyAt);
        }
      },
    };
    if (sim.decide(v, now)) next++;
    if (next < list.length) sim.push(Math.max(now + 2, gap - 1), DECIDES, list[next].leg.owner.n, leave);
  };
  sim.push(t, DECIDES, list[0].leg.owner.n, leave);
}
