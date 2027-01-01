/**
 * @file A tap on the sea or on drawn water: rings spread from the finger, with a soft splash (docs/water.md section 2).
 * Only for a tap that did nothing else: one that chose something, or draws with a path or a coaster in hand, is left as it is.
 */

/** @typedef {import('./game.js').Desk} Desk */

/** Quick taps are all seen, but not all heard: so long between two splashes, in milliseconds. */
const REST = 500;

/** @param {Desk} desk @param {() => number} [clock] in milliseconds */
export function createSplash(desk, clock = () => performance.now()) {
  let heard = -Infinity;
  /** After what the tap did. @param {number} sx @param {number} sy */
  return (sx, sy) => {
    if (desk.building.holds || desk.building.drawing || !desk.view.splash?.(sx, sy)) return;
    if (clock() - heard < REST) return;
    heard = clock();
    desk.audio.sfx('water', { count: 1 });
  };
}
