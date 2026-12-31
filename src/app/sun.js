/**
 * @file The sun: dragged, running by itself or faster, and what that asks of the day. When it goes back by itself the
 * day is back at once, and only the picture rolls back to it: the screen reads `shown`, every rule reads `desk.t`.
 */
import { DAY_TICKS, SPEEDS, TICKS_PER_SECOND, UNHURRIED, clampTick } from '../shared/clock.js';

/** At least so many ticks in a second when the sun hastens. */
const HASTE = 12;
/** A step back of fewer ticks than this is not worth watching. */
const WORTH = 5;
/** How long the picture takes to roll back, in seconds: longer for a longer way. */
export const rollSeconds = (ticks) => Math.min(2.4, 1.2 + ticks / 400);

/** @typedef {import('./game.js').Desk} Desk */

/**
 * @param {Desk} desk
 * @param {{ onEvening(): void, onDay(): void, calm?(): boolean, fade?(): void }} hooks `onDay`: the sun left the
 *   evening. `calm`: nothing rolls, and `fade` shows the new moment instead
 */
export function createSun(desk, { onEvening, onDay, calm = () => false, fade = () => {} }) {
  let running = false;
  let dragging = false;
  /** The tick that the sun hastens to, when something has to be over first. @type {number|null} */
  let goal = null;
  /** How many times as fast as by itself it runs: one of `SPEEDS`. */
  let pace = SPEEDS[0];
  /** The picture on its way back: so many ticks ahead of the day when it began, over so many seconds; below 0 it waits. */
  let roll = /** @type {{ ahead: number, long: number, done: number }|null} */ (null);

  function shown() {
    if (!roll) return desk.t;
    const u = Math.max(0, Math.min(1, roll.done / roll.long));
    return Math.min(DAY_TICKS, desk.t + roll.ahead * (1 - u * u * (3 - 2 * u)));
  }

  function speed(times) {
    if (times === pace) return;
    pace = times;
    desk.ui.speed?.(times);
  }

  function run(on) {
    const next = on && desk.t < DAY_TICKS;
    if (next === running) return;
    running = next;
    desk.ui.running(running);
  }

  function set(t) {
    if (t >= goal) goal = null;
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
    get pace() { return pace; },
    /** Whether the picture is on its way back: nothing in the park is pointed at meanwhile. */
    get rolling() { return roll !== null; },
    /** The tick that the screen shows: `desk.t`, or a later one while the picture rolls back to it. */
    get shown() { return shown(); },
    run,
    /** The button for a faster day: a standing sun sets off at the first speed, a running one takes the next. */
    faster() {
      if (desk.t >= DAY_TICKS) return;
      speed(running ? SPEEDS[(SPEEDS.indexOf(pace) + 1) % SPEEDS.length] : SPEEDS[1]);
      run(true);
    },
    /** By itself again. */
    slow: () => speed(SPEEDS[0]),
    /** The picture is where the day is, at once. */
    arrive() {
      roll = null;
    },
    /** @param {number} t @param {'start'|'move'|'end'} phase */
    drag(t, phase) {
      run(false);
      goal = null;
      roll = null;
      dragging = phase !== 'end';
      set(t);
      if (phase === 'move') desk.audio.sfx('sun', { at: clampTick(desk.t) });
      if (phase === 'end') settle();
    },
    /**
     * The sun goes somewhere by itself, such as to a balloon. Back, it is seen to go.
     * @param {number} t
     * @param {{ jump?: boolean, long?: number, hold?: number }} [how] jump: without rolling, as at the end of a day.
     *   long: how long the roll takes, in seconds. hold: it starts only after so many seconds, for a view on its way
     */
    turn(t, { jump = false, long = 0, hold = 0 } = {}) {
      const from = shown();
      run(false);
      speed(SPEEDS[0]);
      goal = null;
      roll = null;
      set(t);
      settle();
      const ahead = from - desk.t;
      if (jump || ahead <= WORTH) return;
      if (calm()) {
        fade();
        desk.ui.turnedBack?.();
      } else roll = { ahead, long: long || rollSeconds(ahead), done: -hold };
    },
    /** What is busy ends first: the sun hastens to there, and then does what it did. @param {number} t */
    hasten(t) {
      if (t > desk.t && t < DAY_TICKS) goal = t;
    },
    /** A new day or another park: nothing is carried along. */
    restart() {
      run(false);
      speed(SPEEDS[0]);
      goal = null;
      roll = null;
      dragging = false;
      desk.t = 0;
      desk.seen = 0;
    },
    /** @param {number} dt seconds */
    step(dt) {
      if (!desk.plan) return;
      // The sun is heard going down the day, and waits until the picture is there.
      if (roll) {
        roll.done += dt;
        if (roll.done > 0) desk.audio.sfx('sun', { at: clampTick(shown()) });
        if (roll.done >= roll.long) roll = null;
        return;
      }
      if (goal !== null) set(Math.min(goal, desk.t + dt * Math.max(HASTE, (goal - desk.t) * 3)));
      else if (!running) return;
      else {
        const before = desk.t;
        set(before + dt * TICKS_PER_SECOND * pace);
        if (before < UNHURRIED && desk.t >= UNHURRIED) speed(SPEEDS[0]);
      }
      if (desk.t >= DAY_TICKS) {
        run(false);
        onEvening();
      }
    },
  };
}
