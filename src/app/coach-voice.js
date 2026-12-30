/** @file Pip's bubble: one line at a time, a short queue of his own lines, and what was said today in each park. */
import { coachLine } from '../ui/play/coach.js';

/** @typedef {import('./game.js').Desk} Desk */
/** @typedef {Parameters<typeof coachLine>[0]} Event */
/** @typedef {import('../ui/play/coach-hand.js').Gesture} Gesture */

/** A line stays this long, and at least so long before the next one of Pip's own takes its place. */
const SECONDS = 6;
const AT_LEAST = 3;

/** @param {Desk} desk @param {{ show(gesture: Gesture): void }} hand */
export function createVoice(desk, hand) {
  let left = 0;
  let age = 0;
  /** @type {Set<string>} */
  let said = new Set();
  /** @type {{ event: Event, hand?: Gesture, still?: () => boolean }[]} */
  const queue = [];
  /** What was said on each day of each island: going home and coming back does not say it again. @type {Map<string, Set<string>>} */
  const heard = new Map();
  /** The refusal that the bubble shows while something is held over red. */
  let warned = '';

  /** Put a line in the bubble now. @param {Event} event @param {string} [why] */
  function speak(event, why) {
    const line = coachLine(event, why);
    left = SECONDS;
    age = 0;
    said.add(event);
    warned = '';
    desk.ui.say(line);
    desk.read(line);
  }

  function hush() {
    left = 0;
    warned = '';
    desk.ui.say(null);
  }

  return {
    speak,
    /** Whether it was said today. @param {string} event */
    said: (event) => said.has(event),
    /** A line of Pip's own, when the bubble is free. It is said once a day. @param {Event} event */
    tell(event, how = {}) {
      if (said.has(event)) return;
      const n = queue.findIndex((other) => other.event === event);
      queue.splice(n < 0 ? queue.length : n, 1, { event, ...how });
    },
    flush() {
      if (!queue.length || (left > 0 && age < AT_LEAST)) return;
      const next = queue.shift();
      if (next.still && !next.still()) return;
      speak(next.event);
      if (next.hand) hand.show(next.hand);
    },
    /** What still waited is not said. */
    drop() {
      queue.length = 0;
    },
    hush,
    /**
     * Why what is held cannot stand there: in the bubble at once, read out only on letting go. Nothing takes it back.
     * @param {string} [why]
     */
    warn(why = '') {
      if (why === warned) return;
      if (!why) return hush();
      queue.length = 0;
      left = SECONDS;
      age = 0;
      warned = why;
      desk.ui.say(coachLine('refused', why));
    },
    /** The line in the bubble stays until a tap. */
    hold() {
      left = Infinity;
    },
    /** The words go by themselves (ui/play/say.js); this is how long Pip does not start on something else. @param {number} dt */
    step(dt) {
      if (left <= 0) return;
      left -= dt;
      age += dt;
    },
    /** What was said in the park that is on the screen. */
    recall() {
      const key = `${desk.island.n} ${desk.island.free} ${desk.park.state.day}`;
      said = heard.get(key) ?? new Set();
      heard.set(key, said);
    },
  };
}
