/**
 * @file Pip's bubble: one line at a time, a short queue of his own lines, and what was said today in each park. Some
 * lines come in two beats (docs/explaining.md section 2): the second after the first was read aloud or stood there for
 * three seconds, whichever is later.
 */
import { speechBus } from 'pips-engine/audio/speech-bus.js';
import { coachLine } from '../ui/play/coach.js';

/** @typedef {import('./game.js').Desk} Desk */
/** @typedef {Parameters<typeof coachLine>[0]} Event */
/** @typedef {import('../ui/play/coach-hand.js').Gesture} Gesture */
/**
 * `still`: asked when its turn comes, and it is dropped when it answers false. `hand`: what Pip shows with it, or with its
 * second beat when it has one; a function is asked when the line is said.
 * @typedef {{ hand?: Gesture|(() => (Gesture|null)), still?: () => boolean }} How
 */

/** A line stays this long, and at least so long before the next one of Pip's own takes its place. */
const SECONDS = 6;
const AT_LEAST = 3;
/** The lines that come in two beats: what is there, and then what to do about it. */
export const SECOND = Object.freeze({
  back: 'hungry', track: 'trackHow', thirsty: 'thirstyHow', paper: 'paperHow', letters: 'lettersHow', warm: 'warmHow',
  rain: 'rainHow', toilet: 'toiletHow', theme: 'themeHow', train: 'trainHow', water: 'waterHow',
});

/** @param {Desk} desk @param {{ show(gesture: Gesture): void }} hand */
export function createVoice(desk, hand) {
  let left = 0;
  let age = 0;
  /** The device's voice is reading a line. */
  let reading = false;
  speechBus.onChange((now) => { reading = now; });
  /** @type {Set<string>} */
  let said = new Set();
  /** @type {({ event: Event } & How)[]} */
  const queue = [];
  /** The second beat of the line that is in the bubble. @type {({ event: Event } & How)|null} */
  let next = null;
  /** What was said on each day of each island: going home and coming back does not say it again. @type {Map<string, Set<string>>} */
  const heard = new Map();
  /** The refusal that the bubble shows while something is held over red. */
  let warned = '';
  /** The line in the bubble, or the one that stood there last. */
  let last = '';

  const gesture = (how) => (typeof how.hand === 'function' ? how.hand() : how.hand);

  /** Put a line in the bubble now. @param {Event} event @param {string} [why] */
  function speak(event, why) {
    const line = coachLine(event, why);
    left = SECONDS;
    age = 0;
    said.add(event);
    warned = '';
    last = event;
    // Whatever came first is over; a second beat that waited belongs to it.
    next = SECOND[event] && !said.has(SECOND[event]) ? { event: /** @type {Event} */ (SECOND[event]) } : null;
    desk.ui.say(line);
    desk.read(line);
  }

  /** @param {{ event: Event } & How} entry */
  function say(entry) {
    speak(entry.event);
    if (next) Object.assign(next, { hand: entry.hand, still: entry.still });
    else if (entry.hand) {
      const shown = gesture(entry);
      if (shown) hand.show(shown);
    }
  }

  function hush() {
    left = 0;
    warned = '';
    last = '';
    next = null;
    desk.ui.say(null);
  }

  /** The line in the bubble has stood long enough to make way. */
  const ready = () => age >= AT_LEAST && !reading;

  /** The second beat, when its turn has come. @returns {boolean} whether one waits */
  function beat() {
    if (!next) return false;
    if (!ready()) return true;
    const entry = next;
    next = null;
    if (!entry.still || entry.still()) say(entry);
    return true;
  }

  return {
    speak,
    /** Whether it was said today. @param {string} event */
    said: (event) => said.has(event),
    /** A line of Pip's own, when the bubble is free. It is said once a day. @param {Event} event @param {How} [how] */
    tell(event, how = {}) {
      if (said.has(event)) return;
      const n = queue.findIndex((other) => other.event === event);
      queue.splice(n < 0 ? queue.length : n, 1, { event, ...how });
    },
    /** A second beat to the line that was just said, where not every saying of it has one. @param {Event} event @param {How} [how] */
    follow(event, how = {}) {
      if (!said.has(event)) next = { event, ...how };
    },
    beat,
    flush() {
      if (beat() || !queue.length || (left > 0 && !ready())) return;
      const entry = queue.shift();
      if (!entry.still || entry.still()) say(entry);
    },
    /** What still waited is not said. */
    drop() {
      queue.length = 0;
      next = null;
    },
    hush,
    /** The child did what this line asks: it goes, with its second beat. @param {string} event */
    done(event) {
      if (last === event || (last && last === SECOND[event])) hush();
    },
    /**
     * Why what is held cannot stand there: in the bubble at once, read out only on letting go. Nothing takes it back.
     * @param {string} [why]
     */
    warn(why = '') {
      if (why === warned) return;
      if (!why) return hush();
      queue.length = 0;
      next = null;
      left = SECONDS;
      age = 0;
      warned = why;
      last = '';
      desk.ui.say(coachLine('refused', why));
    },
    /** The line in the bubble stays until a tap. */
    hold() {
      left = Infinity;
    },
    /** How long the line has stood, in seconds, and whether it is being read. */
    get age() { return age; },
    get reading() { return reading; },
    /** The words go by themselves (ui/play/say.js); this is how long Pip does not start on something else. @param {number} dt */
    step(dt) {
      age += dt;
      if (left > 0) left -= dt;
    },
    /** What was said in the park that is on the screen. */
    recall() {
      const key = `${desk.island.n} ${desk.island.free} ${desk.park.state.day}`;
      said = heard.get(key) ?? new Set();
      heard.set(key, said);
    },
  };
}
