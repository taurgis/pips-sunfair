/**
 * @file Follow somebody: the picture walks along all day, and a small card says who it is. When the day is worked
 * out anew it walks on with the same one.
 */
import { cardOf } from './follow-card.js';

/** @typedef {import('./game.js').Desk} Desk */

/** So far, in tiles, somebody may be from where they just were in the day of before: one step. */
export const STEP = 1;

/** @param {Desk} desk */
export function createFollow(desk) {
  /** @type {number|null} */
  let who = null;
  /** The day that `person` is from. @type {import('../contracts.js').DayPlan|null} */
  let plan = null;
  /** @type {import('../contracts.js').Visitor|null} */
  let person = null;
  /** What the card shows, to tell when to draw it again. */
  let shown = '';
  const at = /** @type {import('../contracts.js').Whereabouts} */ ({});

  const same = (other) => other.animal === person?.animal && other.look % 3 === person.look % 3;

  /** Draws the card, when something on it changed. */
  function card() {
    if (who === null) return;
    const mood = plan?.where(who, desk.t, at)?.mood ?? null;
    const next = person
      ? cardOf(plan, person, desk.t, mood === 'glad' ? null : mood)
      : { n: who, book: [], done: 0, now: { key: 'play.say.watching' } };
    const text = JSON.stringify(next);
    if (text === shown) return;
    shown = text;
    desk.ui.guest(next);
  }

  function meet(n) {
    plan = desk.plan;
    person = n !== null && plan && n < plan.count ? plan.visitor(n) : null;
  }

  /** @param {number|null} n */
  function follow(n) {
    who = n;
    desk.view.follow(n);
    meet(n);
    shown = '';
    if (n === null) desk.ui.guest(null);
    else card();
    desk.buttons();
  }

  /** How far somebody of the new day is from where the followed one just was. */
  function far(next, n, spot) {
    const found = next.where(n, desk.t, at);
    return found ? Math.hypot(found.x - spot[0], found.y - spot[1]) : Infinity;
  }

  /**
   * The day is worked out anew. What was stays, so the followed one is where they just were, under their number or,
   * when others came in before them, another one.
   */
  function again() {
    const next = /** @type {import('../contracts.js').DayPlan} */ (desk.plan);
    const before = plan?.where(/** @type {number} */ (who), desk.t, at);
    const spot = before ? [before.x, before.y] : null;
    let found = who !== null && who < next.count && same(next.visitor(who)) ? who : null;
    if (spot && (found === null || far(next, found, spot) > STEP)) {
      let near = STEP;
      for (let n = 0; n < next.count; n++) {
        const distance = far(next, n, spot);
        if (distance <= near && same(next.visitor(n))) [found, near] = [n, distance];
      }
    }
    if (found === null) {
      follow(null);
      return;
    }
    who = found;
    meet(found);
    desk.view.follow(found);
  }

  return {
    get who() { return who; },
    follow,
    tap(sx, sy) {
      const hit = desk.view.hit(sx, sy);
      if (hit.kind === 'visitor') follow(hit.n);
      else if (who !== null) follow(null);
    },
    step() {
      if (who === null) return;
      if (desk.plan !== plan && desk.plan) {
        if (person) again();
        else meet(who);
        if (who === null) return;
      }
      card();
      const spot = desk.view.spotOf(who, desk.t);
      if (spot) desk.camera.centre(spot[0], spot[1]);
    },
  };
}
