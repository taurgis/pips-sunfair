/** @file What happens at a stall and on a bench: the way there, being served or sitting, and leaving. */
import { N } from '../../shared/iso.js';
import { ARRIVALS, DECIDES, FRIEND, FRIENDS, T } from './constants.js';
import { FIRST_DAY_SERVE, SERVE, SIT } from './rules.js';
import { firstDay } from './needs.js';
import { begin, key, newBody, stepsAlong } from './trail.js';
import { createStall, moveAlong } from './stalls.js';
import { createBench } from './benches.js';
import { goalOf } from './fields.js';
import { findWay, setOff } from './move.js';
import { ANIMALS } from '../../shared/animals.js';

export function createStallRun(sim, thing, spec, index) {
  const run = createStall(thing, spec);
  run.id = thing.id;
  run.index = index;
  run.goal = goalOf([run.inCell]);
  run.until ??= T;
  run.holders = run.spots.map(() => null);
  /** For each place at the counter: the tick from which it is free again. */
  run.freeAt = run.spots.map(() => -1);
  run.after = [];
  run.clearAt = Infinity;
  run.outAt = 0;
  run.shut = Boolean(thing.shut);
  if (!spec.friend) run.friendIn = run.opens;
  else if (!run.shut) sim.push(run.opens, FRIENDS, index, (t) => friendComes(sim, run, t));
  return run;
}

/**
 * Somebody from the bench takes the stall. In the morning they stand there already, and in a stall that is put down
 * they come up from behind the counter: from the first tick after it, for up to that tick nothing changes.
 */
function friendComes(sim, run, t) {
  /* What stood here before is still being left: nobody walks into it. */
  if (run.after.some((old) => !(old.clearAt <= t))) {
    if (t + 8 < run.until) sim.push(t + 8, FRIENDS, run.index, (now) => friendComes(sim, run, now));
    return;
  }
  const friend = { n: sim.friends.length, animal: ANIMALS[(run.id * 5 + 2) % ANIMALS.length], at: run.id, body: newBody() };
  if (t === 0 || t === run.opens) {
    const from = t && t + 1;
    sim.friends.push(friend);
    run.friendIn = from;
    run.keeper = friend;
    const leg = begin(friend.body, 'stall', from, { at: run.id });
    key(leg, from, run.friend[0], run.friend[1]);
    leg.to = T;
    return;
  }
  const points = run.enter(run.friend);
  const place = { cell: sim.gate(run.index + friend.n), points: null };
  const free = (arrival) => run.quiet(moveAlong(points, arrival));
  const found = findWay(sim, FRIEND + friend.n, place, sim.fields(run.goal, t), t + 1, 12, free, true);
  if (!found) {
    if (t + 8 < run.until) sim.push(t + 8, FRIENDS, run.index, (now) => friendComes(sim, run, now));
    return;
  }
  sim.friends.push(friend);
  run.keeper = friend;
  setOff(sim, friend.body, place, found, { at: run.id });
  const a = found.arrival;
  const move = moveAlong(points, a);
  run.move(move);
  run.friendIn = move.to;
  const leg = begin(friend.body, 'stall', a, { at: run.id });
  stepsAlong(points).forEach(([x, y], i) => key(leg, a + i + 1, x, y));
  leg.to = T;
}

/** Who is in front of a stall that has gone, or on the way to it: when the last one has left, the ground is free. */
function emptied(run, t) {
  /* Who was handled last is not who is out last: one turns back while another still steps away. */
  run.outAt = Math.max(run.outAt, t);
  if (run.gone && !run.keeper && run.holders.every((v) => !v)) run.clearAt = run.outAt;
}

/** The stall goes: the friend walks home as soon as the way down is free. */
export function closeStall(sim, run, t) {
  run.shut = true;
  run.gone = true;
  const friend = run.keeper;
  if (!friend) {
    emptied(run, t);
    return;
  }
  const leave = (now) => {
    const place = { cell: run.outCell, points: run.leave(run.friend), ...stepsOut(run, run.friend) };
    const found = findWay(sim, FRIEND + friend.n, place, sim.homeField(now), now + 1, 8);
    if (found) {
      setOff(sim, friend.body, place, found, { why: 'home' });
      /* Their day ends where they leave the park. */
      friend.gone = true;
      run.keeper = null;
      emptied(run, found.a);
    } else if (now < T) sim.push(now + 6, FRIENDS, run.index, leave);
  };
  sim.push(run.friendIn < Infinity ? Math.max(t, run.friendIn) : t, FRIENDS, run.index, leave);
}

