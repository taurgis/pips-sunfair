/** @file What the screen shows of a regular guest: the thought over its head. `app/guests.js` says where. */
import './guest.css';
import { registerMessages, t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import messages from './messages.js';

registerMessages('guest', messages);

/** A thought is this far above the point of its guest's head, and half as wide again to the side. */
const ABOVE = 74;
const HALF = 28;
/** From the middle of a thought to its edge. */
const ROUND = { left: HALF, right: HALF, up: HALF, down: HALF };
/** A thought that would have to go further than this from its guest's head to be clear is left out. */
const FAR = 100;

/**
 * @param {HTMLElement} root the play screen
 * @param {(name: string) => SVGSVGElement} picture a drawing of the play screen
 * @param {(name: string) => void} onTap
 * @param {(want: [number, number], reach: typeof ROUND, others: { left: number, right: number, top: number, bottom: number }[]) =>
 *   [number, number]} clear the nearest point to `want` that covers no button, no balloon and none of the `others`
 */
export function createThoughts(root, picture, onTap, clear) {
  /** @type {Map<string, { node: HTMLElement, key: string, x?: number, y?: number }>} */
  const made = new Map();

  function thought(name) {
    let one = made.get(name);
    if (one) return one;
    const node = el('button', { class: 'guest-thought', 'data-key': `guest-${name}`, hidden: '' });
    node.addEventListener('click', () => onTap(name));
    root.append(node);
    one = { node, key: '' };
    made.set(name, one);
    return one;
  }

  /**
   * Where the middle of this guest's thought goes: over the head, or close by when a button, a balloon or another
   * thought is there. Null when the head is off the screen or there is no room near it.
   * @param {string} name @param {[number, number]} head @returns {[number, number]|null}
   */
  function beside(name, [x, head]) {
    const want = /** @type {[number, number]} */ ([x, head - ABOVE + HALF]);
    if (x < 0 || x > window.innerWidth || head < 0 || head > window.innerHeight) return null;
    // Guests who stand together think side by side, so that each thought can be seen and tapped.
    const others = [];
    for (const [other, one] of made) {
      if (other === name) break;
      if (!one.node.hidden) others.push({ left: one.x - HALF, right: one.x + HALF, top: one.y - HALF, bottom: one.y + HALF });
    }
    const spot = clear(want, ROUND, others);
    return Math.hypot(spot[0] - want[0], spot[1] - want[1]) > FAR ? null : spot;
  }

  return {
    /**
     * @param {string} name the guest @param {{ wish: string, came: boolean, at: [number, number] }|null} show
     * `at`: the point of its head on the screen
     */
    put(name, show) {
      const one = thought(name);
      const { node } = one;
      const spot = show && beside(name, show.at);
      if (node.hidden !== !spot) node.hidden = !spot;
      if (!spot) return;
      const [x, y] = spot;
      one.x = x;
      one.y = y;
      const key = `${show.wish} ${show.came} ${t('guest.came')}`;
      if (one.key !== key) {
        one.key = key;
        node.className = show.came ? 'guest-thought guest-thought--came' : 'guest-thought';
        node.setAttribute('aria-label', show.came ? t('guest.back') : t('guest.open', { name: t(`guest.name.${name}`) }));
        node.replaceChildren(picture(`wish-${show.wish}`), ...(show.came ? [icon('tick', 'play', 'guest-tick')] : []));
      }
      node.style.transform = `translate(${Math.round(x - HALF)}px, ${Math.round(y - HALF)}px)`;
    },
    clear() {
      for (const { node } of made.values()) node.hidden = true;
    },
  };
}
