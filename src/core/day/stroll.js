/**
 * @file Nothing suits just now: a stroll to a place with a view, a moment to look at it, and on towards the
 * gate. The whole way is held at once, so nobody is left on a path; on the way they look about again.
 */
import { VIEW } from './rules.js';
import { homeGoal } from './choose.js';
import { visible } from './rides.js';
import { rnd } from './rnd.js';

export function strollGoal(sim, v, t) {
  const home = homeGoal(sim, 'look');
  const sights = sim.rides.filter((run) => visible(run, t));
  const run = sights[Math.floor(rnd(v.n, t, 41) * sights.length)];
  if (!run) return home;
  let reached = Infinity;
  return {
    ...home,
    more: { why: 'look', at: run.id },
    /** What they pass on the way, until they have seen it. */
    via: (now) => (now < reached ? { field: sim.fields(run.goal, now), ticks: VIEW, code: run.id } : null),
    reach(tick) { reached = tick; },
  };
}
