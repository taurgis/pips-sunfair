/**
 * @file The choice of a beginning (TP1): a card for the empty island and one for each ready-made park, each with its
 * picture and name. A card that was built on says so and shows the child's own picture; a small button under it
 * begins it anew. After that a button with a picture of the old park brings it back. Both lie clear of the card, so
 * that a tap that slides never takes a park away.
 */
import './beginnings.css';
import '../base/register.js';
import { getLocale, registerMessages, t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import messages from './messages.js';

registerMessages('beginnings', messages);

/** A second tap of the finger that opened this screen, or that began a card anew, does nothing for this long. */
export const SETTLE_MS = 400;
/** Further than this between landing and lifting is a slide, not a tap, on the small button. */
const SLID = 12;

/** The picture that comes with the game, taken by `npm run beginnings`. */
const shipped = (key) => `${import.meta.env?.BASE_URL ?? '/'}beginnings/${key}.webp`;

/**
 * @param {HTMLElement} parent
 * @param {import('../../contracts.js').BeginningCallbacks} callbacks
 * @param {() => number} [now]
 * @returns {import('../../contracts.js').BeginningsUi}
 */
export function createBeginnings(parent, callbacks, now = () => Date.now()) {
  const blur = el('img', { class: 'beginnings-blur', alt: '', 'aria-hidden': 'true' });
  const content = el('div', { class: 'beginnings-content' });
  const root = el('main', { class: 'beginnings' }, [blur, content]);
  root.hidden = true;
  parent.append(root);
  /** Addresses of the child's own pictures, given back when they are no longer shown. */
  let addresses = [];
  let settledAt = 0;
  /** What was drawn: a picture that comes later is for the card it was asked for. */
  let drawn = 0;

  const forget = () => {
    for (const address of addresses) URL.revokeObjectURL(address);
    addresses = [];
  };

  /** A tap, and not the tail of the one before it. A key has no `detail` and is never too soon. */
  const early = (event) => Boolean(event.detail) && now() - settledAt < SETTLE_MS;

  /** @param {HTMLElement} button @param {() => void} action only for a tap that stayed where it landed */
  function steady(button, action) {
    let from = null;
    button.addEventListener('pointerdown', (event) => { from = [event.clientX, event.clientY]; });
    button.addEventListener('click', (event) => {
      const slid = event.detail && from && Math.hypot(event.clientX - from[0], event.clientY - from[1]) > SLID;
      from = null;
      if (!slid && !early(event)) action();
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
      onClick: (event) => { if (!early(event)) callbacks.onPick(name); },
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
      draw(kind === 'anew' ? `back-${key}` : `card-${key}`);
      settledAt = now();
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

  function draw(focus = null) {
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
    content.replaceChildren(head, el('div', { class: room }, slots));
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
      settledAt = now();
      draw();
      window.addEventListener?.('keydown', onKey);
    },
    close() {
      root.hidden = true;
      drawn += 1;
      forget();
      content.replaceChildren();
      window.removeEventListener?.('keydown', onKey);
    },
    refresh() {
      if (!root.hidden) draw(document.activeElement?.getAttribute?.('data-key') ?? null);
    },
  };
}
