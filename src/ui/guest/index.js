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
/** No thought over what lies along the edges of the screen. */
const KEEP = { side: 4, top: 104, bottom: 150 };

/**
 * @param {HTMLElement} root the play screen
 * @param {(name: string) => SVGSVGElement} picture a drawing of the play screen
 * @param {(name: string) => void} onTap
 */
export function createThoughts(root, picture, onTap) {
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

  return {
    /**
     * @param {string} name the guest @param {{ wish: string, came: boolean, at: [number, number] }|null} show
     * `at`: the point of its head on the screen
     */
    put(name, show) {
      const { node } = thought(name);
      const [wanted, y] = show ? show.at : [0, 0];
      let x = wanted;
      /* Guests who stand together think side by side, so that each thought can be seen and tapped. */
      for (const [other, one] of made) {
        if (other === name) break;
        if (!one.node.hidden && Math.abs(x - one.x) < HALF * 2 && Math.abs(y - one.y) < HALF * 2) x = one.x + HALF * 2 + 2;
      }
      const out = !show || x < KEEP.side + HALF || x > window.innerWidth - KEEP.side - HALF || y < KEEP.top + ABOVE
        || y > window.innerHeight - KEEP.bottom;
      if (node.hidden !== out) node.hidden = out;
      if (out) return;
      const one = thought(name);
      one.x = x;
      one.y = y;
      const key = `${show.wish} ${show.came} ${t('guest.came')}`;
      if (one.key !== key) {
        one.key = key;
        node.className = show.came ? 'guest-thought guest-thought--came' : 'guest-thought';
        node.setAttribute('aria-label', show.came ? t('guest.back') : t('guest.open', { name: t(`guest.name.${name}`) }));
        node.replaceChildren(picture(`wish-${show.wish}`), ...(show.came ? [icon('tick', 'play', 'guest-tick')] : []));
      }
      node.style.transform = `translate(${Math.round(x - HALF)}px, ${Math.round(y - ABOVE)}px)`;
    },
    clear() {
      for (const { node } of made.values()) node.hidden = true;
    },
  };
}
