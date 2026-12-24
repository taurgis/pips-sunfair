/**
 * @file Heavy work in small steps, one a frame: making a shader program, bringing a piece of a picture to the graphics
 * chip. So the screen never stands still for long. A step that fails does not stop the others.
 */

/** @param {(run: () => void) => void} [soon] calls back before the next frame */
export function createJobs(soon = (run) => window.requestAnimationFrame(run)) {
  /** @type {{ run: () => unknown, done: (value: unknown) => void, failed: (error: unknown) => void }[]} */
  const waiting = [];
  let asked = false;

  function step() {
    asked = false;
    const job = waiting.shift();
    if (!job) return;
    try {
      job.done(job.run());
    } catch (error) {
      job.failed(error);
    }
    ask();
  }

  function ask() {
    if (asked || !waiting.length) return;
    asked = true;
    soon(step);
  }

  return {
    /** @param {() => unknown} run @returns {Promise<unknown>} */
    add(run) {
      return new Promise((done, failed) => {
        waiting.push({ run, done, failed });
        ask();
      });
    },
  };
}
