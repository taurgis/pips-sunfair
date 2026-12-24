// iOS can come back from another app saying "running" while the clock stands still (WebKit 263627).
// Suspending and resuming wakes it.

/** A running clock that has not moved for this long is stuck; after a try, wait before the next. */
const STALL_MS = 1000;
const STALL_RETRY_MS = 5000;

/**
 * @param {() => number} now milliseconds, by a clock that always runs
 * @param {() => boolean} wanted whether something should be heard
 * @param {() => void} wake
 */
export function createClockWatch(now, wanted, wake) {
  /** The audio clock as last seen, when it last moved, and when it was last shaken. */
  let seen = 0;
  let movedAt = 0;
  let shakenAt = -Infinity;
  return {
    begin() {
      movedAt = now();
    },
    look(ctx) {
      const time = now();
      if (ctx.state !== 'running' || !wanted() || ctx.currentTime !== seen) {
        seen = ctx.currentTime;
        movedAt = time;
        return;
      }
      if (time - movedAt < STALL_MS || time - shakenAt < STALL_RETRY_MS) return;
      shakenAt = time;
      ctx.suspend?.()?.then(() => {
        if (wanted()) wake();
      })?.catch?.(() => {});
    },
  };
}
