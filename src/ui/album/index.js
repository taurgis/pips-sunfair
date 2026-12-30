/**
 * @file Pip's album: the photos, the newest first. A tap shows one large, with the way back to its moment. No empty
 * places and no list to complete. The card over the park while the child is back there is past.js.
 */
import 'pips-engine/ui/base/more-below.css';
import './album.css';
import { watchMore } from 'pips-engine/ui/base/more-below.js';
import { registerMessages, t } from '../../i18n/index.js';
import { isCalm } from '../base/calm.js';
import { openDialog } from '../base/dialog.js';
import { el } from '../base/dom.js';
import { openLayer } from '../base/layer.js';
import messages from './messages.js';
import { createPastCard } from './past.js';
import { picture } from './pictures.js';
import { whenOf } from './when.js';

registerMessages('album', messages);

/** So long the white of a flash stays on the screen. */
const FLASH_MS = 400;

/**
 * @param {HTMLElement} root where the card over the park goes; dialogs are mounted on the body
 * @param {import('../../contracts.js').AlbumCallbacks} callbacks
 * @returns {import('../../contracts.js').AlbumUi}
 */
export function createAlbum(root, callbacks) {
  /** Stops watching how far the dialog goes on. */
  let unmore = () => {};
  /** @type {ReturnType<typeof openDialog>|null} */
  let dialog = null;
  /** What is in the dialog. */
  let body = /** @type {HTMLElement|null} */ (null);
  const past = createPastCard(root, callbacks);

  /** @param {Parameters<import('../../contracts.js').AlbumUi['open']>[0]} photos */
  function list(photos) {
    if (!photos.length) {
      body.replaceChildren(el('h2', { text: t('album.title') }), el('div', { class: 'album-none' }, [
        picture('camera'), el('p', { text: t('album.none') }),
      ]));
      return;
    }
    const tiles = photos.map((photo) => el('button', {
      class: 'btn album-photo', 'data-key': `photo-${photo.id}`, onClick: () => one(photos, photo),
    }, [
      photo.picture ? el('img', { src: photo.picture, alt: '' }) : el('span', { class: 'album-blank' }, [picture('camera')]),
      el('span', { class: 'album-when', text: whenOf(photo) }),
    ]));
    body.replaceChildren(el('h2', { text: t('album.title') }), el('div', { class: 'album-grid' }, tiles));
  }

  /** One photo large. */
  function one(photos, photo) {
    let sure = false;
    const remove = el('button', { class: 'btn btn--small album-remove', 'data-key': `remove-${photo.id}` }, [el('span', { text: t('album.remove') })]);
    remove.addEventListener('click', () => {
      // A child's tap may be a slip: the first one asks.
      if (sure) callbacks.onRemove(photo.id);
      else remove.replaceChildren(el('span', { text: t('album.sure') }));
      sure = true;
    });
    const go = el('button', { class: 'btn btn--primary album-go', 'data-key': 'album-go', onClick: () => callbacks.onShow(photo.id) }, [
      picture('back'), el('span', { text: t('album.go') }),
    ]);
    const all = el('button', { class: 'btn btn--small', 'data-key': 'album-all', onClick: () => list(photos) }, [el('span', { text: t('album.all') })]);
    body.replaceChildren(
      el('h2', { text: whenOf(photo) }),
      photo.picture ? el('img', { class: 'album-large', src: photo.picture, alt: '' }) : el('span', { class: 'album-blank album-large' }, [picture('camera')]),
      photo.lost ? el('p', { class: 'album-lost', text: t('album.differs') }) : go,
      el('div', { class: 'album-row' }, [all, remove]),
    );
    (photo.lost ? all : go).focus?.();
  }

  return {
    open(photos) {
      if (!dialog) {
        dialog = openLayer(callbacks.onLayer, 'album', (leave) => openDialog({
          label: t('album.title'),
          closeLabel: t('base.close'),
          cardClass: 'album-card',
          onClose: () => {
            unmore();
            leave();
            dialog = null;
            body = null;
            callbacks.onClose();
          },
        }));
        body = el('div', { class: 'album' });
        dialog.card.append(body);
        // With many photos the last row in sight says that there is more (more-below.css).
        unmore = watchMore(dialog.card, body);
      }
      list(photos);
    },
    close() {
      dialog?.close();
    },
    past: (info) => past.show(info),
    shot() {
      if (isCalm()) return;
      const flash = el('div', { class: 'album-flash' });
      root.append(flash);
      setTimeout(() => flash.remove(), FLASH_MS);
    },
  };
}
