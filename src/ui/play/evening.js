/**
 * @file The evening card, low at the edge: what Pip asks, how it went in pictures, the letter for tomorrow, and two
 * ways on that are as friendly as each other. Pip's words are on the card: there is no second box beside it.
 */
import { t } from '../../i18n/index.js';
import './evening.css';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import { face, picture } from './pictures/index.js';

/** @typedef {import('../../contracts.js').EveningCard} EveningCard */

/** The picture of each letter. */
const LETTERS = { plain: 'plain', warm: 'need-hot', rain: 'need-wet' };
/** Where "look a bit more" turns the sun: late in the afternoon. */
const BACK_TO = 1100;
/** The card comes by itself, maybe under a finger on its way to a tab: so long it hears nothing, in ms. */
const DEAF_MS = 600;

/** Who had a good day: faces with a heart, and how many there were. Nobody at all: who came to visit. @param {EveningCard} card */
function guests({ happy, visitors, faces = [] }) {
  const words = happy ? t('play.evening.glad', { count: happy }) : t('play.evening.came', { count: visitors });
  return el('div', { class: 'evening-glad' }, [
    el('span', { class: 'evening-faces', 'aria-hidden': 'true' }, faces.map(({ animal, look, paint }) => el('span', { class: 'evening-face' }, [
      face(animal, look, paint), picture('heart'),
    ]))),
    el('b', { text: words }),
  ]);
}

/** The hearts of today fill the way to the next cloud. @param {EveningCard} card */
function way({ next, hearts, opens }) {
  if (!next) return null;
  const part = (name, wide) => {
    const node = el('i', { class: name });
    node.style.transform = `scaleX(${wide.toFixed(3)})`;
    return node;
  };
  return el('div', {
    class: 'evening-way', role: 'img',
    'aria-label': `${t('play.evening.hearts', { count: hearts })}. ${opens ? t('play.evening.opens') : t('play.evening.next', { left: next.left })}`,
  }, [
    picture('heart'),
    el('span', { class: 'evening-bar' }, [part('evening-today', next.to), part('evening-before', next.from)]),
    picture('cloud'),
  ]);
}

const choice = (key, name, words, onClick, extra = '') => el('button', {
  class: `btn play-choice ${extra}`.trim(), 'data-key': key, onClick,
}, [picture(name), el('span', { class: 'play-label', text: words })]);

/** @param {import('../../contracts.js').PlayCallbacks} callbacks */
export function createEveningCard(callbacks) {
  const node = el('section', { class: 'card play-evening', role: 'dialog', hidden: '' });
  /** @type {EveningCard|null} */
  let card = null;
  /** A cloud is opened once. */
  let opened = null;
  /** Pip's words of the evening. @type {import('../../contracts.js').Line|null} */
  let asked = null;

  /** `data-ready` is there once the card listens. */
  let waking = 0;
  /** A finger came down on the card since it listens: one that was on the glass before does not count. */
  let landed = false;
  const listens = () => node.getAttribute('data-ready') !== null;
  node.addEventListener('pointerdown', () => { landed = listens(); });

  /** A press that counts. A key, or a screen reader, comes without a finger: `detail` is 0 then. */
  const heard = (run) => (event) => {
    if (listens() && (landed || !event?.detail)) run();
  };

  function deafen() {
    window.clearTimeout(waking);
    node.removeAttribute('data-ready');
    landed = false;
    waking = window.setTimeout(() => node.setAttribute('data-ready', ''), DEAF_MS);
  }

  function open(button, area) {
    if (opened === area) return;
    opened = area;
    button.setAttribute('aria-disabled', 'true');
    button.classList.add('play-open--done');
    callbacks.onOpen(area);
  }

  /** What Pip says, with the button that reads it aloud. */
  function question() {
    if (!asked) return null;
    const read = callbacks.onRead ? el('button', {
      class: 'btn btn--small play-read', 'data-key': 'evening-read', 'aria-label': t('play.read'), onClick: () => callbacks.onRead?.(asked),
    }, [icon('soundOn', 'play')]) : null;
    return el('div', { class: 'play-ask' }, [el('p', { text: t(asked.key, asked.vars) }), ...(read ? [read] : [])]);
  }

  function draw() {
    node.hidden = !card;
    if (!card) return;
    const ask = question();
    node.setAttribute('aria-label', t('play.evening.title'));
    const one = card.letters.length === 1;
    const letters = card.letters.map((kind) => choice(
      `letter-${kind}`, one ? 'sunrise' : LETTERS[kind], one ? t('play.evening.morning') : t(`play.letter.${kind}`),
      heard(() => callbacks.onLetter(kind)), one ? 'play-choice--go' : '',
    ));
    const stop = choice('evening-home', 'stop', t('play.evening.stop'), heard(() => callbacks.onHome()));
    const back = choice('evening-back', 'back', t('play.evening.back'), heard(() => callbacks.onSun(BACK_TO, 'end')));
    const cloud = card.opens ? el('button', { class: 'btn play-open', 'data-key': 'open' }, [
      picture('blow'), el('span', { class: 'play-label', text: t('play.evening.opens') }),
    ]) : null;
    cloud?.addEventListener('click', heard(() => open(cloud, card.opens)));
    node.replaceChildren(
      ...(ask ? [ask] : []),
      el('div', { class: 'evening-day' }, [guests(card), ...(card.next ? [way(card)] : [])]),
      ...(cloud ? [cloud] : []),
      // One letter stands beside "stop", as large; three have a row of their own.
      el('div', { class: 'play-row' }, one ? [stop, ...letters] : letters),
      el('div', { class: 'play-row play-row--last' }, one ? [back] : [back, stop]),
    );
  }

  return {
    node,
    label: draw,
    /** Pip's words while the card is there. @param {import('../../contracts.js').Line} line */
    ask(line) {
      if (!card) return;
      asked = line;
      draw();
    },
    /** @param {EveningCard|null} next */
    show(next) {
      const came = next && !card;
      card = next;
      if (!next) {
        opened = null;
        asked = null;
      }
      if (came) deafen();
      draw();
      if (came) /** @type {HTMLElement|null} */ (node.querySelector('.play-choice--go'))?.focus?.({ preventScroll: true });
    },
  };
}
