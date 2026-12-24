/** @file What happens at a stall and on a bench: the way there, being served or sitting, and leaving. */
import { N } from '../../shared/iso.js';
import { ARRIVALS, DECIDES, FRIENDS, SERVE, SIT, T } from './constants.js';
import { begin, key, newBody, stepsAlong } from './trail.js';
import { createStall } from './stalls.js';
import { createBench } from './benches.js';
import { findWay, setOff } from './move.js';
import { ANIMALS } from '../../shared/animals.js';

export function createStallRun(sim, thing, spec, index) {
  const run = createStall(thing, spec);
  run.id = thing.id;
  run.index = index;
  run.goal = `s${index}`;
  run.until ??= T;
  run.holders = run.spots.map(() => null);
  run.after = [];
  run.clearAt = Infinity;
  run.shut = Boolean(thing.shut);
  if (!spec.friend) run.friendIn = run.opens;
  else if (!run.shut) sim.push(run.opens, FRIENDS, index, (t) => friendComes(sim, run, t));
  return run;
}

/** Somebody from the bench takes the stall. In the morning they stand there already. */
function friendComes(sim, run, t) {
  const friend = { n: sim.friends.length, animal: ANIMALS[(run.id * 5 + 2) % ANIMALS.length], at: run.id, body: newBody() };
  if (t === 0) {
    sim.friends.push(friend);
    run.friendIn = 0;
    run.keeper = friend;
    const leg = begin(friend.body, 'stall', 0, { at: run.id });
    key(leg, 0, run.friend[0], run.friend[1]);
    leg.to = T;
    return;
  }
  const points = run.enter(run.friend);
  const k = stepsAlong(points).length;
  const place = { cell: sim.gate(run.index + friend.n), points: null };
  const free = (arrival) => run.quiet(arrival, arrival + k) && !run.holders[2];
  const found = findWay(sim, sim.visitors.length + friend.n, place, sim.fields(run.goal, [run.inCell], t), t + 1, 12, free);
  if (!found) {
    if (t + 8 < run.until) sim.push(t + 8, FRIENDS, run.index, (now) => friendComes(sim, run, now));
    return;
  }
  sim.friends.push(friend);
  run.keeper = friend;
  setOff(sim, friend.body, place, found, { at: run.id });
  const a = found.arrival;
  run.move(a, a + k);
  run.friendIn = a + k;
  const leg = begin(friend.body, 'stall', a, { at: run.id });
  stepsAlong(points).forEach(([x, y], i) => key(leg, a + i + 1, x, y));
  leg.to = T;
}

/** The stall goes: the friend walks home as soon as the way down is free. */
export function closeStall(sim, run, t) {
  run.shut = true;
  run.clearAt = t + 30;
  const friend = run.keeper;
  if (!friend) return;
  const leave = (now) => {
    const place = { cell: run.outCell, points: run.leave(run.friend), ready: (dep, k) => run.quiet(dep, dep + k), go: (dep, k) => run.move(dep, dep + k) };
    const found = run.holders[2] ? null : findWay(sim, sim.visitors.length + friend.n, place, sim.homeField(now), now + 1, 8);
    if (found) setOff(sim, friend.body, place, found, { why: 'home' });
    else if (now < T) sim.push(now + 6, FRIENDS, run.index, leave);
  };
  sim.push(run.friendIn < Infinity ? Math.max(t, run.friendIn) : t, FRIENDS, run.index, leave);
}

export const sells = (run, t) => !run.shut && t >= run.opens && t < run.until && run.friendIn < Infinity && run.after.every((old) => old.clearAt <= t);

/** A way to a free place at the counter. */
export function stallGoal(sim, run, why, need) {
  let spot = -1;
  let k = 0;
  let enter = null;
  return {
    run,
    need,
    more: { why, at: run.id },
    field: (t) => sim.fields(run.goal, [run.inCell], t),
    suits(arrival) {
      spot = run.spots.findIndex((at, i) => !run.holders[i] && run.freeAt[i] < arrival && (i !== 2 || arrival > run.friendIn + 2));
      if (spot < 0) return false;
      enter = stepsAlong(run.enter(run.spots[spot]));
      k = enter.length;
      return run.quiet(arrival, arrival + k);
    },
    commit(v, arrival) {
      const i = spot;
      const span = [arrival, arrival + k];
      run.holders[i] = v;
      run.move(...span);
      return () => {
        run.holders[i] = null;
        run.unmove(span[0], span[1]);
      };
    },
    arrive(v, t) {
      const i = run.holders.indexOf(v);
      const way = stepsAlong(run.enter(run.spots[i]));
      const leg = begin(v.body, 'stall', t, { at: run.id, place: i });
      way.forEach(([x, y], s) => key(leg, t + s + 1, x, y));
      v.place = null;
      const done = Math.max(t + way.length, run.friendIn) + SERVE;
      leg.to = done;
      sim.push(done, DECIDES, v.n, (now) => {
        if (!run.shut) sim.served(v, run, now);
        v.place = {
          cell: run.outCell,
          points: run.leave(run.spots[i]),
          ready: (dep, steps) => run.quiet(dep, dep + steps),
          go: (dep, steps) => {
            run.move(dep, dep + steps);
            run.holders[i] = null;
            run.freeAt[i] = dep + steps + 1;
          },
        };
        sim.think(v, now);
      });
    },
  };
}

export function createBenchRun(sim, thing, index) {
  const run = createBench(thing);
  Object.assign(run, { id: thing.id, index, until: run.until ?? T, after: [], clearAt: Infinity, tile: thing.tile });
  run.gate = thing.gate ?? thing.tile + N;
  run.seats.forEach((seat) => { seat.holder = null; });
  return run;
}

export function benchGoal(sim, run, seat) {
  const spot = run.seats[seat];
  return {
    run,
    more: { why: 'look', at: run.id },
    field: (t) => sim.fields(`b${run.index}.${seat}`, [spot.cell], t),
    suits: () => !spot.holder,
    commit(v) {
      spot.holder = v;
      return () => { spot.holder = null; };
    },
    arrive(v, t) {
      const leg = begin(v.body, 'sit', t, { at: run.id, place: seat });
      const way = stepsAlong(spot.enter);
      way.forEach(([x, y], s) => key(leg, t + s + 1, x, y));
      v.place = null;
      leg.to = t + SIT;
      sim.push(t + SIT, ARRIVALS, v.n, (now) => {
        v.sat = now;
        v.place = { cell: spot.cell, points: spot.leave, go: () => { spot.holder = null; } };
        sim.think(v, now);
      });
    },
  };
}
