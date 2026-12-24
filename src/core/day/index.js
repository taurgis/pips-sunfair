/**
 * @file The whole day, worked out ahead from the park: decision by decision in order of time, so that the
 * same park gives the same day everywhere, and nothing before a change ever moves.
 */
import { createPacker } from './pack.js';
import { readPlan } from './read.js';
import { createSim } from './sim.js';

export { buffers } from './pack.js';

/** @typedef {import('../../contracts.js').DayInput} DayInput */

/** So many ways, decisions or packed bodies are one small step. */
const WAYS = 3;
const DECISIONS = 6;
const BODIES = 8;

/**
 * @param {DayInput} input
 * @returns {{ step(): boolean, end(): void, result(): import('../../contracts.js').DayPlan }} `step` is true when done
 */
export function planDay(input) {
  let sim = null;
  let warm = false;
  let packer = null;
  let plan = null;
  const step = () => {
    if (plan) return true;
    if (!sim) sim = createSim(input);
    else if (!warm) warm = sim.warm(WAYS);
    else if (!packer) {
      if (sim.run(DECISIONS)) packer = createPacker(sim);
    } else if (packer.step(BODIES)) plan = readPlan(packer.result());
    return Boolean(plan);
  };
  const end = () => {
    while (!step());
  };
  return { step, end, result: () => (end(), plan) };
}

/** A plan as it goes from the worker to the page: plain data and typed arrays. */
export const pack = (plan) => /** @type {any} */ (plan).packed;
export const unpack = (packed) => readPlan(packed);
