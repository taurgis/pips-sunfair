/** @file When Pip speaks, and for how long (the words and the pointing are ui/play/coach.js). */
import { coachLine } from '../ui/play/coach.js';

/** @typedef {import('./game.js').Desk} Desk */
const SECONDS = 6;

/** @param {Desk} desk */
export function createCoach(desk) {
  let left = 0;

  function hush() {
    left = 0;
    desk.ui.say(null);
  }

  return {
    hush,
    /** @param {Parameters<typeof coachLine>[0]} event @param {string} [why] */
    say(event, why) {
      const line = coachLine(event, why);
      left = SECONDS;
      desk.ui.say(line);
      desk.read(line);
    },
    /** @param {number} dt seconds */
    step(dt) {
      if (left <= 0) return;
      left -= dt;
      if (left <= 0) hush();
    },
  };
}
