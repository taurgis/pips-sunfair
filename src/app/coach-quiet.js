/**
 * @file When Pip's story may move the view (docs/onboarding.md section 2). Never while something is in the child's hand
 * or chosen by them, while they drag or draw, or right after they touched the screen: it waits and comes afterwards.
 */

/** @typedef {import('./game.js').Desk} Desk */

/** So long after the last touch the view is the child's, in seconds. */
const QUIET = 3;

/** @param {Desk} desk */
export function createQuiet(desk) {
  /** The fingers that are on the screen. @type {Set<number>} */
  const down = new Set();
  let since = QUIET;

  return {
    /** A finger lands. @param {{ pointerId?: number, isPrimary?: boolean }} event */
    down({ pointerId, isPrimary }) {
      // The first on an empty screen: whatever is still counted was lost on the way.
      if (isPrimary) down.clear();
      down.add(pointerId);
      since = 0;
    },
    /** A finger leaves. @param {{ pointerId?: number }} event */
    up({ pointerId }) {
      down.delete(pointerId);
      since = 0;
    },
    key() {
      since = 0;
    },
    /** @param {number} dt seconds */
    step(dt) {
      since += dt;
    },
    /** @param {boolean} [asked] the child asked for this view with a tap: then that tap is no reason to wait */
    free: (asked = false) => !desk.building.holds && !desk.sun.dragging && (asked || (down.size === 0 && since >= QUIET)),
  };
}
