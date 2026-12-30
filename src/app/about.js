/**
 * @file What is chosen in the park is told apart from all the rest: it lights up, an arrow hangs over its roof and, when
 * a child chose a ride or stall, a card says how it goes there today (docs/turning.md). The view moves up a little when
 * the card would lie over it.
 */
import { createArrow } from '../ui/play/arrow.js';
import { freeOf } from '../ui/play/free.js';
import { aboutOf, readVisits, sameOnes, tellsOf } from './about-card.js';

/** @typedef {import('./game.js').Desk} Desk */
/** @typedef {import('../input/tools-place.js').Box} Box */

/** Room for the plate with its buttons under what is chosen, and for the arrow over it, in pixels. */
const PLATE = 84;
const ARROW = 40;

/** How far a stretch has to go to lie between two others; one that is too long goes with its middle in theirs. */
function into(low, high, from, to) {
  if (high - low > to - from) return (from + to - low - high) / 2;
  return high > to ? to - high : Math.max(0, from - low);
}

/** @param {Desk} desk */
export function createAbout(desk) {
  const arrow = createArrow(() => desk.ui?.root, 'follow-arrow--picked');
  let lit = /** @type {number|null} */ (null);
  let shown = /** @type {number|null} */ (null);
  /** The day that `visits` was read from. @type {import('../contracts.js').DayPlan|null} */
  let read = null;
  let visits = /** @type {ReturnType<typeof readVisits>|null} */ (null);
  /** The card was made for this: nothing on it changes between two ticks. */
  let made = '';
  /** Where what is chosen is on the screen. */
  let where = /** @type {() => { box: Box, top: [number, number] }|null} */ (() => null);

  function light(id) {
    if (id === lit) return;
    lit = id;
    desk.view.pick?.(id);
  }

  function hide() {
    if (shown === null) return;
    shown = null;
    made = '';
    desk.ui.about?.(null);
  }

  /** @param {{ id: number, kind: string }} what */
  function card({ id, kind }) {
    const { plan } = desk;
    if (!plan) return;
    const key = `${id} ${Math.floor(desk.t)}`;
    if (key === made && plan === read) return;
    if (plan !== read) [visits, read] = [readVisits(plan), plan];
    made = key;
    const { rides, things } = desk.park.state;
    desk.ui.about?.({ id, ...aboutOf({ plan, visits, ids: sameOnes([...rides, ...things], id), kind, t: desk.t }) }, clear);
  }

  /** The view goes so far that the card and the buttons lie beside it, and no further. */
  function clear() {
    const at = where();
    if (!at) return;
    const { box } = at;
    const free = freeOf(desk.ui.root).box();
    const top = box.top - ARROW;
    // Where there is no room for the buttons under it as well, they find another place beside or over it (tools-place.js).
    const bottom = box.bottom + (box.bottom + PLATE - top > free.bottom - free.top ? 0 : PLATE);
    const [dx, dy] = [into(box.left, box.right, free.left, free.right), into(top, bottom, free.top, free.bottom)];
    if (Math.abs(dx) + Math.abs(dy) < 1) return;
    desk.camera.centre(...desk.painter.toTile(window.innerWidth / 2 - dx, window.innerHeight / 2 - dy));
  }

  return {
    /**
     * On every frame. @param {{ id: number, kind: string }|null} what is chosen
     * @param {boolean} own the child chose it: what was only just put down has no card yet
     * @param {() => { box: Box, top: [number, number] }|null} place where it is on the screen
     */
    step(what, own, place) {
      where = place;
      const at = what && place();
      light(at ? what.id : null);
      arrow(at && own ? at.top : null);
      if (!at || !own || !tellsOf(what.kind) || !desk.ui.about) {
        hide();
        return;
      }
      card(what);
      if (shown === what.id || !made) return;
      shown = what.id;
      clear();
    },
    /** It is let go of. */
    forget() {
      light(null);
      arrow(null);
      hide();
    },
  };
}
