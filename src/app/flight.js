/**
 * @file The view goes to a place by itself, such as to a balloon or along with somebody: it glides there, softly.
 * It can come closer or go further on the way. In calm motion it does not fly: the park fades in at the new place.
 */

/** A second takes this much of the way that is left, as an exponent. */
const PACE = 5;
/** Closer than this, in tiles, it has arrived. */
const THERE = 0.01;

/**
 * @param {ReturnType<typeof import('./camera.js').createCamera>} camera
 * @param {{ calm: () => boolean, fade: () => void }} hooks `fade`: show the park softly at its new place
 * @returns {ReturnType<typeof import('./camera.js').createCamera> & {
 *   step(dt: number): void, show(x: number, y: number): void, to(x: number, y: number, zoom: number): void }}
 */
export function createFlight(camera, { calm, fade }) {
  const goal = { x: 0, y: 0, /** Null: as close as it is. @type {number|null} */ zoom: null };
  let flying = false;

  function go(x, y, zoom) {
    Object.assign(goal, { x, y, zoom });
    const far = Math.hypot(x - camera.value.x, y - camera.value.y);
    const nearer = zoom === null ? 0 : Math.abs(zoom - camera.value.zoom);
    if (!calm()) {
      flying = far > THERE || nearer > THERE;
      return;
    }
    // Following somebody moves a little each time; only a jump is faded.
    if (far > 2 || nearer > 0.05) fade();
    flying = false;
    if (zoom !== null) camera.value.zoom = zoom;
    camera.centre(x, y);
  }

  return {
    value: camera.value,
    centre: (x, y) => go(x, y, null),
    framed: (x, y) => camera.framed(x, y),
    /** The game looks at a place: with open land round it. */
    show: (x, y) => go(...camera.framed(x, y), null),
    to: go,
    home(width, height, at) {
      flying = false;
      camera.home(width, height, at);
    },
    within(box) {
      camera.within(box);
    },
    pan(dx, dy) {
      flying = false;
      camera.pan(dx, dy);
    },
    zoom(factor, fromMiddleX, fromMiddleY) {
      flying = false;
      camera.zoom(factor, fromMiddleX, fromMiddleY);
    },
    around(fromMiddleX, fromMiddleY, run) {
      camera.around(fromMiddleX, fromMiddleY, run);
    },
    step(dt) {
      if (!flying) return;
      const { x, y } = camera.value;
      const part = 1 - Math.exp(-PACE * dt);
      camera.centre(x + (goal.x - x) * part, y + (goal.y - y) * part);
      if (goal.zoom !== null) camera.value.zoom += (goal.zoom - camera.value.zoom) * part;
      const near = goal.zoom === null || Math.abs(goal.zoom - camera.value.zoom) < THERE;
      if (Math.hypot(goal.x - camera.value.x, goal.y - camera.value.y) < THERE && near) flying = false;
    },
  };
}
