/**
 * @file The last photo, shown when a child comes back after a pause (app/coach-back.js). It is a button, so that a
 * finger and a keyboard both put it away. Pip's words stand in his bubble above.
 */
import './back.css';
import { registerMessages, t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import messages from './back-messages.js';

registerMessages('back', messages);

/** @param {() => (HTMLElement|null)} root the play screen @param {() => void} onClose */
export function createBackCard(root, onClose) {
  /** @type {HTMLElement|null} */
  let node = null;

  function hide() {
    node?.remove?.();
    node = null;
  }

  return {
    /** @param {string} picture the address of the photo */
    show(picture) {
      hide();
      const parent = root();
      if (!parent?.append) return;
      node = el('button', { class: 'card play-back', 'data-key': 'back', 'aria-label': t('back.close') }, [el('img', { src: picture, alt: '' })]);
      node.addEventListener('click', onClose);
      parent.append(node);
    },
    hide,
  };
}
