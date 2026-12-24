/**
 * @file What somebody comes to miss. Each is noticed at its own moment, from what has happened until then,
 * so that nothing put down later changes it.
 */
import { CHECKS, T } from './constants.js';
import { FIRST_DAY_PATIENCE, FORGET, IDLE, PATIENCE } from './rules.js';
import { HOT } from './around.js';
import { posAt } from './move.js';
import { needsOn, firstDay, firstWishes, toiletAfter, comesHungry, missedBy } from './needs.js';

/** So long the picture and the posture show of what is noticed at once, such as the sun or the rain. */
const SHOWN = 8;
/** Somebody thinks of these a while before they are missed, and shows that all along. */
const THOUGHT_OF = new Set(['hungry', 'thirsty', 'toilet']);

export function createChecks(sim) {
  const needs = needsOn(sim.input.day, sim.input.island);
  const { rain } = sim;
  const at = { x: 0, y: 0 };
  const { grace } = firstDay(sim.input) ? FIRST_DAY_PATIENCE : PATIENCE;

  function trouble(v, need, tick) {
    posAt(v.body, tick, at);
    sim.troubles.push({ need, tick, tile: Math.floor(at.y) * 64 + Math.floor(at.x), visitor: v.n });
    if (!v.missed.includes(need)) v.missed.push(need);
    if (!THOUGHT_OF.has(need)) v.moods.push([tick, tick + SHOWN, need]);
  }

  const here = (v, t) => v.came && !v.gone && t < v.until && t < T;

  /** Each need is missed once a day. */
  function miss(v, need, t) {
    if (!v.missed.includes(need)) trouble(v, need, t);
  }

  /** From tick `due` they think of it. It is missed a while later, and forgotten much later. */
  function wish(v, need, due) {
    if (due >= T) return;
    v.wish[need] = due;
    const mood = /** @type {any} */ ([due, Math.min(T, due + FORGET), need]);
    v.moods.push(mood);
    v.open[need] = mood;
    sim.push(due + FORGET, CHECKS, v.n, (now) => {
      if (v.wish[need] !== due || v.open[need] !== mood) return;
      /* Who never looked round in all that time has missed it all the same: no balloon is lost. */
      if (!firstDay(sim.input) && v.goal?.need !== need && here(v, now)) miss(v, need, now);
      delete v.wish[need];
    });
  }

  /** Paper from what they ate goes into a bin that they pass in a while, or onto the ground. */
  function paper(v, t) {
    // Nobody drops paper from a train or a platform: it waits until they are off.
    const doing = v.body.legs[v.body.legs.length - 1].kind;
    if (doing === 'train' || doing === 'platform') {
      sim.push(t + 20, CHECKS, v.n, (now) => here(v, now) && paper(v, now));
      return;
    }
    for (let s = t - 30; s <= t; s += 2) {
      posAt(v.body, s, at);
      if (sim.around.binned(at.x, at.y, s)) return;
    }
    posAt(v.body, t, at);
    sim.litter.push({ tick: t, x: at.x, y: at.y });
    trouble(v, 'paper', t);
  }

  return {
    needs,
    came(v) {
      const first = firstWishes(v, sim.input, needs);
      for (const need of Object.keys(first)) wish(v, need, first[need]);
      if (needs.has('hungry') && comesHungry(v, sim.input)) {
        sim.push(missedBy(v), CHECKS, v.n, (now) => {
          if (v.wish.hungry !== undefined && v.goal?.need !== 'hungry' && here(v, now)) miss(v, 'hungry', now);
        });
      }
    },
    /**
     * Somebody sets off at tick t for something else than what they have been thinking of for a while. Who
     * goes to one stall first has not missed what comes after it.
     */
    without(v, t, going) {
      for (const need of ['toilet', 'hungry', 'thirsty']) {
        if (need === going || v.goal?.need === need) return;
        if (t >= v.wish[need] + grace && here(v, t)) miss(v, need, t);
      }
    },
    /** Somebody found nothing at all to choose, and strolls instead. */
    idled(v, t) {
      if (++v.idle >= IDLE && needs.has('waiting') && here(v, t)) miss(v, 'waiting', t);
    },
    served(v, run, t) {
      const need = run.serves;
      /* Only ever shortened: what was shown before t stays as it was. */
      if (v.open[need]) v.open[need][1] = Math.min(v.open[need][1], t);
      delete v.wish[need];
      v.gladFrom(t);
      if (need === 'thirsty') {
        v.drank = t;
        if (sim.input.kind === 'warm') wish(v, 'thirsty', t + 330);
        const toilet = needs.has('toilet') && toiletAfter(v, sim.input, t);
        if (toilet) wish(v, 'toilet', toilet);
      }
      if (need === 'hungry' && needs.has('paper')) sim.push(t + 56, CHECKS, v.n, (now) => here(v, now) && paper(v, now));
    },
    /** Somebody joins a line at tick t. `leg.off` is set when they get on. */
    joined(v, run, leg, t) {
      const [x, y] = run.line.places[run.line.length - 1];
      const later = (when, need, still) => sim.push(when, CHECKS, v.n, (now) => {
        if (!leg.off && here(v, now) && still(now)) miss(v, need, now);
      });
      if (needs.has('waiting')) later(t + 130, 'waiting', () => true);
      if (sim.input.kind === 'warm' && needs.has('hot') && t < HOT[1] - 75) {
        later(Math.max(t, HOT[0]) + 75, 'hot', (now) => now < HOT[1] && !(v.drank > now - 150) && !sim.around.shaded(x, y, now));
      }
      const wet = rain && needs.has('wet') && !v.umbrella && v.animal !== 'duck' && v.animal !== 'penguin';
      if (wet && t < rain[1] - 10) later(Math.max(t, rain[0]) + 10, 'wet', (now) => now < rain[1] && !sim.around.roofed(x, y, now));
    },
  };
}
