/** The card of a chosen ride or stall: a glance, and the rest after a tap. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createAboutCard } from '../../../src/ui/play/about.js';
import '../../../src/ui/play/index.js';
import { classed, drawings, installPlayDom, keyed, recorder, under } from './dom.js';

const guest = (n, mood = null) => ({ n, animal: /** @type {const} */ ('rabbit'), look: 0, paint: 0, mood });
const ride = (more = {}) => ({
  id: 4, kind: 'carousel', guests: 12, glad: 9, needs: [{ need: 'thirsty', count: 3 }], line: 2, faces: [guest(1), guest(2, 'thirsty')], most: null, ...more,
});

function made() {
  installPlayDom();
  const { asked, callbacks } = recorder({ onRead() {} });
  let grown = 0;
  const card = createAboutCard({ ...callbacks, onAbout: () => asked.push(['onAbout']) }, () => { grown += 1; });
  return { ...card, show: card.show, card, asked, grown: () => grown };
}

test('at a glance: its picture, one whole number, and a heart or a need on every face', () => {
  const { node, card } = made();
  assert.equal(node.hidden, true);
  card.show(ride());
  assert.equal(node.hidden, false);
  assert.match(classed(node, 'about-count').textContent, /^12 /);
  assert.deepEqual(drawings(classed(node, 'about-what')), ['carousel']);
  assert.deepEqual(drawings(classed(node, 'about-faces')).filter((name) => !name.startsWith('face-')), ['heart', 'need-thirsty']);
  assert.equal(classed(node, 'about-rest').hidden, true, 'the rest is asked for');
});

test('a tap anywhere on the card opens the rest and one more folds it; it says that it grew', () => {
  const { node, card, grown } = made();
  let moved = 0;
  card.show(ride(), () => { moved += 1; });
  node.click();
  assert.equal(card.open, true);
  assert.equal(classed(node, 'about-rest').hidden, false);
  const numbers = under(classed(node, 'about-tiles')).filter((one) => one.tagName === 'B').map((one) => one.textContent);
  assert.deepEqual(numbers, ['9', '3', '2']);
  assert.equal(keyed(node, 'about-more').getAttribute('aria-expanded'), 'true');
  keyed(node, 'about-more').click();
  assert.equal(card.open, false);
  assert.deepEqual([grown(), moved], [2, 2]);
});

test('it stays open while the day goes on, and another ride is met at a glance', () => {
  const { node, card } = made();
  card.show(ride());
  node.click();
  card.show(ride({ guests: 13 }));
  assert.equal(card.open, true);
  card.show(ride({ id: 5 }));
  assert.equal(card.open, false);
});

test('nobody yet: words, no faces and nothing that looks like a bad mark', () => {
  const { node, card } = made();
  card.show(ride({ guests: 0, glad: 0, needs: [], faces: [], line: 0 }));
  assert.doesNotMatch(classed(node, 'about-count').textContent, /\d/);
  assert.equal(classed(node, 'about-faces').hidden, true);
  node.click();
  assert.deepEqual(drawings(classed(node, 'about-tiles')), ['queue']);
});

test('the cross lets go of what is chosen and opens nothing', () => {
  const { node, card, asked } = made();
  card.show(ride());
  keyed(node, 'about-close').click();
  assert.deepEqual(asked, [['onAbout']]);
  assert.equal(card.open, false);
});
