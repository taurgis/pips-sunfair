/**
 * @file Works out days one after the other. A stand-in until package DY: in a small step on the page,
 * without a worker.
 */
import { planDay } from '../core/day/index.js';

/** @returns {import('../contracts.js').DayMaker} */
export function createDayMaker() {
  let asked = 0;
  let busy = false;
  return {
    /** A newer question makes an older one void: its promise never settles. */
    ask(input) {
      asked += 1;
      const mine = asked;
      busy = true;
      return new Promise((resolve) => {
        setTimeout(() => {
          if (mine !== asked) return;
          const maker = planDay(input);
          maker.end();
          busy = false;
          resolve(maker.result());
        }, 0);
      });
    },
    get busy() { return busy; },
    dispose() {
      asked += 1;
      busy = false;
    },
  };
}
