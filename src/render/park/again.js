/**
 * @file Pictures that did not come are asked for again: after a while, longer each time, and when there is internet again.
 */
const FIRST_MS = 3000;
const LAST_MS = 60_000;

/** @param {() => void} run asks once more */
export function createAgain(run) {
  let wait = FIRST_MS;
  let timer = 0;
  let waiting = false;

  function stop() {
    if (!waiting) return;
    waiting = false;
    window.clearTimeout(timer);
    window.removeEventListener('online', go);
  }

  function go() {
    stop();
    run();
  }

  return {
    /** Something is missing. */
    later() {
      if (waiting) return;
      waiting = true;
      window.addEventListener('online', go);
      // Without internet only that it is back is worth a try.
      if (window.navigator.onLine === false) return;
      timer = window.setTimeout(go, wait);
      wait = Math.min(wait * 2, LAST_MS);
    },
    /** All of it is here. */
    done() {
      stop();
      wait = FIRST_MS;
    },
    /** What is asked for anew needs no second one asking. */
    stop,
    /** Whether something is missing. */
    get waiting() {
      return waiting;
    },
  };
}
