// What the park round you has planned: single steps, each scheduled only just before it sounds, so
// that the voice budget knows what really sounds together.

import { playEffect, stepLength } from '../effects.js';

export function createQueue(ctx, budget) {
  let waiting = [];
  return {
    /** A plan that starts at `at`, into `destination`, `level` times as loud. `owner` can drop it again. */
    add(plan, at, destination, level = 1, owner = null) {
      for (const step of plan) {
        const scaled = step.type === 'note' ? { ...step, vel: step.vel * level } : { ...step, peak: step.peak * level };
        waiting.push({ step: scaled, at: at + step.at, destination, owner });
      }
    },
    /** Schedule what starts before `until`. */
    flush(until) {
      const later = [];
      for (const item of waiting) {
        if (item.at >= until) later.push(item);
        else if (item.at >= ctx.currentTime - 0.1) {
          const start = Math.max(item.at, ctx.currentTime);
          if (budget.acquire(start, start + stepLength(item.step), false)) {
            playEffect(ctx, item.destination, [{ ...item.step, at: 0 }], start);
          }
        }
      }
      waiting = later;
    },
    drop(owner) {
      waiting = waiting.filter((item) => item.owner !== owner);
    },
    clear() {
      waiting = [];
    },
  };
}
