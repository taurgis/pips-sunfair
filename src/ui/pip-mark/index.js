/** @file The sign that stands over Pip when the park is far away: his face, as on the button that asks him. */
import './mark.css';
import { pipEmblem } from '../base/brand.js';
import { el } from '../base/dom.js';

/** @param {HTMLElement} parent the play screen: the sign lies under all of it */
export function createSign(parent) {
  const node = el('div', { class: 'pip-mark', 'aria-hidden': 'true' }, [/** @type {any} */ (pipEmblem())]);
  parent.append(node);
  let shown = false;
  let place = '';

  return {
    /** Its tip at this point of the screen, or away. @param {[number, number]|null} at */
    show(at) {
      if (Boolean(at) !== shown) {
        shown = Boolean(at);
        node.classList.toggle('pip-mark--on', shown);
      }
      // Away, it fades where it stood.
      if (!at) return;
      const next = `translate(${Math.round(at[0])}px, ${Math.round(at[1])}px) translate(-50%, -100%)`;
      if (next === place) return;
      place = next;
      node.style.transform = next;
    },
  };
}
