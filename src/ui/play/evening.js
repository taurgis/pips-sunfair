/**
 * @file The evening card, low at the edge: what Pip asks, how it went in pictures, the letter for tomorrow, and two
 * ways on that are as friendly as each other. Pip's words are on the card: there is no second box beside it.
 */
import { t } from '../../i18n/index.js';
import './evening.css';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import { pageSettle, settling } from '../base/settle.js';
import { face, picture } from './pictures/index.js';
import { createSpeaker } from './speaker.js';

/** @typedef {import('../../contracts.js').EveningCard} EveningCard */

/** The picture of each letter. */
const LETTERS = { plain: 'plain', warm: 'need-hot', rain: 'need-wet' };
/** Where "look a bit more" turns the sun: late in the afternoon. */
const BACK_TO = 1100;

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

  // The card comes by itself, maybe under a finger on its way to a tab: its buttons wait, and for a pause in the taps.
  const settle = pageSettle();
  settle.guard(node);
  /** Where Pip's words stand on the card. @type {HTMLElement|null} */
  let speech = null;
  const speaker = createSpeaker(callbacks, () => speech && speaker.show(speech, asked));

  function open(button, area) {
    if (opened === area) return;
    opened = area;
    button.setAttribute('aria-disabled', 'true');
    button.classList.add('play-open--done');
    callbacks.onOpen(area);
  }

  /** What Pip says, with the button that reads it aloud. */
  function question() {
    speech = null;
    if (!asked) return null;
    const read = callbacks.onRead && speaker.shown ? el('button', {
      class: 'btn btn--small play-read', 'data-key': 'evening-read', 'aria-label': t('play.read'), onClick: () => speaker.tap(asked),
    }, [icon(speaker.icon, 'play')]) : null;
    speech = el('div', { class: 'play-ask' }, [el('p', { text: t(asked.key, asked.vars) }), ...speaker.nodes, ...(read ? [read] : [])]);
    speaker.show(speech, asked);
    return speech;
  }

  /** @param {boolean} [came] the card is new */
  function draw(came = false) {
    node.hidden = !card;
    // An offer of sound goes with its card: the next evening starts without it.
    if (!card) return void speaker.show(node, null);
    // The buttons are made anew: while the old ones waited, so do the new ones.
    const waits = came || settling(node);
    const ask = question();
    node.setAttribute('aria-label', t('play.evening.title'));
    const one = card.letters.length === 1;
    const letters = card.letters.map((kind) => choice(
      `letter-${kind}`, one ? 'sunrise' : LETTERS[kind], one ? t('play.evening.morning') : t(`play.letter.${kind}`),
      () => callbacks.onLetter(kind), one ? 'play-choice--go' : '',
    ));
    const stop = choice('evening-home', 'stop', t('play.evening.stop'), () => callbacks.onHome());
    const back = choice('evening-back', 'back', t('play.evening.back'), () => callbacks.onSun(BACK_TO, 'end'));
    // `aria-disabled` is the card's own to write here: the wait leaves it alone.
    const cloud = card.opens ? el('button', { class: 'btn play-open', 'data-key': 'open', 'aria-disabled': 'false' }, [
      picture('blow'), el('span', { class: 'play-label', text: t('play.evening.opens') }),
    ]) : null;
    cloud?.addEventListener('click', () => open(cloud, card.opens));
    node.replaceChildren(
      ...(ask ? [ask] : []),
      el('div', { class: 'evening-day' }, [guests(card), ...(card.next ? [way(card)] : [])]),
      ...(cloud ? [cloud] : []),
      // One letter stands beside "stop", as large; three have a row of their own.
      el('div', { class: 'play-row' }, one ? [stop, ...letters] : letters),
      el('div', { class: 'play-row play-row--last' }, one ? [back] : [back, stop]),
    );
    if (waits) settle.wait(node.querySelectorAll('button'), { card: true });
  }

  return {
    node,
    label: () => draw(),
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
      draw(Boolean(came));
      if (came) /** @type {HTMLElement|null} */ (node.querySelector('.play-choice--go'))?.focus?.({ preventScroll: true });
    },
  };
}
