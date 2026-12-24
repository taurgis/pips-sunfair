/** @file Pip's album. A stand-in until package PP: a list of the photos, each leading back to its moment. */
import './album.css';
import { registerMessages, t } from '../../i18n/index.js';
import { openDialog } from '../base/dialog.js';
import { el } from '../base/dom.js';
import { openLayer } from '../base/layer.js';
import messages from './messages.js';

registerMessages('album', messages);

/**
 * @param {HTMLElement} _root dialogs are mounted on the body
 * @param {import('../../contracts.js').AlbumCallbacks} callbacks
 * @returns {import('../../contracts.js').AlbumUi}
 */
export function createAlbum(_root, callbacks) {
  /** @type {ReturnType<typeof openDialog>|null} */
  let dialog = null;

  function list(photos) {
    if (!photos.length) return [el('p', { text: t('album.none') })];
    return photos.map((photo) => {
      const vars = { day: photo.day, hour: Math.floor(photo.t / 100) + 8 };
      return el('div', { class: 'album-row' }, [
        el('button', { class: 'btn album-photo', 'data-key': `photo-${photo.id}`, onClick: () => callbacks.onShow(photo.id) }, [
          ...(photo.picture ? [el('img', { src: photo.picture, alt: '' })] : []),
          el('span', { text: t('album.photo', vars) }),
        ]),
        el('button', { class: 'btn btn--small', 'data-key': `remove-${photo.id}`, onClick: () => callbacks.onRemove(photo.id) }, [
          el('span', { text: t('album.remove') }),
        ]),
      ]);
    });
  }

  return {
    open(photos) {
      dialog?.close();
      dialog = openLayer(callbacks.onLayer, 'album', (leave) => openDialog({
        label: t('album.title'),
        closeLabel: t('base.close'),
        cardClass: 'album-card',
        onClose: () => {
          leave();
          dialog = null;
          callbacks.onClose();
        },
      }));
      dialog.card.append(el('h2', { text: t('album.title') }), el('div', { class: 'album' }, list(photos)));
    },
    close() {
      dialog?.close();
    },
  };
}
