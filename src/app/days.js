/**
 * @file The day of the park on the screen, asked anew after every change. Only the answer to the last question is taken,
 * and until it is there the day on the screen is that of the park before the change: whoever counts waits (`working`).
 */
import { report } from 'pips-engine/app/guard.js';

/** @typedef {import('../contracts.js').DayPlan} DayPlan */

/** @param {() => boolean} isOpen */
export function createDays(isOpen) {
  let asked = 0;
  let answered = 0;

  return {
    /** From a change until its day is there, or could not be worked out. */
    get working() { return answered !== asked; },
    /** @param {() => Promise<DayPlan>} question @param {(plan: DayPlan) => void} take */
    ask(question, take) {
      asked += 1;
      const mine = asked;
      return question().then((plan) => {
        if (mine !== asked || !isOpen()) return;
        answered = mine;
        take(plan);
      }, (error) => {
        // The day of before stays: nobody waits for one that will not come.
        if (mine === asked) answered = mine;
        report(error);
      });
    },
    /** The park is left: what is under way is of no use. */
    drop() {
      asked += 1;
      answered = asked;
    },
  };
}
