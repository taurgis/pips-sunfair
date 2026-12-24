/** @file The sun: dragged, running by itself, and what that asks of the day. */
import { DAY_TICKS, TICKS_PER_SECOND, clampTick } from '../shared/clock.js';

/** @typedef {import('./game.js').Desk} Desk */

/** @param {Desk} desk @param {{ onEvening(): void, onDay(): void }} hooks `onDay`: the sun left the evening */
export function createSun(desk, { onEvening, onDay }) {
  let running = false;
  let dragging = false;

  function run(on) {
    const next = on && desk.t < DAY_TICKS;
    if (next === running) return;
    running = next;
    desk.ui.running(running);
  }

  function set(t) {
    desk.t = Math.max(0, Math.min(DAY_TICKS, t));
    desk.seen = Math.max(desk.seen, desk.t);
  }

  /** The child let go of the sun here: what was put down later comes along (design.md section 3). */
  function settle() {
    const tick = clampTick(desk.t);
    if (desk.park.turnedTo(tick)) {
      desk.keep();
      desk.replan(tick);
    }
    if (tick >= DAY_TICKS) onEvening();
    else onDay();
  }

  return {
    get running() { return running; },
    get dragging() { return dragging; },
    run,
    /** @param {number} t @param {'start'|'move'|'end'} phase */
    drag(t, phase) {
      run(false);
      dragging = phase !== 'end';
      set(t);
      if (phase === 'move') desk.audio.sfx('sun', { at: clampTick(desk.t) });
      if (phase === 'end') settle();
    },
    /** The sun goes somewhere by itself, such as to a balloon. @param {number} t */
    turn(t) {
      run(false);
      set(t);
      settle();
    },
    /** A new day or another park: nothing is carried along. */
    restart() {
      run(false);
      dragging = false;
      desk.t = 0;
      desk.seen = 0;
    },
    /** @param {number} dt seconds */
    step(dt) {
      if (!running || !desk.plan) return;
      set(desk.t + dt * TICKS_PER_SECOND);
      if (desk.t >= DAY_TICKS) {
        run(false);
        onEvening();
      }
    },
  };
}
