/** @file What the weather and the evening of today tell the screen and the ears: the shower, and the fireworks. */
import { burstsBetween, fireworksDuring, showerOf, weatherAt } from '../render/sky/index.js';

/** @typedef {import('./game.js').Desk} Desk */

/** @param {Desk} desk */
export function createDayAir(desk) {
  let plan = null;
  let shower = /** @type {[number, number] | null} */ (null);
  const weather = weatherAt(null, 0);
  let last = 0;
  /** A finger came during the fireworks: what stepped back for them is back until they are over. */
  let touched = false;
  globalThis.window?.addEventListener?.('pointerdown', () => {
    if (fireworksDuring(desk.t)) touched = true;
  }, true);

  /** While the fireworks go, the balloons over the park fade out and the building buttons step back (shower.css). */
  function stepBack() {
    const showing = fireworksDuring(desk.t);
    if (!showing) touched = false;
    desk.ui.root?.classList?.toggle('play--fireworks', showing && !touched);
  }

  function today() {
    if (desk.plan !== plan) {
      plan = desk.plan;
      shower = showerOf(plan?.input);
    }
    return shower;
  }

  return {
    /** The ticks between which it rains today, or null. */
    get shower() {
      return today();
    },
    /**
     * On every frame: how hard it rains, a soft sound for each rocket that bursts while the sun runs, and the screen
     * makes room for the fireworks.
     */
    sound() {
      stepBack();
      desk.audio.day(desk.t, desk.park.state.kind, { rain: weatherAt(today(), desk.t, weather).rain });
      // Not when the sun jumps or is dragged: only as the evening goes by.
      if (desk.sun.running && burstsBetween(last, desk.t)) desk.audio.sfx('firework');
      last = desk.t;
    },
  };
}
