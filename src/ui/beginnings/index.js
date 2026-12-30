/**
 * @file The choice of a beginning (TP1): a card for the empty island and one for each ready-made park, each with its
 * picture and name. A card that was built on says so and shows the child's own picture; a small button under it
 * begins it anew. After that a button with a picture of the old park brings it back. Both lie clear of the card, so
 * that a tap that slides never takes a park away. Buttons that have just appeared wait a moment (ui/base/settle.js),
 * and a list that goes on below says so.
 */
import './beginnings.css';
import '../base/register.js';
import { getLocale, registerMessages, t } from '../../i18n/index.js';
import { watchMore } from 'pips-engine/ui/base/more-below.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import { pageSettle, settling } from '../base/settle.js';
import messages from './messages.js';

registerMessages('beginnings', messages);

/** Further than this between landing and lifting is a slide, not a tap, on the small button. */
const SLID = 12;

/** The picture that comes with the game, taken by `npm run beginnings`. */
const shipped = (key) => `${import.meta.env?.BASE_URL ?? '/'}beginnings/${key}.webp`;

/**
 * @param {HTMLElement} parent
 * @param {import('../../contracts.js').BeginningCallbacks} callbacks
 * @param {ReturnType<typeof pageSettle>} [settle]
 * @returns {import('../../contracts.js').BeginningsUi}
 */
export function createBeginnings(parent, callbacks, settle = pageSettle()) {
  const blur = el('img', { class: 'beginnings-blur', alt: '', 'aria-hidden': 'true' });
  const content = el('div', { class: 'beginnings-content' });
  const root = el('main', { class: 'beginnings' }, [blur, content]);
  root.hidden = true;
  parent.append(root);
  /** Addresses of the child's own pictures, given back when they are no longer shown. */
  let addresses = [];
  /** Stops watching how far the cards go on. */
  let unmore = () => {};
  /** What was drawn: a picture that comes later is for the card it was asked for. */
  let drawn = 0;

  const forget = () => {
    for (const address of addresses) URL.revokeObjectURL(address);
    addresses = [];
  };

  settle.guard(content);

  /** @param {HTMLElement} button @param {() => void} action only for a tap that stayed where it landed */
  function steady(button, action) {
    let from = null;
    button.addEventListener('pointerdown', (event) => { from = [event.clientX, event.clientY]; });
    button.addEventListener('click', (event) => {
      const slid = event.detail && from && Math.hypot(event.clientX - from[0], event.clientY - from[1]) > SLID;
      from = null;
      if (!slid) action();
    });
    return button;
  }

  /** The picture that comes with the game, and over it the child's own once it is there. */
  function drawing(name, key, picture) {
    const image = el('img', { class: name, src: shipped(key), alt: '', draggable: 'false' });
    const mine = drawn;
    picture?.then((blob) => {
      if (!blob || mine !== drawn) return;
      const address = URL.createObjectURL(blob);
      addresses.push(address);
      image.setAttribute('src', address);
    }, () => {});
    return image;
  }

  /** @param {import('../../contracts.js').BeginningCard} card @param {boolean} buttons some card has a small button */
  function slot({ name, picture, changed, undo }, buttons) {
    const key = name ?? 'empty';
    const title = t(`beginnings.${key}`);
    const image = drawing('beginnings-picture', key, undo ? null : picture);
    const open = el('button', {
      class: `btn beginnings-card${changed ? ' is-mine' : ''}`, 'data-key': `card-${key}`,
      onClick: () => callbacks.onPick(name),
    }, [
      image,
      el('span', { class: 'beginnings-name', text: title }),
      ...(changed ? [el('small', { class: 'beginnings-badge', text: t('beginnings.goOn') })] : []),
    ]);
    /** The small button under a card: what it does, what stands on it, and what it says to a screen reader. */
    const small = (kind, label, shown, act) => steady(el('button', {
      class: `btn beginnings-small beginnings-${kind}`, 'data-key': `${kind}-${key}`, 'aria-label': t(`beginnings.${label}`, { name: title }),
    }, shown), () => {
      act(name);
      draw(kind === 'anew' ? `back-${key}` : `card-${key}`, true);
    });
    let under = null;
    if (changed) {
      under = small('anew', 'anew', [icon('again', 'beginnings'), el('span', { text: t('beginnings.again') })], callbacks.onAnew);
    } else if (undo) {
      // The park that stood there, as the child last saw it: that is what comes back.
      under = small('back', 'bringBack', [drawing('beginnings-old', key, picture), el('span', { text: t('beginnings.restore') })], callbacks.onBack);
    }
    return el('div', { class: 'beginnings-slot' }, buttons ? [open, el('div', { class: 'beginnings-under' }, under ? [under] : [])] : [open]);
  }

  /** @param {string|null} [focus] @param {boolean} [came] the cards are new to the child */
  function draw(focus = null, came = false) {
    // Made anew while the old buttons waited: the new ones wait too.
    const waits = came || settling(content);
    drawn += 1;
    forget();
    const cards = callbacks.cards();
    // The room for the small button is kept under every card when one has it, so that the pictures stay in a row.
    const buttons = cards.some((card) => card.changed || card.undo);
    const slots = cards.map((card) => slot(card, buttons));
    const head = el('div', { class: 'beginnings-head' }, [
      el('button', {
        class: 'btn beginnings-back', 'data-key': 'beginnings-back', 'aria-label': t('beginnings.back'), onClick: () => callbacks.onClose(),
      }, [icon('chevronBack', 'beginnings')]),
      el('h1', { class: 'beginnings-title', text: t('beginnings.title') }),
    ]);
    const room = `beginnings-cards${buttons ? ' has-buttons' : ''}${slots.length > 2 ? ' is-many' : ''}`;
    const list = el('div', { class: room }, slots);
    content.replaceChildren(head, list);
    // The way back to the start screen answers at once.
    if (waits) settle.wait([...list.querySelectorAll('button')]);
    unmore();
    unmore = watchMore(content, list);
    const target = (focus && content.querySelector(`[data-key="${focus}"]`)) || content.querySelector('.beginnings-card');
    /** @type {HTMLElement|null} */ (target)?.focus({ preventScroll: true });
  }

  function onKey(event) {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    event.preventDefault();
    callbacks.onClose();
  }

  return {
    open() {
      root.hidden = false;
      root.setAttribute('lang', getLocale());
      blur.setAttribute('src', shipped('fair'));
      draw(null, true);
      window.addEventListener?.('keydown', onKey);
    },
    close() {
      root.hidden = true;
      drawn += 1;
      forget();
      unmore();
      content.replaceChildren();
      window.removeEventListener?.('keydown', onKey);
    },
    refresh() {
      if (!root.hidden) draw(document.activeElement?.getAttribute?.('data-key') ?? null);
    },
  };
}
