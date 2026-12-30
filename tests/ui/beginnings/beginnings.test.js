/** The cards of the choice of a beginning (TP1): what stands on them, and which tap does what. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { LOCALE_IDS, setLocale, t } from '../../../src/i18n/index.js';
import { createBeginnings } from '../../../src/ui/beginnings/index.js';
import { createSettle, SETTLE_MS } from 'pips-engine/ui/play/settle.js';
import messages from '../../../src/ui/beginnings/messages.js';
import { installDom } from 'pips-engine/testing/fake-dom.js';

function setUp(context, mine = {}) {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const document = installDom();
  setLocale('en');
  const cards = [{ name: null, picture: null, changed: false, undo: false }, { name: 'fair', picture: null, changed: false, undo: false, ...mine }];
  const calls = [];
  const note = (name) => (...args) => calls.push([name, ...args]);
  let time = 1000;
  const screen = createBeginnings(document.body, {
    cards: () => cards,
    onPick: note('pick'),
    onAnew: (name) => {
      calls.push(['anew', name]);
      Object.assign(cards[1], { changed: false, undo: true });
    },
    onBack: (name) => {
      calls.push(['back', name]);
      Object.assign(cards[1], { changed: true, undo: false });
    },
    onClose: note('close'),
  }, createSettle(document, () => time));
  const find = (key) => document.body.querySelector(`[data-key="${key}"]`);
  const texts = (node) => [node, ...node.walk()].map((part) => part.textContent).filter(Boolean).join(' ');
  const wait = (ms) => {
    time += ms;
    context.mock.timers.tick(ms);
  };
  return { screen, document, calls, cards, find, texts, wait };
}

/** A tap of a finger at a place, landing where it says. What stands round the button hears it first, and may stop it. */
function tap(node, from = [50, 50], to = from) {
  globalThis.document.dispatch('pointerdown');
  node.dispatch('pointerdown', { clientX: from[0], clientY: from[1] });
  let stopped = false;
  const click = { detail: 1, clientX: to[0], clientY: to[1] };
  const event = { ...click, target: node, preventDefault() {}, stopPropagation() { stopped = true; } };
  for (let round = node.parent; round; round = round.parent) for (const hear of round.listeners.get('click') ?? []) hear(event);
  if (!stopped) node.dispatch('click', click);
}

test('every language has every word', () => {
  assert.deepEqual(Object.keys(messages).sort(), [...LOCALE_IDS].sort());
  for (const [locale, words] of Object.entries(messages)) {
    assert.deepEqual(Object.keys(words), Object.keys(messages.en), locale);
    for (const key of ['anew', 'bringBack']) assert.ok(words[key].includes('{name}'), `${locale} ${key}`);
    for (const key of ['again', 'restore']) assert.ok(words[key].length <= 18, `${locale} ${key} is a short word`);
  }
});

test('a card for the empty island and one for the fair, each with its picture and name, and nothing locked', (context) => {
  const ui = setUp(context);
  ui.screen.open();
  assert.equal(ui.texts(ui.find('card-empty')), 'Empty island');
  assert.equal(ui.texts(ui.find('card-fair')), 'Village fair');
  assert.equal(ui.document.activeElement, ui.find('card-empty'));
  assert.equal(ui.document.body.querySelectorAll('.beginnings-card').length, 2);
  const picture = [...ui.find('card-fair').walk()].find((node) => node.tagName === 'IMG');
  assert.match(picture.getAttribute('src'), /beginnings\/fair\.webp$/);
  assert.equal(ui.find('anew-fair'), null);
  assert.equal(ui.find('back-fair'), null);
});

test('a card that was built on says so, and its button begins it anew and then brings it back', (context) => {
  const ui = setUp(context, { changed: true });
  ui.screen.open();
  ui.wait(SETTLE_MS);
  assert.equal(ui.texts(ui.find('card-fair')), `Village fair ${t('beginnings.goOn')}`);
  assert.equal(ui.find('anew-fair').getAttribute('aria-label'), 'Village fair: start again');
  assert.equal(ui.texts(ui.find('anew-fair')), t('beginnings.again'));
  // The button is not inside the card: a tap on the card never begins it anew.
  assert.equal(ui.find('card-fair').contains(ui.find('anew-fair')), false);
  tap(ui.find('anew-fair'));
  assert.deepEqual(ui.calls, [['anew', 'fair']]);
  // The way back is there at once, with a word on it, and the keyboard stands on it.
  assert.equal(ui.document.activeElement, ui.find('back-fair'));
  assert.equal(ui.texts(ui.find('back-fair')), t('beginnings.restore'));
  assert.equal(ui.find('back-fair').getAttribute('aria-label'), 'Village fair: bring it back');
  // A second tap right after does nothing.
  tap(ui.find('back-fair'));
  assert.equal(ui.calls.length, 1);
  ui.wait(SETTLE_MS);
  tap(ui.find('back-fair'));
  assert.deepEqual(ui.calls.at(-1), ['back', 'fair']);
});

test('a tap that slides onto the small button does nothing; a key always works', (context) => {
  const ui = setUp(context, { changed: true });
  ui.screen.open();
  ui.wait(SETTLE_MS);
  tap(ui.find('anew-fair'), [50, 50], [50, 80]);
  assert.deepEqual(ui.calls, []);
  ui.find('anew-fair').click();
  assert.deepEqual(ui.calls, [['anew', 'fair']]);
});

test('the tap that opened the screen does not pick a card, and Escape or back leaves', (context) => {
  const ui = setUp(context);
  ui.screen.open();
  tap(ui.find('card-fair'));
  assert.deepEqual(ui.calls, []);
  ui.wait(SETTLE_MS);
  tap(ui.find('card-fair'));
  tap(ui.find('card-empty'));
  ui.find('beginnings-back').click();
  assert.deepEqual(ui.calls, [['pick', 'fair'], ['pick', null], ['close']]);
  ui.screen.close();
  assert.equal(ui.document.body.querySelectorAll('.beginnings-card').length, 0);
});
