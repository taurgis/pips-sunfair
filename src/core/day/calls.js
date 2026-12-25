/**
 * @file What makes somebody who is on the way look up: a ride that has just opened, which the nearest ones turn
 * round for, a stall that is put down, for those who want just that, and a ride that calls on the hour, which those
 * near it stop to watch.
 */
import { CHANGES, DECIDES, T } from './constants.js';
import { CALLING_RIDES, FIRST_LOOK, PATIENCE, SIGHT } from './rules.js';
import { sees } from './choose.js';
import { rideGoal, visible } from './rides.js';
import { sells, stallGoal } from './serve.js';
import { posAt } from './move.js';
import { lookFirst } from './visit.js';

const HOUR = 100;

/** Somebody who is on a path at tick t, with a way still ahead. */
function walking(v, t) {
  if (!v.came || v.gone || v.place) return null;
  const leg = v.body.legs[v.body.legs.length - 1];
  return leg.kind === 'walk' && t >= leg.cellsAt && t < leg.to ? leg : null;
}

/** The nearest who walk to another ride and would like this one turn round at once: at most one round of them. */
function opened(sim, run, t) {
  if (t >= run.until || t >= T) return;
  if (!visible(run, t)) {
    sim.push(t + 1, CHANGES, run.index, (now) => opened(sim, run, now));
    return;
  }
  const near = [];
  for (const v of sim.visitors) {
    const leg = walking(v, t);
    if (!leg || !v.goal.run?.spec || v.goal.run === run || !sees(v, run)) continue;
    const far = sim.fields(run.goal, t)[leg.cells[t - leg.from]];
    if (far <= SIGHT) near.push({ v, far });
  }
  near.sort((a, b) => a.far - b.far || a.v.n - b.v.n);
  let turned = 0;
  for (const { v, far } of near) {
    const goal = rideGoal(sim, run, 'new');
    if (turned >= run.spec.seats || !goal.inTime(t + 2 + far, v.until)) continue;
    if (lookFirst(sim, v, t, goal, { ticks: FIRST_LOOK, code: run.id }) || lookFirst(sim, v, t, goal, null)) turned++;
  }
}

/** Why somebody goes to a stall, by what it helps against. */
const WHY = /** @type {const} */ ({ hungry: 'food', thirsty: 'drink', toilet: 'toilet' });

/**
 * A stall is put down: who walks near it and wants just that by now turns round at once, the nearest first, as many
 * as there are places at its counter. Nobody leaves a line for it or another stall.
 */
function helped(sim, run, t) {
  const need = run.serves;
  if (!WHY[need] || !sells(run, t)) return;
  const near = [];
  for (const v of sim.visitors) {
    const leg = walking(v, t);
    if (!leg || !(v.wish[need] <= t) || v.goal.need) continue;
    const far = sim.fields(run.goal, t)[leg.cells[t - leg.from]];
    if (far <= PATIENCE.reach) near.push({ v, far });
  }
  near.sort((a, b) => a.far - b.far || a.v.n - b.v.n);
  for (const { v } of near) {
    const goal = stallGoal(sim, run, WHY[need], need);
    if (!lookFirst(sim, v, t, goal, { ticks: FIRST_LOOK, code: run.id })) lookFirst(sim, v, t, goal, null);
  }
}

/** Those who walk near it stop and look up; who is in a hurry for a stall walks on. */
function called(sim, run, call, t) {
  if (!visible(run, t)) return;
  const at = { x: 0, y: 0 };
  for (const v of sim.visitors) {
    if (!walking(v, t) || v.goal.need) continue;
    posAt(v.body, t, at);
    const dx = at.x - run.mid[0];
    const dy = at.y - run.mid[1];
    if (dx * dx + dy * dy <= call.near * call.near) lookFirst(sim, v, t, v.goal, { ticks: call.ticks, code: run.id });
  }
}

export function createCalls(sim) {
  /* After everything else of that tick: the friend is there by then, and who decides just now has decided. */
  for (const run of sim.stalls) if (run.opens > 0) sim.push(run.opens, DECIDES, -1 - run.index, (t) => helped(sim, run, t));
  for (const run of sim.rides) {
    if (run.opens > 0) sim.push(run.opens, CHANGES, run.index, (t) => opened(sim, run, t));
    const call = CALLING_RIDES[run.ride.kind];
    if (!call) continue;
    for (let hour = HOUR; hour <= T; hour += HOUR) sim.push(hour - call.before, CHANGES, run.index, (t) => called(sim, run, call, t));
  }
}
