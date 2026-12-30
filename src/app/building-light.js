/**
 * @file The light: the picture of what comes, and the tiles that it takes, green where it fits and red with a cross where
 * not. It is a question to `park.can`.
 */
import { sizeOf } from './building-find.js';

/** @typedef {import('./game.js').Desk} Desk */
/** @typedef {import('../contracts.js').Face} Face */
/** What letting go would do, the tiles that are lit and, where it fits, their middle and a stall or thing as it would stand there. */
/** @typedef {{ ask: import('../contracts.js').Ask|null, kind?: string, lot?: import('../contracts.js').Lot, middle?: [number, number],
 *   stands?: import('../contracts.js').Thing, ways?: number[] }} Lit */
/** Where something new did not fit: it stays there, red, and the finger takes it on from there. */
/** @typedef {{ at: [number, number], kind: string, lot: import('../contracts.js').Lot }} Left */

/**
 * @param {Desk} desk
 * @param {ReturnType<typeof import('../input/marks.js').createMarks>} marks
 * @param {ReturnType<typeof import('./building-friend.js').createFriend>} friend
 */
export function createLight(desk, marks, friend) {
  /** The way that what is lit looks. @type {Face} */
  let facing = 0;
  /** @type {Left|null} */
  let left = null;
  const onScreen = (u, v, high = 0) => desk.painter.toScreen(u, v, high);
  const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([u, v]) => onScreen(u, v));

  /** @param {Face} [face] @param {[number, number][]} [blocked] the tiles that are in the way */
  function show(kind, x, y, fits, face = 0, blocked = []) {
    facing = face;
    if (fits) desk.warn?.();
    desk.view.ghost({ kind, x, y, fits, ...(face ? { face } : {}) });
    const [w, h] = sizeOf(kind, face);
    marks.lot(() => corners(x, y, w, h), fits, false, () => blocked.map(([u, v]) => corners(u, v, 1, 1)));
  }

  return {
    dark() {
      desk.view.ghost(null);
      marks.lot();
      desk.warn?.();
    },
    get facing() { return facing; },
    get left() { return left; },
    set left(next) { left = next; },
    show,
    /** Lights the place where it would come. @param {any} what @param {string} kind @returns {Lit} */
    ask(what, kind) {
      let answer = desk.park.can(what);
      // Without a friend the place is still shown: letting go asks whether one may move over.
      if (answer.ok === false && answer.why === 'no-friend') answer = desk.park.can(friend.moving(what) ?? what);
      let lot = answer.ok === false ? answer.spot : answer.lot;
      if (!lot) {
        const [w, h] = sizeOf(kind, what.face);
        lot = { x: Math.round(what.x - w / 2), y: Math.round(what.y - h / 2), w, h, ...(what.face ? { face: what.face } : {}) };
      }
      show(kind, lot.x, lot.y, answer.ok, lot.face, answer.ok === false ? answer.blocked : undefined);
      if (answer.ok === false && answer.where) marks.over(answer.where, onScreen);
      // Pip says why at once; a friend who is not free is a question, asked on letting go.
      if (answer.ok === false && answer.why !== 'no-friend') desk.warn?.(answer.why);
      const stands = answer.ok && answer.stands ? { stands: answer.stands, ways: answer.ways } : {};
      const middle = /** @type {[number, number]} */ ([lot.x + lot.w / 2, lot.y + lot.h / 2]);
      return { ask: what, kind, lot, ...stands, ...(answer.ok ? { middle } : {}) };
    },
  };
}
