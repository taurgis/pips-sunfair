/**
 * @file The card of a ride or stall that is chosen (docs/research/ride-info.md). At a glance: what it is, how many came
 * today, and the faces of the last ones with a heart or with what they missed. A tap on the card opens the rest, as
 * small tiles of a picture, a number and a word. No marks and no parts of a whole: one face is one guest.
 */
import './about.css';
import { registerMessages, t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import messages from './about-messages.js';
import { face, picture } from './pictures/index.js';
import { createSpeaker } from './speaker.js';

registerMessages('about', messages);

/** @typedef {import('../../contracts/screens.js').AboutCard} AboutCard */

/** A small round sign on a face: a heart, or what is missed. @param {string|null} mood */
const sign = (mood) => el('span', { class: mood ? 'about-sign' : 'about-sign about-sign--glad' }, [picture(mood ? `need-${mood}` : 'heart')]);

/** @param {Element} drawing @param {string} words @param {number} [count] @param {string} [extra] */
const tile = (drawing, words, count, extra = '') => el('li', { class: `about-tile ${extra}`.trim() }, [
  drawing, ...(count === undefined ? [] : [el('b', { text: String(count) })]), el('span', { text: words }),
]);

/**
 * @param {import('../../contracts.js').PlayCallbacks} callbacks
 * @param {() => void} [grown] the card became higher or lower
 */
export function createAboutCard(callbacks, grown = () => {}) {
  /** @type {AboutCard|null} */
  let card = null;
  let open = false;
  let drawn = '';
  let onGrown = () => {};

  const guests = () => (card.guests ? t('about.guests', { count: card.guests }) : t('about.none'));
  const line = () => ({ key: 'about.read', vars: { name: t(`names.${card.kind}`), guests: guests() } });
  const speaker = createSpeaker(callbacks, () => card && speaker.show(node, line()));

  const what = el('span', { class: 'about-what', 'aria-hidden': 'true' });
  const name = el('h2');
  const count = el('p', { class: 'about-count' });
  const faces = el('ul', { class: 'about-faces' });
  const more = el('button', { class: 'btn about-more', 'data-key': 'about-more' }, [picture('more')]);
  const read = el('button', { class: 'btn about-read', 'data-key': 'about-read' });
  const stop = el('button', { class: 'btn btn--small play-close', 'data-key': 'about-close' }, [icon('close', 'play')]);
  const tiles = el('ul', { class: 'about-tiles' });
  const rest = el('div', { class: 'about-rest', hidden: '' }, [tiles, read]);
  const node = el('section', { class: 'card play-about', hidden: '' }, [
    rest, what, el('div', { class: 'about-name' }, [name, count]), faces, more, stop, ...speaker.nodes,
  ]);

  more.addEventListener('click', (event) => {
    event.stopPropagation?.();
    turn();
  });
  read.addEventListener('click', (event) => {
    event.stopPropagation?.();
    if (card) speaker.tap(line());
  });
  stop.addEventListener('click', (event) => {
    event.stopPropagation?.();
    callbacks.onAbout?.();
  });
  // A finger need not aim: the whole card is that button.
  node.addEventListener('click', turn);

  function turn() {
    open = !open;
    draw();
    grown();
    onGrown();
  }

  function drawFaces() {
    faces.hidden = !card.faces.length;
    faces.setAttribute('aria-label', t('about.last'));
    faces.replaceChildren(...card.faces.map(({ animal, look, paint, mood }) => el('li', {
      class: 'about-face', role: 'img', 'aria-label': `${t(`names.${animal}`)}: ${mood ? t(`play.need.${mood}`) : t('about.glad')}`,
    }, [face(animal, look, paint), sign(mood)])));
  }

  function drawTiles() {
    tiles.replaceChildren(
      ...(card.guests ? [tile(picture('heart'), t('about.glad'), card.glad, 'about-tile--glad')] : []),
      ...card.needs.map(({ need, count: many }) => tile(picture(`need-${need}`), t(`play.need.${need}`), many)),
      ...(card.line || !card.guests ? [tile(picture('queue'), t('about.line'), card.line)] : []),
      ...(card.most ? [tile(face(card.most, 0, 0), t('about.most'))] : []),
    );
  }

  function draw() {
    node.hidden = !card;
    if (!card) return;
    const label = t(`names.${card.kind}`);
    node.setAttribute('aria-label', label);
    name.textContent = label;
    count.textContent = guests();
    what.replaceChildren(picture(card.kind));
    stop.setAttribute('aria-label', t('about.close'));
    more.setAttribute('aria-label', open ? t('about.less') : t('about.more', { name: label }));
    more.setAttribute('aria-expanded', String(open));
    node.classList.toggle('play-about--open', open);
    rest.hidden = !open;
    drawFaces();
    if (open) drawTiles();
    read.hidden = !callbacks.onRead;
    read.setAttribute('aria-label', t('play.read'));
    /** @type {HTMLButtonElement} */ (read).disabled = !speaker.shown;
    read.replaceChildren(icon(speaker.icon, 'play'));
    speaker.show(node, open ? line() : null);
  }

  return {
    node,
    get shown() { return Boolean(card); },
    /** Whether it is opened further. */
    get open() { return Boolean(card) && open; },
    label: draw,
    /** @param {AboutCard|null} next @param {() => void} [moved] told after the card was opened further, or folded */
    show(next, moved = () => {}) {
      onGrown = moved;
      const text = JSON.stringify(next);
      if (text === drawn) return;
      drawn = text;
      // Another one is met at a glance first.
      if (next?.id !== card?.id) open = false;
      card = next;
      draw();
    },
  };
}
