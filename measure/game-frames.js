/** Timing for the game's own pictures (game.js): each run lasts a set time, so that the whole page stays short on a slow device too. */
import { nextFrame } from './frames.js';

/** Watches the screen on its own; the call gives the longest wait between two pictures since it began, in ms. */
export function watch() {
  let last = performance.now(), longest = 0, on = true;
  const look = () => {
    const now = performance.now();
    longest = Math.max(longest, now - last);
    last = now;
    if (on) requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
  return () => {
    on = false;
    return Math.max(longest, performance.now() - last);
  };
}

/**
 * Pictures for about `ms`, at least `least` and at most `most`. `draw` is told how far the run is, in ms, and the number of the picture.
 * Gives the pictures a second, our own work for one (the mean: Safari rounds its clock to a millisecond) and the longest wait.
 */
export async function timed(draw, { ms = 1200, most = 60, least = 10 } = {}) {
  await nextFrame();
  let last = await nextFrame(), work = 0, slow = 0, n = 0;
  const first = last;
  while (n < least || (last - first < ms && n < most)) {
    const from = performance.now();
    draw(last - first, n);
    work += performance.now() - from;
    const now = await nextFrame();
    slow = Math.max(slow, now - last);
    last = now;
    n++;
  }
  return { fps: (n * 1000) / (last - first), work: work / n, slow, n };
}

/** A run in a few characters: pictures a second, then our own work and the longest wait in ms. */
export const cell = (r) => `${Math.round(r.fps)} ${r.work < 10 ? r.work.toFixed(1) : Math.round(r.work)}/${Math.round(r.slow)}`;

export const sec = (ms) => (ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`);
