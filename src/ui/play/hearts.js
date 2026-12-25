/**
 * @file Hearts over the park: over somebody who got what they wanted, over who is on the way to it, and what a balloon
 * bursts into (app/gladness.js). They take no finger. `app/` says on every frame where each is.
 */
import './hearts.css';
import { el } from '../base/dom.js';
import { picture } from './pictures/index.js';

/** @typedef {{ x: number, y: number, size: number, seen: number }} Heart in pixels on the screen; `size` and `seen` are 0 to 1 and a bit */

export function createHearts() {
  const node = el('div', { class: 'play-hearts', 'aria-hidden': 'true' });
  /** @type {{ node: HTMLElement, to: string, seen: string, there: boolean }[]} */
  const slots = [];

  return {
    node,
    /** @param {Heart[]} list */
    show(list) {
      while (slots.length < list.length) {
        const slot = { node: el('span', { class: 'play-heart' }, [picture('heart')]), to: '', seen: '', there: true };
        slots.push(slot);
        node.append(slot.node);
      }
      slots.forEach((slot, n) => {
        const heart = list[n];
        if (slot.there !== Boolean(heart)) {
          slot.there = Boolean(heart);
          slot.node.hidden = !heart;
        }
        if (!heart) return;
        const to = `translate(${heart.x.toFixed(1)}px, ${heart.y.toFixed(1)}px) scale(${heart.size.toFixed(2)})`;
        if (to !== slot.to) slot.node.style.transform = slot.to = to;
        const seen = heart.seen.toFixed(2);
        if (seen !== slot.seen) slot.node.style.opacity = slot.seen = seen;
      });
    },
  };
}
