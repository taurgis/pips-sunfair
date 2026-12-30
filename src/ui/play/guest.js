/**
 * @file The card of a visitor who is followed: its own face, where it is on its way to as a picture, its little book,
 * the camera and closing the card. It is small, so that the park stays in view. The buttons stay the same ones
 * while what is on them changes, so that no touch is lost.
 */
import './follow.css';
import { t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import { face, picture, PICTURES } from './pictures/index.js';
import { COLOURS, WORN, colourOf, roleOf } from './pictures/follow.js';
import { createSpeaker } from './speaker.js';


/** The picture of one line of a book: a need, or a ride or thing. */
export const bookPicture = (entry) => (PICTURES[`need-${entry}`] ? `need-${entry}` : entry);

/** What it wears, in words: "with the red cap". */
function wearing({ animal, look, paint, wears }) {
  if (wears) return t(wears.key, wears.vars);
  if (look === undefined) return '';
  const colour = COLOURS[colourOf(roleOf(animal, look), paint ?? 0)];
  return t(`play.follow.${WORN[look]}`, { colour: t(`play.follow.colour.${colour}`) });
}

/** A visitor without a name: the animal it is, and what it wears when the game knows. */
function called(card) {
  if (!card.animal) return t('play.visitor');
  return t('play.dressed', { animal: t(`names.${card.animal}`), wears: wearing(card) }).trim();
}

/**
 * What it does, as a message with the name of where it is.
 * @param {{ now: import('../../contracts.js').Line, to?: string|null }} card
 */
const doing = ({ now, to }) => ({ key: now.key, vars: { ...now.vars, ...(to && to !== 'gate' ? { what: t(`names.${to}`) } : {}) } });

/** @param {import('../../contracts.js').PlayCallbacks} callbacks */
export function createGuestCard(callbacks) {
  /** @type {Parameters<import('../../contracts.js').PlayUi['guest']>[0]} */
  let card = null;
  let along = false;

  const button = (key, className, onClick) => {
    const node = el('button', { class: `btn ${className}`, 'data-key': key });
    node.addEventListener('click', onClick);
    return node;
  };
  const who = el('span', { class: 'follow-face' });
  const name = el('h2');
  const says = el('p', { class: 'play-unseen' });
  /** Said on the card, where the book was, to who goes home. */
  const bye = el('p', { class: 'follow-bye', hidden: '' });
  const book = el('ul', { class: 'play-book' });
  const speaker = createSpeaker(callbacks, () => card && speaker.show(node, doing(card)));
  const to = button('guest-to', 'follow-to', () => card && speaker.tap(doing(card)));
  const ride = button('guest-along', 'follow-along', () => callbacks.onAlong());
  ride.append(picture('along'));
  const photo = button('guest-photo', 'follow-photo', () => callbacks.onPhoto());
  photo.append(picture('photo'));
  const stop = button('follow', 'btn--small play-close', () => callbacks.onFollow(null));
  stop.append(icon('close', 'play'));
  const node = el('section', { class: 'card play-guest', hidden: '' }, [who, name, book, bye, says, to, photo, stop, ...speaker.nodes]);

  let riding = false;
  /** What is on the card, in order. */
  const parts = () => [who, name, book, bye, says, to, ...(riding ? [ride] : []), photo, stop, ...speaker.nodes];

  function drawBook() {
    const pages = card.book.map((entry, i) => el('li', {
      class: i < card.done ? 'play-page play-page--done' : 'play-page',
    }, [picture(bookPicture(entry)), ...(i < card.done ? [icon('tick', 'play')] : [])]));
    book.hidden = pages.length === 0;
    book.setAttribute('aria-label', t('play.book', { done: card.done, total: card.book.length }));
    book.replaceChildren(...pages);
  }

  /** The button to ride along is there only while it can be used. */
  function drawRide() {
    const wanted = Boolean(along && card.sits !== false);
    if (wanted === riding) return;
    riding = wanted;
    node.replaceChildren(...parts());
  }

  function draw() {
    node.hidden = !card;
    if (!card) return;
    const label = card.name ?? called(card);
    node.setAttribute('aria-label', label);
    name.textContent = card.name ?? (card.animal ? t(`names.${card.animal}`) : t('play.visitor'));
    const looks = card.animal && card.look !== undefined;
    who.replaceChildren(
      looks ? face(card.animal, card.look, card.paint ?? 0) : picture('eye'),
      ...(card.mood ? [el('span', { class: 'follow-mood' }, [picture(`need-${card.mood}`)])] : []),
    );
    const words = doing(card);
    const said = t(words.key, words.vars);
    says.textContent = said;
    to.hidden = !card.to;
    /** @type {HTMLButtonElement} */ (to).disabled = !speaker.shown;
    speaker.show(node, words);
    if (card.to) {
      to.setAttribute('aria-label', said);
      to.replaceChildren(picture(card.to));
    }
    photo.setAttribute('aria-label', t('play.photo'));
    ride.setAttribute('aria-label', t('play.along'));
    stop.setAttribute('aria-label', t('play.followStop'));
    drawBook();
    drawBye();
    drawRide();
  }

  /** Who has gone home is waved off. */
  function drawBye() {
    const left = card.now.key === 'play.follow.left';
    bye.hidden = !left;
    bye.textContent = left ? t('play.follow.bye') : '';
    who.setAttribute('class', left ? 'follow-face follow-face--wave' : 'follow-face');
    if (left) book.hidden = true;
  }

  return {
    node,
    get shown() { return Boolean(card); },
    label: draw,
    show(next) {
      // An offer of sound goes with its card, and with whoever it was about.
      if (!next || (card && called(next) !== called(card))) speaker.show(node, null);
      card = next;
      draw();
    },
    /** Whether getting on is possible now. */
    along(next) {
      if (next === along) return;
      along = next;
      if (card) drawRide();
    },
  };
}