/** Whoever leaves this spot of a stall, or the friend: when they can, and that they do. */
const stepsOut = (run, spot) => ({
  ready: (dep) => run.quiet(moveAlong(run.leave(spot), dep)),
  go: (dep) => run.move(moveAlong(run.leave(spot), dep)),
});

export const sells = (run, t) => !run.shut && t >= run.opens && t < run.until && run.friendIn < Infinity && run.after.every((old) => old.clearAt <= t);

/** A way to a free place at the counter. */
export function stallGoal(sim, run, why, need) {
  let spot = -1;
  let move = null;
  return {
    run,
    need,
    off: true,
    more: { why, at: run.id },
    field: (t) => sim.fields(run.goal, t),
    suits(arrival) {
      spot = run.spots.findIndex((at, i) => !run.holders[i] && run.freeAt[i] < arrival);
      if (spot < 0) return false;
      move = moveAlong(run.enter(run.spots[spot]), arrival);
      return run.quiet(move);
    },
    commit(v) {
      const i = spot;
      const mine = move;
      run.holders[i] = v;
      /* Who finds no other way takes the place back, also at a stall that has gone: it is not free after all. */
      run.clearAt = Infinity;
      run.move(mine);
      return () => {
        run.holders[i] = null;
        run.unmove(mine);
        emptied(run, sim.now);
      };
    },
    arrive(v, t) {
      const i = run.holders.indexOf(v);
      const way = stepsAlong(run.enter(run.spots[i]));
      const leg = begin(v.body, 'stall', t, { at: run.id, place: i });
      way.forEach(([x, y], s) => key(leg, t + s + 1, x, y));
      v.place = null;
      const served = firstDay(sim.input) ? FIRST_DAY_SERVE : SERVE;
      const done = run.gone ? t + way.length : Math.max(t + way.length, run.friendIn) + served;
      leg.to = done;
      sim.push(done, DECIDES, v.n, (now) => {
        if (!run.shut) sim.served(v, run, now);
        const out = stepsOut(run, run.spots[i]);
        v.place = {
          cell: run.outCell,
          points: run.leave(run.spots[i]),
          ready: out.ready,
          go: (dep, steps) => {
            out.go(dep);
            run.holders[i] = null;
            run.freeAt[i] = dep + steps + 1;
            emptied(run, dep + steps);
          },
        };
        sim.think(v, now);
      });
    },
  };
}

export function createBenchRun(sim, thing, index) {
  const run = createBench(thing);
  Object.assign(run, { id: thing.id, index, until: run.until ?? T, after: [], clearAt: Infinity, outAt: 0, tile: thing.tile });
  run.gate = thing.gate ?? thing.tile + N;
  run.seats.forEach((seat) => {
    seat.holder = null;
    seat.goal = goalOf([seat.cell]);
  });
  return run;
}

export function closeBench(sim, run, t) {
  run.gone = true;
  if (run.seats.every((seat) => !seat.holder)) run.clearAt = Math.max(run.outAt, t);
}

const vacate = (run, spot, t) => {
  spot.holder = null;
  run.outAt = Math.max(run.outAt, t);
  if (run.gone && run.seats.every((seat) => !seat.holder)) run.clearAt = run.outAt;
};

/** `stay(v, t)`: for who means to sit longer, asked each time they would get up. */
export function benchGoal(sim, run, seat, stay) {
  const spot = run.seats[seat];
  return {
    run,
    off: true,
    more: { why: 'look', at: run.id },
    field: (t) => sim.fields(spot.goal, t),
    /* Who sat there before has stood up and gone by then. */
    suits: (arrival) => !spot.holder && spot.freeAt < arrival,
    commit(v) {
      spot.holder = v;
      run.clearAt = Infinity;
      return () => vacate(run, spot, sim.now);
    },
    arrive(v, t) {
      const leg = begin(v.body, 'sit', t, { at: run.id, place: seat });
      const way = stepsAlong(spot.enter);
      way.forEach(([x, y], s) => key(leg, t + s + 1, x, y));
      v.place = null;
      const up = run.gone ? t + way.length : t + SIT;
      leg.to = up;
      sim.push(up, ARRIVALS, v.n, function rise(now) {
        if (!run.gone && now < T && (stay?.(v, now) || (v.guest && sim.keeps(v, run, now)))) {
          leg.to = now + SIT;
          sim.push(leg.to, ARRIVALS, v.n, rise);
          return;
        }
        v.sat = now;
        v.place = {
          cell: spot.cell,
          points: spot.leave,
          go(dep, steps) {
            spot.freeAt = dep + steps;
            vacate(run, spot, dep + steps);
          },
        };
        sim.think(v, now);
      });
    },
  };
}
