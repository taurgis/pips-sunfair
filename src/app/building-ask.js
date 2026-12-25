/** @file Asking the park for something and what comes after it, and the sun that stands still while something is built. */
import { clampTick } from '../shared/clock.js';
import { showBoats } from './boats-say.js';

/** @typedef {import('./game.js').Desk} Desk */

/**
 * @param {Desk} desk
 * @param {() => void} draw the strip and the bench again
 */
export function createAsk(desk, draw) {
  /** When building stopped a sun that ran: the tick at which it stood. */
  let paused = null;
  // The sun stands between two ticks while it runs; the park takes and saves whole ones only.
  const now = () => Math.floor(clampTick(desk.t));

  return {
    now,
    pause() {
      if (desk.sun.running) paused = desk.t;
      desk.sun.run(false);
    },
    /** With empty hands a sun that ran goes on, unless it was moved meanwhile. @param {boolean} busy */
    resume(busy) {
      if (busy || paused === null) return;
      if (paused === desk.t) desk.sun.run(true);
      paused = null;
    },
    forgetPause() {
      paused = null;
    },
    /** One step back, or that step forward again. @param {'undo'|'redo'} way */
    step(way) {
      desk.ui.undoLit?.(false);
      if (!desk.park[way]()) return;
      desk.view.changed();
      desk.audio.sfx(way);
      desk.keep();
      desk.replan(now());
      desk.ui.stepped?.();
      draw();
    },
    /** @returns {{ made: number[] }|false} the answer when it was done */
    ask(what, sound = 'build', heard = {}) {
      const tick = now();
      const answer = desk.park.ask(what, tick);
      if (answer.ok === false) {
        desk.say('refused', answer.why);
        desk.audio.sfx('no');
        if (answer.why === 'boats') showBoats(desk, what, answer.where);
        return false;
      }
      desk.hush();
      // Undo lights up when something was taken away, until the next thing is done.
      desk.ui.undoLit?.(what.do === 'remove' || what.do === 'unpath' || what.do === 'dry');
      desk.ui.stepped?.();
      desk.view.changed(answer.made.length ? answer.made : undefined);
      desk.audio.sfx(sound, heard);
      desk.keep();
      const ready = desk.replan(tick);
      // Somebody is on it or at it: they finish, and the sun hastens to the moment at which the last one is out.
      if (what.do === 'remove' || (what.do === 'move' && answer.made[0] !== what.id)) {
        Promise.resolve(ready).then(() => desk.sun.hasten(desk.plan?.stands?.(what.id)[1] ?? 0));
      }
      draw();
      return answer;
    },
  };
}
