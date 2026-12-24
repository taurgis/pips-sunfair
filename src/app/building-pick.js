/**
 * @file What a tap selected: the edge round it, its three buttons, turning it where it stands, and the finger that takes it
 * along (docs/turning.md).
 */
import { t } from '../i18n/index.js';
import { RIDES, THINGS, turns } from '../shared/catalog/index.js';
import { cornerOf, sizeOf } from './building-find.js';

/** @typedef {import('./game.js').Desk} Desk */
/** @typedef {Extract<import('./building-find.js').Found, { id: number }>} Standing */

/** So far beside what is selected a finger still takes it along, in pixels. */
const GRAB = 16;
/** How high something is to a finger, in tiles, when no list says so. */
const HIGH = 1.6;

const giant = (kind) => Boolean(RIDES[kind]?.giant);

/**
 * @param {Desk} desk
 * @param {{
 *   find: ReturnType<typeof import('./building-find.js').createFind>, marks: ReturnType<typeof import('../input/marks.js').createMarks>,
 *   ask: (what: import('../contracts.js').Ask, sound?: any) => { made: number[] }|false, drop: () => void, lift: (what: Standing) => void,
 * }} hand
 */
export function createPick(desk, { find, marks, ask, drop, lift }) {
  /** @type {Standing|null} */
  let picked = null;
  /** The point that it was turned about, so that turning back brings it back to its own place. @type {[number, number]|null} */
  let about = null;

  /** The corners of its tiles and its roof, on the screen. */
  function box() {
    const there = picked && find.stayOf(picked.id);
    if (!there) return null;
    const [x, y] = cornerOf(there.stay, there.ride);
    const [w, h] = sizeOf(there.stay);
    const on = (u, v, high = 0) => desk.painter.toScreen(u, v, high);
    const corners = [on(x, y), on(x + w, y), on(x + w, y + h), on(x, y + h)];
    return { corners, x: on(x + w / 2, y + h / 2)[0], top: on(x, y, RIDES[there.stay.kind]?.tall ?? HIGH)[1], bottom: corners[2][1] };
  }

  /** @param {Standing} what */
  function select(what) {
    if (picked?.id !== what.id) drop();
    picked = what;
    const there = find.stayOf(what.id);
    let last = box();
    if (!there || !last) return false;
    // It may have gone in the very frame that draws it: then the last place holds until the buttons are gone too.
    const now = () => (last = box() ?? last);
    marks.lot(() => /** @type {[number, number][]} */ (now().corners), true, true);
    if (giant(what.kind)) return true;
    const tools = [
      { name: 'move', label: t('input.move'), run: carry },
      { name: 'remove', label: t('input.remove'), run: remove },
    ];
    if (turns(what.kind) && (there.ride || THINGS[what.kind]?.friend)) tools.unshift({ name: 'turn', label: t('input.turn'), run: turn });
    marks.tools({ box: now, tools });
    return true;
  }

  /** It goes into the hand. */
  function carry() {
    const it = picked;
    drop();
    if (it) lift(it);
  }

  function remove() {
    const it = picked;
    drop();
    if (it) ask({ do: 'remove', id: it.id }, 'remove');
  }

  /** The other way of the two, where it stands. */
  function turn() {
    const there = picked && find.stayOf(picked.id);
    if (!there || !turns(picked.kind)) return;
    const middle = about ?? /** @type {[number, number]} */ (find.middleOf(picked));
    const answer = ask({ do: 'move', id: picked.id, x: middle[0], y: middle[1], face: there.stay.face ? 0 : 1 }, 'pick');
    if (!answer) return;
    select(/** @type {Standing} */ (find.found(answer.made[0])));
    about = middle;
  }

  return {
    get id() { return picked?.id ?? null; },
    select, carry, turn, remove,
    /** The edge and the buttons again, after something else was lit. */
    again() {
      if (picked) select(picked);
    },
    forget() {
      picked = null;
      about = null;
      marks.tools();
    },
    /** Whether a finger that lands here takes it along: all round it counts, because a finger is never exact. */
    grab(sx, sy) {
      const at = picked && !giant(picked.kind) && box();
      if (!at) return false;
      return sx > at.corners[3][0] - GRAB && sx < at.corners[1][0] + GRAB && sy > at.top - GRAB && sy < at.bottom + GRAB;
    },
  };
}
