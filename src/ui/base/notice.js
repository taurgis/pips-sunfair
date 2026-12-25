/** A full-screen message with a Reload button, for when the game cannot go on. */

import { t } from '../../i18n/index.js';
import './register.js';
import { pipEmblem } from './brand.js';
import { el } from './dom.js';

/**
 * @param {string} key message key
 * @param {string} [detail] a small line for a grown-up who is asked what was wrong; not a text to translate
 * @returns {HTMLElement} the notice; remove it to take it away
 */
export function showNotice(key, detail) {
  const node = el('div', { class: 'notice', role: 'alert' }, [
    pipEmblem(),
    el('p', { text: t(key) }),
    ...(detail ? [el('p', { class: 'notice-detail', text: detail, dir: 'ltr' })] : []),
    el('button', { class: 'btn', text: t('base.reload'), onClick: () => window.location.reload() }),
  ]);
  document.body.appendChild(node);
  return node;
}
