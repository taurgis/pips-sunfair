/** Build, the tray and the hand: the kinds and their things, what is on the cart and the bench, what cannot be had. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createDock } from '../../../src/ui/play/dock.js';
import '../../../src/ui/names/index.js';
import { classed, drawings, installPlayDom, keyed, recorder, under } from './dom.js';

/** The tray with a game behind it that answers as app/building.js does. */
function dock() {
  installPlayDom();
  const { asked, callbacks } = recorder();
  const made = createDock(callbacks);
  made.buttons(['help']);
  made.label();
  const [build, tray, close, held, drop] = made.nodes;
  return { ...made, dock: made, build, tray, close, held, drop, asked };
}

const item = (kind, ready = true, left, group) => ({ kind, name: kind, picture: '', ready, left, group });
const tabs = (tray) => under(tray).filter((one) => one.getAttribute('data-key')?.startsWith('tab-') && !one.hidden)
  .map((one) => one.getAttribute('data-key'));
const count = (node) => classed(node, 'play-count');

test('Build opens the kinds: rides and stalls from the start, the others when they are of use', () => {
  const { dock: made, build, tray, close } = dock();
  assert.equal(tray.hidden, true);
  assert.equal(close.hidden, true);
  build.click();
  assert.equal(made.view, 'kinds');
  assert.equal(build.hidden, true);
  assert.deepEqual(tabs(tray), ['tab-rides', 'tab-stalls']);
  made.buttons(['tab-green', 'tab-path', 'tab-track']);
  assert.equal(tabs(tray).length, 5);
  assert.equal(keyed(tray, 'tab-path').getAttribute('aria-label'), 'Pad');
  close.click();
  assert.equal(tray.hidden, true);
});

test('a kind shows its things with itself in front as the way back, and Build opens there again', () => {
  const { dock: made, build, tray, close, asked } = dock();
  build.click();
  keyed(tray, 'tab-rides').click();
  assert.deepEqual(asked.at(-1), ['onTab', 'rides']);
  made.strip('rides', [item('carousel', true, 3)], null);
  assert.equal(made.view, 'things');
  assert.deepEqual(tabs(tray), ['tab-rides']);
  assert.ok(keyed(tray, 'tab-rides').classList.contains('play-tab--back'));
  keyed(tray, 'tab-rides').click();
  assert.deepEqual(asked.at(-1), ['onTab', null]);
  made.strip(null, [], null);
  assert.equal(made.view, 'kinds');
  close.click();
  made.strip(null, [], null);
  build.click();
  assert.deepEqual(asked.at(-1), ['onTab', 'rides']);
});

test('what is chosen goes into the hand: a tap on it shows its kind again, the cross puts it back', () => {
  const { dock: made, build, tray, held, drop, asked } = dock();
  made.strip('rides', [item('carousel', true, 3)], null);
  keyed(tray, 'item-carousel').click();
  made.strip('rides', [item('carousel', true, 3)], 'carousel');
  assert.equal(made.view, 'closed');
  assert.ok(made.holds);
  assert.equal(held.hidden, false);
  assert.equal(drop.hidden, false);
  assert.equal(build.hidden, true);
  assert.deepEqual(drawings(held), ['carousel']);
  held.click();
  assert.deepEqual(asked.at(-1), ['onTab', 'rides']);
  made.strip('rides', [item('carousel', true, 3)], null);
  assert.equal(made.view, 'things');
  made.strip('rides', [item('carousel', true, 3)], 'carousel');
  drop.click();
  assert.deepEqual(asked.at(-1), ['onTab', null]);
  made.strip(null, [], null);
  assert.equal(held.hidden, true);
  assert.equal(build.hidden, false);
});

test('a path goes straight into the hand, and the coaster too until there is a train to choose', () => {
  const { dock: made, held, tray } = dock();
  made.buttons(['tab-path', 'tab-track']);
  made.strip('path', [], null);
  assert.equal(made.view, 'closed');
  assert.deepEqual(drawings(held), ['path']);
  made.strip('track', [], null);
  assert.deepEqual(drawings(held), ['track']);
  // With the train come there is a choice, also though one kind of rails is chosen from the start.
  made.strip(null, [], null);
  made.strip('track', [item('coaster'), item('train')], 'coaster');
  assert.equal(made.view, 'things');
  keyed(tray, 'item-train').click();
  made.strip('track', [item('coaster'), item('train')], 'train');
  assert.equal(made.view, 'closed');
  assert.deepEqual(drawings(held), ['train']);
});

