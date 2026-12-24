/**
 * @file How somebody chooses: a list of short rules in a fixed order, each with its one reason. The first
 * that can be followed is followed. Nobody outside `core/day/` knows any of this. The numbers are in rules.js.
 *
 * A rule gives goals, the best first. It only reads: what is there at tick t, and what this visitor knows.
 * The wish of a regular guest goes in front of all of them (guests.js).
 */
import {
  AGAIN, AGAIN_COSTS, BENCH_REACH, CURIOUS, DARE, EVENING_RIDES, FIRST_DAY_PATIENCE, LONG, MIDDLING, PATIENCE, SHORT, SIGHT,
} from './rules.js';
import { FAR } from './fields.js';
import { rnd } from './rnd.js';
import { rideGoal, visible } from './rides.js';
import { benchGoal, sells, stallGoal } from './serve.js';
import { firstDay, waitsForFood } from './needs.js';
import { liking } from './who.js';
import { trainGoals } from './trains.js';
import { leftAlone, wished } from './guests.js';

const STALL_NEEDS = [['toilet', 'toilet'], ['hungry', 'food'], ['thirsty', 'drink']];

const nearest = (list) => list.sort((a, b) => a.cost - b.cost || a.run.index - b.run.index);

/** Food, drink or a toilet, when they think of it and a place is near enough. */
function needs(sim, v, t, from) {
  const goals = [];
  const patience = firstDay(sim.input) ? FIRST_DAY_PATIENCE : PATIENCE;
  for (const [need, why] of STALL_NEEDS) {
    if (!(v.wish[need] <= t)) continue;
    const near = [];
    for (const run of sim.stalls) {
      if (run.serves !== need || !sells(run, t)) continue;
      const cost = sim.fields(run.goal, t)[from];
      /* Who waits for food walks to it however far it is. */
      if (cost <= (waitsForFood(v, sim.input, t) ? FAR - 1 : patience.reach)) near.push({ run, cost });
    }
    for (const { run } of nearest(near).slice(0, patience.stalls)) goals.push({ ...stallGoal(sim, run, why, need), tries: patience.tries });
  }
  return goals;
}

/** Every ride that is there and can be reached, with the way to it and the wait at it. */
function rides(sim, v, t, from) {
  const list = [];
  for (const run of sim.rides) {
    if (!visible(run, t) || leftAlone(sim, v, t, run)) continue;
    const far = sim.fields(run.goal, t)[from];
    /* The round that is under way counts half, but never so much that an empty line of a long ride is too long. */
    const wait = run.cycle * Math.floor(run.line.count / run.spec.seats) + Math.min(run.cycle >> 1, LONG);
    if (far < FAR && run.line.count < run.line.length) list.push({ run, far, wait });
  }
  return list;
}

const best = (list, cost, why) => nearest(list.map((r) => ({ run: r.run, cost: cost(r), why })));
const dares = (v, run) => run.wild <= v.nerve + DARE;
/** As far as it seems: a middling line is worth a detour. */
const seems = ({ far, wait }) => far + (wait > SHORT ? MIDDLING : 0);
/** Rather not the one they just got off, unless it is the only one. */
const other = (v, run, list) => run.id !== v.last || list.length === 1;

/** Would somebody turn round for this ride that is new to them? */
export const sees = (v, run) => run.opens > v.from && !v.rode.has(run.id) && dares(v, run) && rnd(v.n, run.id, 5) < CURIOUS;

/** Something that opened after they came in and is near: some go to see it at once. */
const fresh = (v, list) => best(list.filter(({ run, far }) => far <= SIGHT && sees(v, run)), ({ far }) => far, 'new');

/** Late in the day, a ride that is at its best then. */
const evening = (v, list, t) => nearest(list
  .filter(({ run, wait }) => t >= EVENING_RIDES[run.ride.kind] && dares(v, run) && other(v, run, list) && wait <= LONG)
  .map((r) => ({ run: r.run, cost: seems(r), why: v.rode.has(r.run.id) ? 'again' : v.book.includes(r.run.id) ? 'book' : 'room' })));

/** A ride from their little book whose line is not too long. */
const booked = (v, list) => best(
  list.filter(({ run, wait }) => v.book.includes(run.id) && !v.rode.has(run.id) && wait <= LONG),
  ({ far, wait }) => far + wait / 2 + (wait > SHORT ? MIDDLING : 0),
  'book',
);

/** Somewhere else with room that they dare: what they have not ridden, or once more what was very nice. */
const room = (v, list) => nearest(list
  .filter(({ run, wait }) => dares(v, run) && other(v, run, list) && wait <= LONG && (!v.rode.has(run.id) || liking(v, run) > AGAIN))
  .map((r) => ({ run: r.run, cost: seems(r) + (v.rode.has(r.run.id) ? AGAIN_COSTS : 0), why: v.rode.has(r.run.id) ? 'again' : 'room' })));

/** Else anything they dare. */
const anything = (v, list) => nearest(list
  .filter(({ run, wait }) => dares(v, run) && other(v, run, list) && wait <= LONG)
  .map((r) => ({ run: r.run, cost: seems(r), why: v.rode.has(r.run.id) ? 'again' : 'room' })));

const RULES = [fresh, evening, booked, room, anything];

function benches(sim, v, t, from) {
  const near = [];
  for (const run of sim.benches) {
    if (t < run.opens || t >= run.until || run.after.some((old) => !(old.clearAt <= t))) continue;
    run.seats.forEach((seat, i) => {
      if (seat.holder) return;
      const cost = sim.fields(seat.goal, t)[from];
      if (cost <= BENCH_REACH) near.push({ run, cost, seat: i });
    });
  }
  return nearest(near).slice(0, 1).map(({ run, seat }) => benchGoal(sim, run, seat));
}

export function homeGoal(sim, why) {
  return {
    more: why ? { why } : {},
    field: (t) => sim.homeField(t),
    suits: null,
    commit: () => null,
    arrive(v, t) {
      v.gone = true;
      v.body.legs[v.body.legs.length - 1].to = t;
    },
  };
}

const standing = (v, t) => {
  const leg = v.body.legs[v.body.legs.length - 1];
  return leg.cells[t - leg.from];
};

export function choose(sim, v, t) {
  const from = v.place ? v.place.cell : standing(v, t);
  if (t >= v.until) return v.came ? [homeGoal(sim, 'home')] : [];
  const wanted = needs(sim, v, t, from);
  if (waitsForFood(v, sim.input, t)) return wanted;
  const goals = [];
  const list = rides(sim, v, t, from);
  for (const rule of RULES) {
    for (const { run, why } of rule(v, list, t).slice(0, 2)) {
      const goal = rideGoal(sim, run, why);
      const way = sim.fields(run.goal, t)[from];
      if (goal.inTime(t + 2 + way, v.until)) goals.push(goal);
    }
    // A train comes after what they have in mind, and before any other ride.
    if (rule === booked) goals.push(...trainGoals(sim, v, t, from));
  }
  if (!goals.length && !wanted.length && v.came && v.sat !== t) goals.push(...benches(sim, v, t, from));
  return wished(sim, v, t, from, wanted, goals);
}
