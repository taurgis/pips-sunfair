/**
 * @file Works out days one after the other: in a worker, or where there is none in small steps on the page.
 * A newer question makes an older one void.
 */
import { planDay, unpack } from '../core/day/index.js';
import { inSlices } from './slices.js';

/** So long the page works before it draws again, without a worker. */
const SLICE = 4;

/** A new worker, or null where there is none. */
async function spawnWorker() {
  if (typeof Worker !== 'function') return null;
  const { default: DayWorker } = await import('./day.worker.js?worker');
  return new DayWorker();
}

/** Says when somebody stands elsewhere at the tick up to which nothing may have changed. */
function check(before, after, tick) {
  const a = /** @type {any} */ ({});
  const b = /** @type {any} */ ({});
  for (let n = 0; n < before.count; n++) {
    const one = before.where(n, tick, a);
    const two = after.where(n, tick, b);
    if (Boolean(one) !== Boolean(two) || (one && (a.x !== b.x || a.y !== b.y))) {
      console.warn(`day: visitor ${n} stands elsewhere at tick ${tick}, before a change`);
      return;
    }
  }
}

/**
 * @param {{ spawn?: () => Promise<any> }} [with_]
 * @returns {import('../contracts.js').DayMaker}
 */
export function createDayMaker({ spawn = spawnWorker } = {}) {
  let asked = 0;
  let busy = false;
  /** The question that waits for its answer. */
  let waiting = null;
  let last = null;
  /** A promise of the worker, or of null when the page has to do it itself. */
  let worker = null;

  function answer(question, plan) {
    if (question.id !== asked) return;
    busy = false;
    waiting = null;
    if (last && question.later !== undefined) check(last, plan, question.later);
    last = plan;
    question.resolve(plan);
  }

  function failed(question, error) {
    if (question.id !== asked) return;
    busy = false;
    waiting = null;
    question.reject(error);
  }

  function onPage(question) {
    try {
      inSlices(planDay(question.input), {
        ms: SLICE,
        again: (next) => setTimeout(next, 0),
        stale: () => question.id !== asked,
        done: (plan) => answer(question, plan),
        failed: (error) => failed(question, error),
      });
    } catch (error) {
      failed(question, error);
    }
  }

  /** The worker does not come up or has died: from now on the page does the work itself. */
  function giveUp(made) {
    made?.terminate();
    worker = Promise.resolve(null);
    if (waiting) onPage(waiting);
  }

  function start() {
    return spawn().then((made) => {
      if (!made) return null;
      made.onmessage = ({ data }) => {
        if (data.id !== waiting?.id) return;
        if (data.error) failed(waiting, new Error(data.error));
        else answer(waiting, unpack(data.packed));
      };
      made.onerror = () => giveUp(made);
      return made;
    }, () => null);
  }

  return {
    /** A newer question makes an older one void: its promise never settles. */
    ask(input, later) {
      asked += 1;
      busy = true;
      return new Promise((resolve, reject) => {
        const question = { id: asked, input, later, resolve, reject };
        waiting = question;
        worker ??= start();
        worker.then((made) => {
          if (question.id !== asked) return;
          if (made) made.postMessage({ id: question.id, input });
          else onPage(question);
        });
      });
    },
    get busy() { return busy; },
    dispose() {
      asked += 1;
      busy = false;
      waiting = null;
      worker?.then((made) => made?.terminate());
      worker = null;
    },
  };
}
