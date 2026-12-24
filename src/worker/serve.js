/** @file What the worker does with what it is asked: one day at a time, and the newest question wins. */
import { buffers, pack, planDay } from '../core/day/index.js';
import { inSlices } from './slices.js';

/** So long the worker works before it listens again. */
const SLICE = 12;

/**
 * @param {(answer: { id: number, packed?: any, error?: string }, give?: ArrayBufferLike[]) => void} send
 * @param {(next: () => void) => void} again
 * @returns {(question: { id: number, input: import('../contracts.js').DayInput }) => void}
 */
export function serveDays(send, again) {
  let newest = 0;
  return ({ id, input }) => {
    newest = id;
    const failed = (error) => send({ id, error: String(error) });
    try {
      inSlices(planDay(input), {
        ms: SLICE,
        again,
        stale: () => id !== newest,
        done: (plan) => {
          const packed = pack(plan);
          send({ id, packed }, buffers(packed));
        },
        failed,
      });
    } catch (error) {
      failed(error);
    }
  };
}
