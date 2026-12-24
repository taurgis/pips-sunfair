/**
 * @file The whole day, worked out ahead. A stand-in until package DY: ten visitors walk from the gate to a ride,
 * ride it and walk back, and without a food stall by noon some of them are hungry.
 */
import { createStubPlan } from './stub-plan.js';

/** @typedef {import('../../contracts.js').DayInput} DayInput */

/**
 * @param {DayInput} input
 * @returns {{ step(): boolean, end(): void, result(): import('../../contracts.js').DayPlan }} `step` is true when done
 */
export function planDay(input) {
  let plan = null;
  const step = () => {
    plan ??= createStubPlan(input);
    return true;
  };
  return { step, end: step, result: () => (step(), plan) };
}

/** A plan as it goes from the worker to the page. DY packs it in typed arrays. */
export const pack = (plan) => ({ input: plan.input });
export const unpack = (packed) => planDay(packed.input).result();
