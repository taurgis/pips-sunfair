// Riding along: wind and rails that follow the speed, the clack of the lift, the hiss of the brakes.
// `speed` is 0 (standing) to 1 (the fastest a coaster goes).

import { noise, tone, whoosh } from '../steps.js';
import { createBed } from './bed.js';

const clamp01 = (value) => Math.min(1, Math.max(0, Number(value) || 0));

const WIND_LEVEL = 0.094;
const RAIL_LEVEL = 0.066;
const CLACK_LEVEL = 2.4;
const JOINT_LEVEL = 0.47;

const clack = (rng) => [
  noise(0, 0.02, 1700 + rng() * 200, 0.42),
  tone(0.002, 0.06, 240, 150, 0.1),
  noise(0.09, 0.015, 2600, 0.2),
];
const joint = (rng) => [noise(0, 0.02, 900 + rng() * 250, 0.3), tone(0.03, 0.04, 190, 120, 0.05)];
const hiss = () => [whoosh(0, 0.9, 5200, 2600, 0.24, 0.7)];
/** The short sounds of a ride along, each with its level, for the tests. */
export const ALONG_PLANS = {
  clack: { plan: clack, level: CLACK_LEVEL },
  joint: { plan: joint, level: JOINT_LEVEL },
  brake: { plan: hiss, level: 1 },
};

export function createRide(ctx, destination, budget, queue, rng) {
  const wind = createBed(ctx, destination, budget, 'wind', { type: 'bandpass', freq: 700, q: 0.5 });
  const rails = createBed(ctx, destination, budget, 'rails', { type: 'bandpass', freq: 420, q: 1.1 });
  const state = { speed: null, lift: false, brake: false };
  let next = null;
  let braked = false;

  return {
    /** @param {number|null} speed null: not riding */
    set(speed, { lift = false, brake = false } = {}) {
      state.speed = speed === null ? null : clamp01(speed);
      state.lift = Boolean(lift);
      state.brake = Boolean(brake);
    },
    get riding() {
      return state.speed !== null;
    },
    tick(until) {
      const speed = state.speed ?? 0;
      // On the lift it is quiet but for the chain: then comes the top, and then the wind.
      const rush = state.lift ? 0.08 : speed;
      wind.set(rush > 0.05 ? WIND_LEVEL * rush * rush : 0, 400 + 1500 * rush);
      rails.set(!state.lift && speed > 0.03 ? RAIL_LEVEL * speed : 0, 300 + 500 * speed);
      if (state.speed === null || speed < 0.03) next = null;
      else {
        next ??= ctx.currentTime + 0.05;
        if (next < ctx.currentTime - 0.5) next = ctx.currentTime;
        while (next < until) {
          queue.add(state.lift ? clack(rng) : joint(rng), next, destination, state.lift ? CLACK_LEVEL : JOINT_LEVEL, 'along');
          next += state.lift ? 0.22 + 0.3 * (1 - speed) : 0.12 + 0.5 * (1 - speed);
        }
      }
      if (state.brake && !braked) queue.add(hiss(), ctx.currentTime, destination, 1, 'along');
      braked = state.brake;
    },
    stop() {
      wind.stop();
      rails.stop();
      next = null;
      braked = false;
    },
  };
}
