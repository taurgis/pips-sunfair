/**
 * @file The start of the first day (docs/onboarding.md section 2), once for each save: Pip says who he is, the view
 * shows the animals that wait at the gate, and goes out again for the first choice. A tap anywhere skips all of it, and
 * does what it does.
 */
import { frame } from './coach-frame.js';

/** @typedef {import('./game.js').Desk} Desk */

/** Each of the first two pictures stays at least this long, and as long as its words are read, in seconds. */
const STAYS = 4;
/** How close the view comes to Pip: he is more than a fifth of the screen high. And at most to the gate, on a phone and a tablet. */
const CLOSE = () => Math.max(1.5, window.innerHeight / 260);
const GATE = () => (window.innerWidth < 700 ? 1.5 : 2);

/**
 * Nothing that only day one can tell was done on any island of this save, and nothing stands in this park.
 * @param {Desk} desk
 */
export function fresh(desk) {
  const { day, island, rides, things } = desk.park.state;
  const marks = desk.state().save.islands.map((one) => one?.help ?? {});
  return day === 1 && island === 'home' && !rides.length && !things.length && desk.t === 0
    && !marks.some((help) => help.hello === 9 || help.stall === 9 || help.balloon === 9);
}

/**
 * @param {Desk} desk
 * @param {{ speak(event: 'hello'|'gate'|'welcome'): void, voice: { age: number, reading: boolean }, mark(name: string): void }} pip
 */
export function createHello(desk, { speak, voice, mark }) {
  /** 0: not running. 1 to 3: the picture that is there or comes next. */
  let step = 0;
  /** Where the child looked before. @type {{ x: number, y: number, zoom: number }|null} */
  let home = null;

  const over = () => voice.age >= STAYS && !voice.reading;

  /** The animals that wait, and Pip. @returns {[number, number][]} */
  function waiting() {
    /** @type {[number, number][]} */
    const places = [];
    const spot = /** @type {any} */ ({});
    for (let n = 0; n < desk.plan.count; n++) if (desk.plan.where(n, desk.t, spot)) places.push([spot.x, spot.y]);
    return places;
  }

  function begin() {
    desk.view.pipGreet?.(true);
    const pip = desk.plan.pip?.(desk.t, /** @type {any} */ ({}));
    if (pip) desk.camera.to(pip.x, pip.y, CLOSE());
    speak('hello');
    mark('hello');
    step = 2;
  }

  function gate() {
    const places = waiting();
    if (places.length) {
      const at = frame(desk, places, { closest: GATE() });
      desk.camera.to(at.x, at.y, at.zoom);
    }
    speak('gate');
    step = 3;
  }

  /** @param {boolean} [skipped] then the view is back at once: what the child taps next is where it sees it */
  function end(skipped = false) {
    step = 0;
    desk.view.pipGreet?.(false);
    if (home && skipped) desk.camera.home(window.innerWidth, window.innerHeight, home);
    else if (home) desk.camera.to(home.x, home.y, home.zoom);
    home = null;
  }

  return {
    get running() { return step > 0; },
    /** Once the day is there to look at. */
    start() {
      step = 1;
      home = null;
    },
    /** Another park, or another day. */
    reset() {
      step = 0;
      home = null;
      desk.view.pipGreet?.(false);
    },
    /** A tap or a key: all of it is skipped. @returns {boolean} whether there was something to skip */
    skip() {
      if (!step) return false;
      mark('hello');
      end(true);
      return true;
    },
    step() {
      if (!step || !desk.plan) return;
      // Somebody chose a ride already, however that was done: nothing is left to explain.
      if (desk.park.state.rides.length) {
        mark('hello');
        end();
      } else if (step === 1) {
        // The view that the child was given, with the tray and the buttons of this day there.
        home = { ...desk.camera.value };
        begin();
      } else if (!over()) return;
      else if (step === 2) gate();
      else {
        end();
        speak('welcome');
      }
    },
  };
}
