/**
 * @file What a child sees right after laying a train: the strip closes, the view glides until the whole railway is in
 * it, the kettle whistles and the train does a lap of honour (render/trains/lap.js). A sun that ran waits for the lap,
 * so nobody walks into it, and the day knows nothing of it.
 */
import { readTrain } from '../core/train/index.js';
import { HEIGHT_PX, fromPixel, toPixel } from '../shared/iso.js';
import { isCalm } from '../ui/base/calm.js';

/** @typedef {import('./game.js').Desk} Desk */

/** Room that the view keeps free at the left, at the right where round buttons stand, and above and below, in pixels. */
const LEFT = 20;
const RIGHT = 80;
const BARS = 100;
/** How tall a train and its stops stand above the rails, in tiles of height. */
const TALL = 2;
const FARTHEST = 0.2;
/** Of the way that is left to the new closeness, what one picture takes. */
const PART = 0.08;
/** The kettle whistles as it pulls away, this long after the finger let go, in ms. */
const WHISTLE = 600;
/** While a finger draws, the sun waits this much longer, in ms. */
const LATER = 500;

/**
 * The middle of these rails in the flat picture, and how close the view may be so that all of them are in it. Rails
 * with heights of their own (a coaster's) count with those. `seen`: where a place lies in a turned view.
 */
export function viewOf({ line }, width, height, zoom, seen = (x, y) => [x, y]) {
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  for (let k = 0; k <= line.n; k++) {
    const i = k % line.x.length;
    const [x, y] = toPixel(...seen(line.x[i], line.y[i]));
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y - (line.h ? line.h[i] + 1 : TALL) * HEIGHT_PX);
    bottom = Math.max(bottom, y);
  }
  const fits = Math.min((width - LEFT - RIGHT) / Math.max(1, right - left), (height - 2 * BARS) / Math.max(1, bottom - top));
  // It only steps back: a child who looks closely at a small loop stays as close.
  const near = Math.max(FARTHEST, Math.min(zoom, fits));
  return { middle: fromPixel((left + right) / 2 + (RIGHT - LEFT) / 2 / near, (top + bottom) / 2), zoom: near };
}

/**
 * @param {Desk} desk
 * @param {{ close: () => void, busy: () => boolean }} hands `close`: puts the strip away; `busy`: a line is being drawn
 */
export function createHonour(desk, { close, busy }) {
  let frame = 0;
  let whistle = 0;
  let waiting = 0;
  /** The tick at which a sun that ran stands until the lap is over. @type {number|null} */
  let owed = null;

  /** Comes closer or steps back softly; a child who pinches meanwhile has the last word. */
  function near(goal) {
    const { value } = desk.camera;
    if (isCalm()) {
      value.zoom = goal;
      return;
    }
    let mine = value.zoom;
    const step = () => {
      frame = 0;
      if (value.zoom !== mine) return;
      value.zoom = Math.abs(goal - mine) < 0.004 ? goal : mine + (goal - mine) * PART;
      mine = value.zoom;
      if (mine !== goal) frame = window.requestAnimationFrame(step);
    };
    step();
  }

  function goOn() {
    if (busy()) {
      waiting = window.setTimeout(goOn, LATER);
      return;
    }
    // Not when the child has taken the sun in their own hands.
    if (owed !== null && !desk.sun.running && desk.t === owed) desk.sun.run(true);
    owed = null;
  }

  /** The view glides to these rails and steps back until all of them are in it. */
  function see(rails) {
    if (frame) window.cancelAnimationFrame(frame);
    const view = viewOf(rails, window.innerWidth, window.innerHeight, desk.camera.value.zoom, desk.painter.seen);
    desk.camera.centre(...desk.painter.back?.(...view.middle) ?? view.middle);
    near(view.zoom);
  }

  function drop() {
    if (frame) window.cancelAnimationFrame(frame);
    if (whistle) window.clearTimeout(whistle);
    if (waiting) window.clearTimeout(waiting);
    frame = whistle = waiting = 0;
  }

  return {
    see,
    /**
     * @param {{ id: number }} made the train or coaster that was just laid
     * @param {{ rails?: any, sound?: any }} [how] `rails`: where it lies, for a coaster; `sound`: as it sets off
     */
    show(made, { rails = readTrain(/** @type {any} */ (made), desk.park.state.paths), sound = 'train-whistle' } = {}) {
      drop();
      close();
      const seconds = desk.view.lap?.(made.id) ?? 0;
      if (!seconds) return;
      see(rails);
      if (sound) whistle = window.setTimeout(() => desk.audio.sfx(sound), WHISTLE);
      if (desk.sun.running) {
        desk.sun.run(false);
        owed = desk.t;
      }
      if (owed !== null) waiting = window.setTimeout(goOn, seconds * 1000);
    },
    /** Another park, or none. */
    reset() {
      drop();
      owed = null;
    },
  };
}
