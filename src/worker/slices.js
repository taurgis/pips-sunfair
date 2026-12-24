/**
 * @file A day worked out in slices, so that whoever does it stays free in between: the page to draw, the
 * worker to hear a newer question.
 */

/**
 * @param {{ step(): boolean, result(): any }} maker a day being worked out (core/day)
 * @param {Object} how
 * @param {number} how.ms so long is one slice
 * @param {(next: () => void) => void} how.again runs `next` a moment later
 * @param {() => boolean} how.stale true when a newer question has come: then this one is dropped
 * @param {(plan: any) => void} how.done
 * @param {(error: unknown) => void} how.failed
 * @param {() => number} [how.now] in ms
 */
export function inSlices(maker, { ms, again, stale, done, failed, now = () => performance.now() }) {
  const slice = () => {
    if (stale()) return;
    try {
      const until = now() + ms;
      let ready = false;
      do ready = maker.step();
      while (!ready && now() < until);
      if (ready) done(maker.result());
      else again(slice);
    } catch (error) {
      failed(error);
    }
  };
  again(slice);
}
