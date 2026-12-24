/**
 * @file The card of a visitor who is followed: its book in pictures, the camera, getting on with it, and
 * closing the card.
 */
import { t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import { picture, PICTURES } from './pictures/index.js';

/** The picture of one line of a book: a need, or a ride or thing. */
export const bookPicture = (entry) => (PICTURES[`need-${entry}`] ? `need-${entry}` : entry);

/**
 * A visitor without a name: the animal it is, and what it wears when the game knows.
 * @param {{ animal?: string, wears?: import('../../contracts.js').Line }} card
 */
function called({ animal, wears }) {
  if (!animal) return t('play.visitor');
  return t('play.dressed', { animal: t(`names.${animal}`), wears: wears ? t(wears.key, wears.vars) : '' }).trim();
}

/** @param {import('../../contracts.js').PlayCallbacks} callbacks */
export function createGuestCard(callbacks) {
  const node = el('section', { class: 'card play-guest', hidden: '' });
  /** @type {Parameters<import('../../contracts.js').PlayUi['guest']>[0]} */
  let card = null;
  let along = false;

  function draw() {
    node.hidden = !card;
    if (!card) return;
    const name = card.name ?? called(card);
    const stop = el('button', { class: 'btn btn--small play-close', 'data-key': 'follow', 'aria-label': t('play.followStop') }, [
      icon('close', 'play'),
    ]);
    stop.addEventListener('click', () => callbacks.onFollow(null));
    const pages = card.book.map((entry, i) => el('li', {
      class: i < card.done ? 'play-page play-page--done' : 'play-page',
    }, [picture(bookPicture(entry)), ...(i < card.done ? [icon('tick', 'play')] : [])]));
    const photo = el('button', { class: 'btn play-choice', 'data-key': 'guest-photo' }, [
      picture('photo'), el('span', { class: 'play-label', text: t('play.photo') }),
    ]);
    photo.addEventListener('click', () => callbacks.onPhoto());
    const ride = el('button', { class: 'btn play-choice', 'data-key': 'guest-along' }, [
      picture('along'), el('span', { class: 'play-label', text: t('play.along') }),
    ]);
    ride.addEventListener('click', () => callbacks.onAlong());
    node.setAttribute('aria-label', name);
    node.replaceChildren(
      el('div', { class: 'play-who' }, [
        el('span', { class: 'play-who-face' }, [picture('eye')]),
        el('div', {}, [el('h2', { text: name }), el('p', { text: t(card.now.key, card.now.vars) })]),
        stop,
      ]),
      ...(pages.length ? [el('ul', { class: 'play-book', 'aria-label': t('play.book', { done: card.done, total: card.book.length }) }, pages)] : []),
      el('div', { class: 'play-row' }, [photo, ...(along ? [ride] : [])]),
    );
  }

  return {
    node,
    get shown() { return Boolean(card); },
    label: draw,
    show(next) {
      card = next;
      draw();
    },
    /** Whether getting on is possible now. */
    along(next) {
      if (next === along) return;
      along = next;
      draw();
    },
  };
}