test('the game closes the tray when something in the park is chosen', () => {
  const { dock: made, build } = dock();
  made.strip('rides', [item('carousel', true, 3)], null);
  made.strip('rides', [item('carousel', true, 3)], null, true);
  assert.equal(made.view, 'closed');
  assert.equal(build.hidden, false);
});

test('the same things keep their buttons, so the keyboard keeps its place', () => {
  const { dock: made, tray, asked } = dock();
  made.strip('rides', [item('carousel', true, 3), item('teacups', true, 3)], null);
  const carousel = keyed(tray, 'item-carousel');
  made.strip('rides', [item('carousel', true, 2), item('teacups', true, 2)], null);
  assert.equal(keyed(tray, 'item-carousel'), carousel);
  carousel.click();
  assert.deepEqual(asked, [['onItem', 'carousel']]);
});

test('a thin line stands between two groups of things', () => {
  const { dock: made, tray } = dock();
  made.strip('green', [item('tulip', true, undefined, 'last'), item('tree', true, undefined, 'trees'), item('bush', true, undefined, 'trees')], null);
  const first = (kind) => keyed(tray, `item-${kind}`).classList.contains('play-item--first');
  assert.deepEqual(['tulip', 'tree', 'bush'].map(first), [false, true, false]);
});

test('what cannot be had now says why, shows it, and still answers a tap', () => {
  const { dock: made, tray, asked } = dock();
  made.strip('rides', [item('carousel', false, 0)], null);
  const button = keyed(tray, 'item-carousel');
  assert.equal(button.getAttribute('aria-disabled'), 'true');
  assert.match(button.getAttribute('aria-label'), /de kar is leeg/);
  assert.deepEqual(drawings(button), ['carousel', 'cart']);
  button.click();
  assert.deepEqual(asked, [['onItem', 'carousel']]);
});

test('a gift stands in front with a bow, also when the cart is empty', () => {
  const { dock: made, tray } = dock();
  made.strip('rides', [{ kind: 'teacups', name: 'Theekopjes', picture: '', gift: true, ready: true }, item('carousel', false, 0)], null);
  const gift = keyed(tray, 'item-teacups');
  assert.deepEqual(drawings(gift), ['teacups', 'bow']);
  assert.ok(gift.classList.contains('play-item--gift'));
  assert.equal(gift.getAttribute('aria-disabled'), 'false');
  assert.equal(gift.getAttribute('aria-label'), 'Theekopjes, een cadeau');
  assert.deepEqual(drawings(keyed(tray, 'item-carousel')), ['carousel', 'cart']);
});

test('the cart is a number on Build and on Rides, who is free a number on Stalls', () => {
  const { dock: made, build, tray } = dock();
  made.cart(3);
  made.bench(2, 3);
  assert.equal(count(build).textContent, '3');
  assert.equal(build.getAttribute('aria-label'), 'Bouwen, Op de kar: nog 3 attracties');
  build.click();
  assert.equal(count(keyed(tray, 'tab-rides')).textContent, '3');
  assert.equal(count(keyed(tray, 'tab-stalls')).textContent, '2');
  assert.match(keyed(tray, 'tab-stalls').getAttribute('aria-label'), /Vriendjes op de bank: 2 van 3/);
  made.cart(0);
  assert.equal(count(build).hidden, true);
});

test('a picture of the thing itself is used when the game gives one', () => {
  const { dock: made, tray } = dock();
  made.strip('rides', [{ ...item('carousel'), picture: 'data:image/png;base64,AAAA' }], null);
  const image = under(keyed(tray, 'item-carousel')).find((one) => one.tagName === 'IMG');
  assert.equal(image.getAttribute('src'), 'data:image/png;base64,AAAA');
});
