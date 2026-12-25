/** Pip's words, the evening card and the card of a visitor. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerMessages } from '../../../src/i18n/index.js';
import { createEveningCard } from '../../../src/ui/play/evening.js';
import { createGuestCard } from '../../../src/ui/play/guest.js';
import { createSay } from '../../../src/ui/play/say.js';
import '../../../src/ui/names/index.js';
import { classed, drawings, installPlayDom, keyed, recorder, under } from './dom.js';

const card = (letters, opens = null) => ({
  happy: 37, visitors: 52, hearts: 120, next: { area: 'garden', left: 63, from: 0.1, to: 0.7 }, opens, letters,
  faces: [{ animal: 'rabbit', look: 0, paint: 0 }, { animal: 'duck', look: 1, paint: 2 }],
});
const keys = (node) => under(node).filter((one) => one.tagName === 'BUTTON').map((one) => one.getAttribute('data-key'));

function evening() {
  const page = installPlayDom();
  const { asked, callbacks } = recorder();
  const made = createEveningCard(callbacks);
  /** The card comes and has begun to listen. */
  const comes = (next) => {
    made.show(next);
    page.advance(600);
  };
  return { ...made, show: comes, comes: made.show, asked, page };
}

test('a card that has just come hears no tap, nor one of a finger that was down before it came', () => {
  const { node, comes, asked, page } = evening();
  comes(card(['plain'], 'garden'));
  for (const key of ['evening-home', 'letter-plain', 'evening-back', 'open']) keyed(node, key).click();
  page.advance(500);
  node.dispatch('pointerdown');
  page.advance(100);
  // The finger landed while it did not listen: lifted later, it still does not count.
  keyed(node, 'evening-home').dispatch('click', { detail: 1 });
  // And one that never landed on the card was on the glass before it came.
  keyed(node, 'letter-plain').dispatch('click', { detail: 1 });
  assert.deepEqual(asked, []);
  node.dispatch('pointerdown');
  keyed(node, 'evening-home').dispatch('click', { detail: 1 });
  assert.deepEqual(asked, [['onHome']]);
  // With new numbers it is the same card, which still listens.
  comes(card(['plain'], 'garden'));
  keyed(node, 'letter-plain').click();
  assert.deepEqual(asked.at(-1), ['onLetter', 'plain']);
});

test('one letter: tomorrow and stop stand beside each other, as large', () => {
  const { node, show, asked } = evening();
  show(card(['plain']));
  assert.deepEqual(keys(node), ['evening-home', 'letter-plain', 'evening-back']);
  keyed(node, 'letter-plain').click();
  keyed(node, 'evening-home').click();
  keyed(node, 'evening-back').click();
  assert.deepEqual(asked, [['onLetter', 'plain'], ['onHome'], ['onSun', 1100, 'end']]);
});

test('three letters, each with its own picture', () => {
  const { node, show } = evening();
  show(card(['plain', 'warm', 'rain']));
  assert.deepEqual(keys(node), ['letter-plain', 'letter-warm', 'letter-rain', 'evening-back', 'evening-home']);
  assert.deepEqual(drawings(keyed(node, 'letter-rain')), ['need-wet']);
});

test('a cloud is opened once', () => {
  const { node, show, asked, label } = evening();
  show(card(['plain'], 'garden'));
  keyed(node, 'open').click();
  keyed(node, 'open').click();
  label();
  keyed(node, 'open').click();
  assert.deepEqual(asked, [['onOpen', 'garden']]);
});

test('the card says who is glad, without a fraction, and how far it is to the cloud', () => {
  const { node, show } = evening();
  show(card(['plain']));
  const text = () => under(node).find((one) => one.tagName === 'B').textContent;
  assert.equal(text(), '37 blije gasten');
  assert.equal(under(node).filter((one) => one.className === 'evening-face').length, 2);
  assert.equal(classed(node, 'evening-way').getAttribute('aria-label'), '120 hartjes erbij. Nog 63 hartjes tot de volgende wolk.');
  assert.equal(classed(node, 'evening-today').style.transform, 'scaleX(0.700)');
  assert.equal(classed(node, 'evening-before').style.transform, 'scaleX(0.100)');
  show({ ...card(['plain']), happy: 0, faces: [], next: null });
  assert.equal(text(), '52 gasten op bezoek');
  assert.equal(classed(node, 'evening-way') ?? null, null, 'no way on the free island');
  show(null);
  assert.equal(node.hidden, true);
});

