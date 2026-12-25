/** @file The light: the picture of what comes, and the edge of the tiles that it takes. It is a question to `park.can`. */
import { sizeOf } from './building-find.js';

/** @typedef {import('./game.js').Desk} Desk */
/** @typedef {import('../contracts.js').Face} Face */
/** What letting go would do, the middle of the place that it would take, and a stall or thing as it would stand there. */
/** @typedef {{ ask: import('../contracts.js').Ask|null, middle?: [number, number], stands?: import('../contracts.js').Thing, ways?: number[] }} Lit */

/**
 * @param {Desk} desk
 * @param {ReturnType<typeof import('../input/marks.js').createMarks>} marks
 * @param {ReturnType<typeof import('./building-friend.js').createFriend>} friend
 */
export function createLight(desk, marks, friend) {
  /** The way that what is lit looks. @type {Face} */
  let facing = 0;
  const onScreen = (u, v, high = 0) => desk.painter.toScreen(u, v, high);

  /** @param {Face} [face] */
  function show(kind, x, y, fits, face = 0) {
    facing = face;
    desk.view.ghost({ kind, x, y, fits, ...(face ? { face } : {}) });
    const [w, h] = sizeOf(kind, face);
    marks.lot(() => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([u, v]) => onScreen(u, v)), fits);
  }

  return {
    get facing() { return facing; },
    show,
    /** Lights the place where it would come. @param {any} what @param {string} kind @returns {Lit} */
    ask(what, kind) {
      let answer = desk.park.can(what);
      // Without a friend the place is still shown: letting go asks whether one may move over.
      if (answer.ok === false && answer.why === 'no-friend') answer = desk.park.can(friend.moving(what) ?? what);
      const lot = answer.ok ? answer.lot : undefined;
      if (lot) show(kind, lot.x, lot.y, true, lot.face);
      else {
        const [w, h] = sizeOf(kind, what.face);
        show(kind, Math.round(what.x - w / 2), Math.round(what.y - h / 2), answer.ok, what.face);
      }
      if (answer.ok === false && answer.where) marks.over(answer.where, onScreen);
      const stands = answer.ok && answer.stands ? { stands: answer.stands, ways: answer.ways } : {};
      return { ask: what, ...stands, ...(lot ? { middle: /** @type {[number, number]} */ ([lot.x + lot.w / 2, lot.y + lot.h / 2]) } : {}) };
    },
  };
}
