/** A finger never decides by accident: quick taps on what has just changed are dropped, and a tap
 *  that slid a little still counts. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { guardGhostTaps } from '../../../src/ui/base/ghost-taps.js';
import { countSlidTaps } from '../../../src/ui/base/slid-taps.js';

/** A tap as the page hears it; says whether it still reached anybody. */
function ghostSetup() {
  let click = () => {};
  guardGhostTaps({ addEventListener: (_, listener) => { click = listener; } });
  const button = () => ({ dataset: {}, closest() { return this; } });
  const tap = (target, at, x = 100, y = 100, detail = 1) => {
    let reached = true;
    click({ detail, target, clientX: x, clientY: y, timeStamp: at, preventDefault() { reached = false; }, stopImmediatePropagation() {} });
    return reached;
  };
  return { tap, button };
}

test('quick taps press one button, not the one that comes in its place', () => {
  const { tap, button } = ghostSetup();
  const menu = button();
  const under = button();
  assert.equal(tap(menu, 1000), true);
  assert.equal(tap(under, 1120), false);
  assert.equal(tap(under, 1240), false);
  // A moment later it is meant.
  assert.equal(tap(under, 1800), true);
});

test('the same button, another place and a key are never held back', () => {
  const { tap, button } = ghostSetup();
  const plus = button();
  assert.equal(tap(plus, 1000), true);
  assert.equal(tap(plus, 1100), true);
  assert.equal(tap(button(), 1150, 300, 100), true);
  assert.equal(tap(button(), 1200, 300, 100, 0), true);
});

/** One finger on a button that slides `dx` pixels; returns the clicks said for it. */
function slide(dx, { moved = 0 } = {}) {
  const listeners = {};
  const clicks = [];
  let top = 10;
  const button = {
    disabled: false,
    closest() { return this; },
    getBoundingClientRect: () => ({ top }),
    dispatchEvent: (event) => clicks.push(event),
  };
  const before = globalThis.MouseEvent;
  globalThis.MouseEvent = class { constructor(type, init) { Object.assign(this, { type }, init); } };
  try {
    countSlidTaps({ addEventListener: (name, listener) => { listeners[name] = listener; }, elementFromPoint: () => button });
    const finger = { identifier: 1, clientX: 50, clientY: 20 };
    listeners.touchstart({ changedTouches: [finger], touches: [finger], target: button });
    top += moved;
    listeners.touchend({ changedTouches: [{ ...finger, clientX: 50 + dx }], cancelable: true, preventDefault() {} });
  } finally {
    globalThis.MouseEvent = before;
  }
  return clicks;
}

test('a tap that slid a little still counts, once, as a finger’s click', () => {
  assert.equal(slide(4).length, 0, 'the browser hears this one itself');
  const [click, ...more] = slide(20);
  assert.equal(more.length, 0);
  assert.equal(click.type, 'click');
  assert.equal(click.detail, 1);
  assert.equal(slide(40).length, 0, 'a swipe is no tap');
  assert.equal(slide(20, { moved: 30 }).length, 0, 'a button that scrolled is no tap');
});

test('the game starts both guards before anything else listens', () => {
  const main = readFileSync(new URL('../../../src/main.js', import.meta.url), 'utf8');
  const boot = main.slice(main.indexOf('function boot() {'));
  for (const call of ['guardGhostTaps();', 'countSlidTaps();']) {
    assert.ok(boot.indexOf(call) > 0 && boot.indexOf(call) < boot.indexOf('createMenus('), call);
  }
});
