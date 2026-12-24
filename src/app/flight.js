/**
 * @file The view goes to a place by itself, such as to a balloon or along with somebody: it glides there, softly.
 * In calm motion it does not fly: the park fades in at the new place.
 */

/** A second takes this much of the way that is left, as an exponent. */
const PACE = 5;
/** Closer than this, in tiles, it has arrived. */
const THERE = 0.01;

/**
 * @param {ReturnType<typeof import('./camera.js').createCamera>} camera
 * @param {{ calm: () => boolean, fade: () => void }} hooks `fade`: show the park softly at its new place
 * @returns {ReturnType<typeof import('./camera.js').createCamera> & { step(dt: number): void }}
 */
export function createFlight(camera, { calm, fade }) {
  const goal = { x: 0, y: 0 };
  let flying = false;

  return {
    value: camera.value,
    centre(x, y) {
      goal.x = x;
      goal.y = y;
      const far = Math.hypot(x - camera.value.x, y - camera.value.y);
      if (!calm()) {
        flying = far > THERE;
        return;
      }
      // Following somebody moves a little each time; only a jump is faded.
      if (far > 2) fade();
      flying = false;
      camera.centre(x, y);
    },
    home(width) {
      flying = false;
      camera.home(width);
    },
    pan(dx, dy) {
      flying = false;
      camera.pan(dx, dy);
    },
    zoom(factor, fromMiddleX, fromMiddleY) {
      flying = false;
      camera.zoom(factor, fromMiddleX, fromMiddleY);
    },
    step(dt) {
      if (!flying) return;
      const { x, y } = camera.value;
      const part = 1 - Math.exp(-PACE * dt);
      camera.centre(x + (goal.x - x) * part, y + (goal.y - y) * part);
      if (Math.hypot(goal.x - camera.value.x, goal.y - camera.value.y) < THERE) flying = false;
    },
  };
}
