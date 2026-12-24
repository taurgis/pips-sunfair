/**
 * @file One visitor, from one decision to the next: pick where to go, find the way, and there do what one
 * does there. What somebody picks is in choose.js; this only carries it out.
 */
import { ARRIVALS, DECIDES } from './constants.js';
import { RETRY, STROLL, TRIES } from './rules.js';
import { findWay, setOff, turnWalk } from './move.js';
import { choose, homeGoal } from './choose.js';
import { strollGoal } from './stroll.js';

/** Sets off for a goal at tick t, from a place or from the way they are on, with or without a stop on it. */
function start(sim, v, goal, t, stop) {
  const before = v.undo;
  let arrival;
  if (v.place) {
    // Who is still some steps from the path, on the platform of a train, sets off on it that much later.
    const from = Math.max(t + 1, v.place.earliest ?? 0);
    const found = findWay(sim, v.n, v.place, goal.field(t), from, v.place.tries ?? goal.tries ?? TRIES, goal.suits, goal.off, stop);
    if (!found) return false;
    const undo = goal.commit(v, found.arrival);
    setOff(sim, v.body, v.place, found, goal.more);
    v.place = null;
    v.undo = undo;
    arrival = found.arrival;
  } else {
    before?.();
    if (!turnWalk(sim, v.n, v.body, t, goal.field(t), goal.suits, goal.more, goal.off, stop)) {
      /* Back to what it was: what a goal notes when it suits is for the arrival that was kept. */
      v.goal.suits?.(v.arrival);
      v.undo = v.goal.commit(v, v.arrival);
      return false;
    }
    arrival = v.body.legs[v.body.legs.length - 1].to;
    v.undo = goal.commit(v, arrival);
  }
  if (stop) goal.reach?.(v.body.legs[v.body.legs.length - 1].steps[0][0]);
  v.goal = goal;
  v.arrival = arrival;
  const seq = ++v.seq;
  sim.push(arrival, ARRIVALS, v.n, (now) => {
    if (seq !== v.seq) return;
    v.undo = null;
    goal.arrive(v, now);
  });
  return true;
}

/** Sets off for a goal, past what it wants to show on the way when that can be done. */
function go(sim, v, goal, t) {
  const via = goal.via?.(t);
  return start(sim, v, goal, t, via) || Boolean(via) && start(sim, v, goal, t, null);
}

/** Another way to where they are going, when there is one; else they walk on as before. */
export const detour = (sim, v, t) => go(sim, v, v.goal, t);

/** Somebody on their way stands a moment to look and then goes on to `goal`. False when that does not work out. */
export const lookFirst = (sim, v, t, goal, stop) => start(sim, v, goal, t, stop);

/** Somebody on the way chooses again at tick t: for `same` goal by another way, or for another one. */
export function turn(sim, v, t, same) {
  const goals = same ? [same, ...choose(sim, v, t)] : choose(sim, v, t);
  if (first(sim, v, t, goals)) return;
  if (go(sim, v, homeGoal(sim, 'look'), t)) lookAgain(sim, v, t + STROLL, v.seq);
}

/** The first of these that there is a way to, or null: every stall that is wanted, and then a few others. */
function first(sim, v, t, goals) {
  let others = 0;
  for (const goal of goals) {
    if (!goal.need && ++others > 5) break;
    if (go(sim, v, goal, t)) return goal;
  }
  return null;
}

/** Looks for something to do and sets off. True when they are on their way. */
export function decide(sim, v, t) {
  if (v.gone) return true;
  const goals = choose(sim, v, t);
  const taken = first(sim, v, t, goals);
  if (v.came) sim.without(v, t, taken?.need);
  if (taken) {
    if (taken.run?.spec) v.idle = 0;
    return true;
  }
  if (goals.length || !v.place || v.place.outside || v.body.legs.length === 1) return false;
  return stroll(sim, v, t);
}

/** Nothing to do just now: to a view and towards the gate, and look around again on the way. */
function stroll(sim, v, t) {
  if (!go(sim, v, strollGoal(sim, v, t), t)) return false;
  sim.idled(v, t);
  lookAgain(sim, v, t + STROLL, v.seq);
  return true;
}

function lookAgain(sim, v, at, seq) {
  sim.push(at, DECIDES, v.n, (now) => {
    if (seq !== v.seq || v.gone || now >= v.until) return;
    const goals = choose(sim, v, now).filter((goal) => goal.more.why !== 'look');
    if (!first(sim, v, now, goals)) lookAgain(sim, v, now + STROLL, seq);
  });
}

/** Decides, and tries again a moment later when nothing works. */
export function think(sim, v, t) {
  if (!decide(sim, v, t)) sim.push(t + (v.body.legs.length === 1 ? STROLL : RETRY), DECIDES, v.n, (now) => think(sim, v, now));
}
