/**
 * @file The view comes closer to the animal of the story, calmly, and goes back again; a ring goes with the animal,
 * so that a child sees that it is the same one. In calm motion the view cuts. A child that pinches the park keeps it,
 * and while the view is the child's (coach-quiet.js) nothing moves it.
 */
import { isCalm } from '../ui/base/calm.js';

/** @typedef {import('./game.js').Desk} Desk */
/** @typedef {() => ({ x: number, y: number, whole?: boolean }|null)} Spot a place in tiles, asked on every frame. `whole`: exactly there */

/** How close, on a phone and on a tablet. */
const CLOSE = () => (window.innerWidth < 700 ? 1.1 : 1.5);
/** A second takes this much of the way that is left, as an exponent. */
const PACE = 2.5;

/**
 * @param {Desk} desk
 * @param {ReturnType<typeof import('../ui/play/coach-glad.js').createRing>} ring
 * @param {(asked: boolean) => boolean} free whether the view may move now
 */
export function createGaze(desk, ring, free) {
  /** The child asked for the view that is under way. */
  let asked = false;
  /** The zoom to go back to; null when the view is the child's. @type {number|null} */
  let home = null;
  /** The zoom that was given last: another one comes from the child's fingers. */
  let given = 0;
  let close = false;
  /** @type {Spot|null} what stays in the middle */
  let middle = null;
  /** @type {Spot|null} what the ring is round */
  let ringed = null;
  let last = '';
  /** The last move of the view was a glide of ours, which may still be under way. */
  let gliding = false;

  function view(nearer, to, wanted) {
    asked = wanted;
    const { zoom } = desk.camera.value;
    if (home !== null && Math.abs(zoom - given) > 0.001) home = null;
    home ??= zoom;
    given = zoom;
    close = nearer;
    middle = to;
    last = '';
  }

  /** @param {number} dt seconds */
  function move(dt) {
    const { value } = desk.camera;
    if (home === null) return;
    if (Math.abs(value.zoom - given) > 0.001) {
      home = null;
      return;
    }
    if (!free(asked)) return;
    const goal = close ? CLOSE() : home;
    const at = middle?.();
    const where = at ? `${at.x.toFixed(2)} ${at.y.toFixed(2)}` : last;
    // The buttons of what was only just put down do not travel along.
    if (value.zoom !== goal || where !== last) desk.building.tidy();
    value.zoom += (goal - value.zoom) * (isCalm() ? 1 : 1 - Math.exp(-PACE * dt));
    if (Math.abs(goal - value.zoom) < 0.005) value.zoom = goal;
    given = value.zoom;
    // Only when it has moved: while the sun stands, a child can push the park.
    if (at && where !== last) {
      if (at.whole) desk.camera.to(at.x, at.y, /** @type {any} */ (null));
      else desk.camera.show(at.x, at.y);
      gliding = true;
    }
    last = where;
    if (!close && !middle && value.zoom === home) home = null;
  }

  return {
    /** Closer, with `to` in the middle. @param {Spot} to @param {boolean} [wanted] the child asked for it */
    look(to, wanted = false) {
      view(true, to, wanted);
    },
    /** As far as the child had it, with `to` in the middle if there is one. @param {Spot|null} [to] @param {boolean} [wanted] */
    back(to = null, wanted = false) {
      if (to || home !== null) view(false, to, wanted);
    },
    /** The child touched the screen: a glide stops where it is, and what was asked for before waits like the rest. */
    touched() {
      asked = false;
      if (!gliding) return;
      desk.camera.pan(0, 0);
      gliding = false;
      last = '';
    },
    /** The ring goes round this from now on; null takes it away. @param {Spot|null} on */
    mark(on) {
      ringed = on;
      if (!on) ring.hide();
    },
    reset() {
      asked = false;
      home = null;
      middle = null;
      ringed = null;
      ring.hide();
    },
    /** @param {number} dt seconds */
    step(dt) {
      move(dt);
      const on = ringed?.();
      if (on) ring.put(desk.painter.toScreen(on.x, on.y, 0.45), desk.camera.value.zoom);
      else ring.hide();
    },
  };
}
