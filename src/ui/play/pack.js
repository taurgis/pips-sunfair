/**
 * @file The buttons under the top right corner: Pip's backpack and the camera (docs/screen.md). The backpack holds
 * what is seldom needed, with words: the album, the book "How it works", turning the view and the settings. It opens under the finger and
 * closes after a choice or a tap beside it. While the view is turned the button that turns it stands outside too, so
 * that the way back is in sight. A photo flies into the backpack, so that a child sees where photos go.
 */
import './pack.css';
import { t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import { picture } from './pictures/index.js';

/** How long a photo is under way to the backpack, in milliseconds (pack.css). */
const FLIGHT = 900;

/**
 * @param {import('../../contracts.js').PlayCallbacks} callbacks
 * @param {() => void} moved a button came or went
 */
export function createPack(callbacks, moved) {
  /** The buttons that carry only a picture, with the key of their label. @type {[HTMLElement, string][]} */
  const named = [];
  const worded = [];
  const plain = (key, label, className, drawing, onClick) => {
    const node = el('button', { class: `btn ${className}`, 'data-key': key, onClick }, [drawing]);
    named.push([node, label]);
    return node;
  };
  /** A button in the backpack: its picture and its word under it. Choosing it closes the backpack. */
  const choice = (key, label, drawing, act) => {
    const word = el('span', { class: 'play-label' });
    const node = el('button', {
      class: 'btn play-choice-pack',
      'data-key': key,
      onClick: () => {
        set(false);
        act();
      },
    }, [drawing, word]);
    worded.push([node, word, label]);
    return node;
  };

  const album = choice('album', 'album', picture('album'), () => callbacks.onAlbum());
  const round = choice('round', 'round', picture('round'), () => callbacks.onSide?.());
  const settings = choice('park-settings', 'settings', icon('settings', 'play'), () => callbacks.onSettings());
  const guide = choice('guide', 'guide', picture('guide'), () => {
    // The book gives the focus back to what had it: the backpack, not a button that is folded away.
    pack.focus?.();
    callbacks.onGuide?.();
  });
  const sack = el('div', { class: 'play-sack', role: 'group', hidden: '' }, [album, guide, round, settings]);

  const pack = plain('pack', 'pack', 'play-small play-pack', picture('bag'), () => set(sack.hidden));
  pack.setAttribute('aria-expanded', 'false');
  const photo = plain('photo', 'photo', 'play-small', picture('photo'), () => {
    fly();
    callbacks.onPhoto();
  });
  const turned = plain('turned', 'round', 'play-small play-turned', picture('round'), () => callbacks.onSide?.());
  turned.hidden = true;
  const side = el('div', { class: 'play-side' }, [pack, photo, turned]);
  const needles = [round, turned].map((node) => /** @type {SVGElement|null} */ (node.querySelector?.('[data-needle]') ?? null));

  /** A tap beside the open backpack closes it, and still does what it does. */
  function beside(event) {
    const target = /** @type {Node} */ (event.target);
    if (!sack.contains?.(target) && !pack.contains?.(target)) set(false);
  }

  /** @param {boolean} open */
  function set(open) {
    if (sack.hidden === !open) return;
    sack.hidden = !open;
    pack.setAttribute('aria-expanded', String(open));
    const listen = open ? 'addEventListener' : 'removeEventListener';
    globalThis.document?.[listen]?.('pointerdown', beside, true);
    moved();
  }

  /** The photo goes from the middle of the screen into the backpack. */
  function fly() {
    const to = pack.getBoundingClientRect?.();
    if (!to?.width || !globalThis.window?.innerWidth) return;
    const flies = el('span', { class: 'play-flies', 'aria-hidden': 'true' }, [picture('photo')]);
    flies.style.setProperty('--dx', `${Math.round(to.left + to.width / 2 - window.innerWidth / 2)}px`);
    flies.style.setProperty('--dy', `${Math.round(to.top + to.height / 2 - window.innerHeight / 2)}px`);
    side.parentNode?.append(flies);
    const gone = setTimeout(() => flies.remove(), FLIGHT);
    /** @type {any} */ (gone)?.unref?.();
  }

  return {
    nodes: [side, sack],
    get open() { return !sack.hidden; },
    /** The keyboard's way out: the backpack closes, and keeps the focus. */
    shut() {
      set(false);
      pack.focus?.();
    },
    label() {
      for (const [node, name] of named) {
        node.setAttribute('aria-label', t(`play.${name}`));
        node.setAttribute('title', t(`play.${name}`));
      }
      for (const [node, word, name] of worded) {
        word.textContent = t(`play.word.${name}`);
        node.setAttribute('aria-label', t(`play.${name}`));
      }
      sack.setAttribute('aria-label', t('play.pack'));
    },
    /** @param {string[]} shown */
    buttons(shown) {
      photo.hidden = !shown.includes('photo');
      album.hidden = !shown.includes('album');
      round.hidden = !shown.includes('round');
    },
    /** @param {number} view which side of the park is in front, 0 as it began @param {number} quarters */
    turned(view, quarters) {
      turned.hidden = view === 0 || round.hidden;
      turned.classList.toggle('play-round--turned', view !== 0);
      round.classList.toggle('play-round--turned', view !== 0);
      for (const needle of needles) needle?.setAttribute('transform', `translate(24 27) scale(1 .56) rotate(${(45 + quarters * 90).toFixed(1)})`);
    },
    /** The park is put away: nothing keeps listening. */
    dispose() {
      set(false);
    },
  };
}
