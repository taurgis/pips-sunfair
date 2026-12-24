/** The tabs and their strip: what is there from the start, what is on the cart and on the bench, what cannot be had. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createDock } from '../../../src/ui/play/dock.js';
import '../../../src/ui/names/index.js';
import { classed, drawings, installPlayDom, keyed, recorder, under } from './dom.js';

function dock() {
  installPlayDom();
  const { asked, callbacks } = recorder();
  const made = createDock(callbacks);
  const [tools, strip] = made.nodes;
  return { ...made, dock: made, tools, strip, asked };
}

const item = (kind, ready = true, left) => ({ kind, name: kind, picture: '', ready, left });
const tabs = (tools) => under(tools).filter((one) => one.tagName === 'BUTTON' && !one.hidden).map((one) => one.getAttribute('data-key'));

test('rides and stalls are there from the start, the other tabs come when they are of use', () => {
  const { tools, buttons, label } = dock();
  label();
  buttons(['help']);
  assert.deepEqual(tabs(tools), ['tab-rides', 'tab-stalls']);
  assert.ok(!tools.classList.contains('play-tools--many'));
  buttons(['tab-green', 'tab-path', 'tab-track']);
  assert.equal(tabs(tools).length, 5);
  assert.ok(tools.classList.contains('play-tools--many'));
  assert.equal(keyed(tools, 'tab-path').getAttribute('aria-label'), 'Pad');
});

test('a tab opens its strip, and a tap on the open tab closes it', () => {
  const { dock: made, tools, strip, asked } = dock();
  keyed(tools, 'tab-rides').click();
  made.strip('rides', [item('carousel', true, 3)], null);
  assert.equal(strip.hidden, false);
  assert.equal(made.open, 'rides');
  assert.equal(keyed(tools, 'tab-rides').getAttribute('aria-pressed'), 'true');
  keyed(tools, 'tab-rides').click();
  assert.deepEqual(asked, [['onTab', 'rides'], ['onTab', null]]);
  made.strip(null, [], null);
  assert.equal(strip.hidden, true);
});

test('the same things keep their buttons, so the keyboard keeps its place', () => {
  const { dock: made, strip, asked } = dock();
  made.strip('rides', [item('carousel', true, 3), item('teacups', true, 3)], null);
  const carousel = keyed(strip, 'item-carousel');
  made.strip('rides', [item('carousel', true, 2), item('teacups', true, 2)], 'carousel');
  assert.equal(keyed(strip, 'item-carousel'), carousel);
  assert.equal(carousel.getAttribute('aria-pressed'), 'true');
  carousel.click();
  assert.deepEqual(asked, [['onItem', 'carousel']]);
});

test('what cannot be had now says why, shows it, and still answers a tap', () => {
  const { dock: made, strip, asked } = dock();
  made.strip('rides', [item('carousel', false, 0)], null);
  const button = keyed(strip, 'item-carousel');
  assert.equal(button.getAttribute('aria-disabled'), 'true');
  assert.match(button.getAttribute('aria-label'), /de kar is leeg/);
  assert.deepEqual(drawings(button), ['carousel', 'cart']);
  button.click();
  assert.deepEqual(asked, [['onItem', 'carousel']]);
});

test('a gift stands in front with a bow, without the number of the cart, also when the cart is empty', () => {
  const { dock: made, strip } = dock();
  made.strip('rides', [{ kind: 'teacups', name: 'Theekopjes', picture: '', gift: true, ready: true }, item('carousel', false, 0)], null);
  const gift = keyed(strip, 'item-teacups');
  assert.deepEqual(drawings(gift), ['teacups', 'bow']);
  assert.ok(gift.classList.contains('play-item--gift'));
  assert.equal(gift.getAttribute('aria-disabled'), 'false');
  assert.equal(gift.getAttribute('aria-label'), 'Theekopjes, een cadeau');
  assert.equal(classed(strip, 'play-chip').getAttribute('aria-label'), 'Op de kar: nog 0 attracties');
  assert.deepEqual(drawings(keyed(strip, 'item-carousel')), ['carousel', 'cart']);
});

test('the cart says how many rides are left, the bench who is free', () => {
  const { dock: made, strip } = dock();
  const chip = classed(strip, 'play-chip');
  made.strip('rides', [item('carousel', true, 3)], null);
  assert.equal(chip.getAttribute('aria-label'), 'Op de kar: nog 3 attracties');
  made.strip('stalls', [item('icecream')], null);
  assert.equal(chip.hidden, true);
  made.bench(2, 3);
  assert.equal(chip.hidden, false);
  assert.equal(chip.getAttribute('aria-label'), 'Vriendjes op de bank: 2 van 3');
  assert.equal(drawings(chip).filter((name) => name === 'friend').length, 2);
  made.bench(0, 3);
  assert.ok(chip.classList.contains('play-chip--empty'));
});

test('a picture of the thing itself is used when the game gives one', () => {
  const { dock: made, strip } = dock();
  made.strip('rides', [{ ...item('carousel'), picture: 'data:image/png;base64,AAAA' }], null);
  const image = under(keyed(strip, 'item-carousel')).find((one) => one.tagName === 'IMG');
  assert.equal(image.getAttribute('src'), 'data:image/png;base64,AAAA');
});