test('the card of a visitor shows its book, and can be closed', () => {
  installPlayDom();
  const { asked, callbacks } = recorder();
  const { node, show, along } = createGuestCard(callbacks);
  show({ n: 3, book: ['carousel', 'hungry', 'teacups'], done: 1, now: { key: 'play.say.watching' } });
  assert.equal(node.getAttribute('aria-label'), 'Een bezoeker');
  assert.deepEqual(drawings(classed(node, 'play-book')), ['carousel', 'need-hungry', 'teacups']);
  assert.equal(under(node).filter((one) => one.className.includes('play-page--done')).length, 1);
  assert.equal(keyed(node, 'guest-along'), null);
  along(true);
  keyed(node, 'guest-along').click();
  keyed(node, 'guest-photo').click();
  keyed(node, 'follow').click();
  assert.deepEqual(asked, [['onAlong'], ['onPhoto'], ['onFollow', null]]);
});

test('a visitor without a name is called by the animal and what it wears', () => {
  installPlayDom();
  registerMessages('demo', { nl: { cap: 'met de rode pet' } });
  const { node, show } = createGuestCard(recorder().callbacks);
  const visit = { n: 0, book: [], done: 0, now: { key: 'play.say.watching' } };
  show({ ...visit, animal: 'rabbit' });
  assert.equal(node.getAttribute('aria-label'), 'Konijn');
  show({ ...visit, animal: 'rabbit', wears: { key: 'demo.cap' } });
  assert.equal(node.getAttribute('aria-label'), 'Konijn met de rode pet');
  show({ ...visit, animal: 'rabbit', name: 'Mo' });
  assert.equal(node.getAttribute('aria-label'), 'Mo');
});

function say(extra) {
  const page = installPlayDom();
  const root = page.document.createElement('div');
  const made = createSay(recorder(extra).callbacks, root);
  const [bubble, hand] = made.nodes;
  return { ...made, root, bubble, hand };
}

test('Pip\'s words come with a drawing, and can be read again when the game can speak', () => {
  const read = [];
  const { show, bubble } = say({ onRead: (line) => read.push(line.key) });
  show({ key: 'play.refuse.no-room' });
  assert.equal(bubble.hidden, false);
  assert.deepEqual(drawings(bubble), ['room']);
  assert.ok(under(bubble).some((one) => one.textContent === 'Daar past het niet.'));
  keyed(bubble, 'read').click();
  assert.deepEqual(read, ['play.refuse.no-room']);
  show(null);
  assert.equal(bubble.hidden, true);
});

test('without a voice there is no button to read, and a yes does what was offered', () => {
  const { show, bubble } = say();
  let yes = 0;
  show({ key: 'play.refuse.no-friend' }, { offer: { kind: 'icecream', onYes: () => { yes += 1; } } });
  assert.equal(keyed(bubble, 'read').hidden, true);
  // A friend, an arrow and the stall, with words.
  assert.deepEqual(drawings(keyed(bubble, 'offer')), ['friend', 'icecream']);
  assert.ok(under(keyed(bubble, 'offer')).some((one) => one.textContent === 'Verhuis een vriendje'));
  keyed(bubble, 'offer').click();
  assert.equal(yes, 1);
  assert.ok(bubble.classList.contains('play-say--up'));
});

test('the hand points at the button that is named, over it in the lower half', () => {
  const { show, root, hand, bubble, point } = say();
  const target = root.appendChild(document.createElement('button'));
  target.setAttribute('data-key', 'tab-rides');
  target.getBoundingClientRect = () => ({ left: 90, top: 590, bottom: 660, width: 90 });
  show({ key: 'play.say.welcome' }, { point: 'tab-rides' });
  assert.equal(hand.hidden, false);
  assert.equal(hand.style.transform, 'translate(135px, 590px)');
  assert.ok(bubble.classList.contains('play-say--up'));
  target.hidden = true;
  point();
  assert.equal(hand.hidden, true);
});
