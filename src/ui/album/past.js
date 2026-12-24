/**
 * @file The card over the park while the child is back at the moment of a photo: when that was, and the large way
 * home to today. The park lies free in between.
 */
import { t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { picture } from './pictures.js';
import { whenOf } from './when.js';

/** @typedef {NonNullable<Parameters<NonNullable<import('../../contracts.js').AlbumUi['past']>>[0]>} Past */

/**
 * @param {HTMLElement} root
 * @param {import('../../contracts.js').AlbumCallbacks} callbacks
 */
export function createPastCard(root, callbacks) {
  /** @type {HTMLElement|null} */
  let node = null;
  /** Takes it off the back button. @type {(() => void)|null} */
  let leave = null;
  const top = el('div', { class: 'card album-past-top', role: 'status' });
  const home = el('button', { class: 'btn btn--primary album-past-home', 'data-key': 'album-back-today' });
  home.addEventListener('click', () => callbacks.onBack?.());

  return {
    /** @param {Past|null} info */
    show(info) {
      if (!info) {
        node?.remove();
        node = null;
        leave?.();
        leave = null;
        return;
      }
      top.replaceChildren(
        picture('album'),
        el('div', {}, [
          el('h2', { text: whenOf(info) }),
          ...(info.changed ? [el('p', { class: 'album-past-line', text: t('album.differs') })] : []),
        ]),
        ...(info.changed && info.picture ? [el('img', { src: info.picture, alt: '' })] : []),
      );
      home.replaceChildren(picture('home'), el('span', { text: t('album.home') }));
      if (node) return;
      node = el('div', { class: 'album-past' }, [top, home]);
      node.addEventListener('keydown', (event) => {
        if (/** @type {KeyboardEvent} */ (event).key === 'Escape') callbacks.onBack?.();
      });
      root.append(node);
      leave = callbacks.onLayer('past', () => callbacks.onBack?.());
      home.focus?.();
    },
  };
}
