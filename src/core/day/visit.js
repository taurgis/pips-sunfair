/**
 * @file One visitor, from one decision to the next: pick where to go, find the way, and there do what one
 * does there. What somebody picks is in choose.js; this only carries it out.
 */
import { ARRIVALS, DECIDES, RETRY, STROLL } from './constants.js';
import { findWay, setOff, turnWalk } from './move.js';
import { choose, homeGoal } from './choose.js';

/** Sets off for a goal at tick t, from a place or from the way they are on. False when that does not work. */
function go(sim, v, goal, t) {
  const before = v.undo;
  let arrival;
  if (v.place) {
    // Who is still some steps from the path, on the platform of a train, sets off on it that much later.
    const found = findWay(sim, v.n, v.place, goal.field(t), Math.max(t + 1, v.place.earliest ?? 0), 12, goal.suits, goal.off);
    if (!found) return false;
    const undo = goal.commit(v, found.arrival);
    setOff(sim, v.body, v.place, found, goal.more);
    v.place = null;
    v.undo = undo;
    arrival = found.arrival;
  } else {
    before?.();
    if (!turnWalk(sim, v.n, v.body, t, goal.field(t), goal.suits, goal.more, goal.off)) {
      v.undo = v.goal.commit(v, v.arrival);
      return false;
    }
    arrival = v.body.legs[v.body.legs.length - 1].to;
    v.undo = goal.commit(v, arrival);
  }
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

/** Another way to where they are going, when there is one; else they walk on as before. */
export const detour = (sim, v, t) => go(sim, v, v.goal, t);

/** Somebody on the way chooses again at tick t: for `same` goal by another way, or for another one. */
export function turn(sim, v, t, same) {
  const goals = same ? [same, ...choose(sim, v, t)] : choose(sim, v, t);
  for (let i = 0; i < goals.length && i < 5; i++) if (go(sim, v, goals[i], t)) return;
  if (go(sim, v, homeGoal(sim), t)) lookAgain(sim, v, t + STROLL, v.seq);
}

/** Looks for something to do and sets off. True when they are on their way. */
export function decide(sim, v, t) {
  if (v.gone) return true;
  const goals = choose(sim, v, t);
  let taken = null;
  for (let i = 0; i < goals.length && i < 5 && !taken; i++) if (go(sim, v, goals[i], t)) taken = goals[i];
  if (v.came) sim.without(v, t, taken?.need);
  if (taken) return true;
  if (goals.length || !v.place || v.place.outside || v.body.legs.length === 1) return false;
  return stroll(sim, v, t);
}

/** Nothing to do just now: towards the gate, and look around again on the way. */
function stroll(sim, v, t) {
  if (!go(sim, v, homeGoal(sim), t)) return false;
  lookAgain(sim, v, t + STROLL, v.seq);
  return true;
}

function lookAgain(sim, v, at, seq) {
  sim.push(at, DECIDES, v.n, (now) => {
    if (seq !== v.seq || v.gone || now >= v.until) return;
    const goals = choose(sim, v, now).filter((goal) => goal.more.why !== 'look');
    for (let i = 0; i < goals.length && i < 3; i++) if (go(sim, v, goals[i], now)) return;
    lookAgain(sim, v, now + STROLL, seq);
  });
}

/** Decides, and tries again a moment later when nothing works. */
export function think(sim, v, t) {
  if (!decide(sim, v, t)) sim.push(t + (v.body.legs.length === 1 ? STROLL : RETRY), DECIDES, v.n, (now) => think(sim, v, now));
}
