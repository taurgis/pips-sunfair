/**
 * @file Pip's words, with a picture that says the same, and his hand that points at a button. A child who does
 * not read sees the picture; read-aloud says the words again on a tap (speaker.js). The words go away by themselves and are kept
 * for a tap on Pip; what must be answered stays (docs/screen.md).
 */
import { t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import { picture } from './pictures/index.js';
import { createSpeaker } from './speaker.js';
import { large, wayTo } from './tray-way.js';

/** @typedef {import('../../contracts.js').Line} Line */

/** The picture that goes with a line, by its key. */
export const PICTURE_OF = Object.freeze({
  'play.say.welcome': 'rides',
  'play.say.balloon': 'thirsty-balloon',
  'play.say.point': 'stalls',
  'play.say.nice': 'smile',
  'play.say.watching': 'eye',
  'play.say.rest': 'moon',
  'play.refuse.clouds': 'cloud',
  'play.refuse.no-room': 'room',
  'play.refuse.not-beside-path': 'path',
  'play.refuse.no-friend': 'bench',
  'play.refuse.cart-empty': 'cart',
  'play.refuse.too-short': 'line',
  'play.refuse.sea': 'sea',
  'play.refuse.last-road': 'road',
  'play.refuse.no-water': 'sea',
  'play.refuse.boats': 'sea',
  'play.refuse.bridge': 'path',
});

/** How long words stay, in seconds: longer when there are more of them. @param {string} text */
export const lasting = (text) => 5 + 0.3 * text.trim().split(/\s+/).length;

/** A balloon without a count, for "tap the balloon". */
const balloonArt = () => el('span', { class: 'play-mini-balloon' }, [picture('need-thirsty')]);

/**
 * @param {import('../../contracts.js').PlayCallbacks} callbacks
 * @param {HTMLElement} root where a button that Pip points at is found
 * @param {() => void} [moved] the words went by themselves, or are no longer kept, or their box changed its size
 */
export function createSay(callbacks, root, moved = () => {}) {
  const art = el('span', { class: 'play-say-art', 'aria-hidden': 'true' });
  const words = el('p', { role: 'status', 'aria-live': 'polite' });
  const again = el('button', { class: 'btn btn--small play-read', 'data-key': 'read', hidden: '' });
  const offerArt = el('span', { class: 'play-offer-art' });
  const offerWords = el('span', { class: 'play-label' });
  const offer = el('button', { class: 'btn play-offer', 'data-key': 'offer', hidden: '' }, [offerArt, offerWords]);
  const speaker = createSpeaker(callbacks, () => {
    draw();
    // Whoever tapped is still reading: the words stay their whole time again.
    linger();
    moved();
  });
  const bubble = el('div', { class: 'card play-say', hidden: '' }, [art, words, ...speaker.nodes, offer, again]);
  const hand = el('span', { class: 'play-hand', 'aria-hidden': 'true', hidden: '' }, [icon('hand', 'play')]);

  /** @type {Line|null} */
  let line = null;
  let options = {};
  /** The words that went by themselves, for a tap on Pip. @type {[Line, object]|null} */
  let kept = null;
  let going = null;

  again.addEventListener('click', () => {
    if (line) speaker.tap(line);
  });
  offer.addEventListener('click', () => options.offer?.onYes());

  /** The hand over or under the button that Pip points at; gone while there is none to see. */
  function point() {
    const key = line ? options.point : null;
    const target = key ? wayTo(root, key) : null;
    large(root, 'say', target);
    const box = target?.getBoundingClientRect();
    hand.hidden = !box;
    const above = !hand.hidden && box.top > window.innerHeight / 2;
    // The words make way for the hand, and for the yes that they offer: they go to the top.
    bubble.classList.toggle('play-say--up', above || Boolean(options.offer));
    if (hand.hidden) return;
    const x = box.left + box.width / 2;
    const y = above ? box.top : box.bottom;
    hand.classList.toggle('play-hand--down', above);
    hand.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }

  function draw() {
    bubble.hidden = !line;
    if (line) {
      const name = PICTURE_OF[line.key] ?? 'friend';
      art.replaceChildren(name === 'thirsty-balloon' ? balloonArt() : picture(name));
      words.textContent = t(line.key, line.vars);
    } else words.textContent = '';
    again.hidden = !callbacks.onRead || !speaker.shown;
    again.setAttribute('aria-label', t('play.read'));
    again.replaceChildren(icon(speaker.icon, 'play'));
    speaker.show(bubble, line);
    offer.hidden = !options.offer;
    if (options.offer) {
      // Who goes where, for who cannot read: a friend, an arrow, the stall.
      offerArt.replaceChildren(picture('friend'), icon('next', 'play'), picture(options.offer.kind));
      offerWords.textContent = t('play.move');
    }
    point();
  }

  /** By themselves: they are kept. */
  function go() {
    // While the device's voice reads them, the words stay.
    if (callbacks.reading?.()) {
      going = setTimeout(go, 1000);
      /** @type {any} */ (going)?.unref?.();
      return;
    }
    kept = [line, options];
    line = null;
    options = {};
    draw();
    moved();
  }

  /** The words go by themselves after their time, unless they ask for an answer. */
  function linger() {
    clearTimeout(going);
    if (!line || options.stay || options.offer) return;
    going = setTimeout(go, lasting(words.textContent) * 1000);
    /** @type {any} */ (going)?.unref?.();
  }

  /** @param {Line|null} next @param {{ point?: string, stay?: boolean, offer?: { kind: string, onYes(): void } }} how */
  function show(next, how) {
    line = next;
    options = next ? how : {};
    kept = null;
    draw();
    linger();
  }

  return {
    nodes: [bubble, hand],
    label: draw,
    /** Again, after a button moved or came. */
    point,
    /** There are words that a tap on Pip brings back. */
    get kept() { return Boolean(kept); },
    bring() {
      if (kept) show(...kept);
    },
    /**
     * @param {Line|null} next
     * @param {{ point?: string, stay?: boolean, offer?: { kind: string, onYes(): void } }} [how]
     */
    show: (next, how = {}) => show(next, how),
    dispose: () => clearTimeout(going),
  };
}
