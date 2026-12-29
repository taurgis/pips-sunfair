/** Play time is counted every frame and written only now and then. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { grantExtraTime } from '../../src/platform/play-limits.js';
import { createPlayTime } from '../../src/app/play-time.js';
import { createState } from '../../src/app/state.js';
import { loadStore, saveStore } from '../../src/platform/store.js';
import { EXTRA_MINUTES, limitReached } from '../../src/shared/play-time.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';

const parts = {
  audio: { setMix() {}, setMuted() {} },
  painter: { setQuality() {} },
};

function setUp(parental = { limitMin: 0, breakEvery: 0 }) {
  const browser = installBrowser();
  saveStore({ ...loadStore(), parental });
  const before = browser.storage.writes.length;
  const state = createState(parts, { onApplied() {}, onCrash() {} });
  const playTime = createPlayTime(() => state);
  const stored = () => browser.storage.writes.slice(before).filter((key) => key === 'pip-sunfair.v1').length;
  return { browser, state, playTime, stored };
}

test('stored every ten seconds of play', () => {
  const { state, playTime, stored } = setUp();
  for (let second = 0; second < 9; second++) playTime.add(1);
  assert.equal(stored(), 0);
  playTime.add(1);
  assert.equal(stored(), 1);
  assert.equal(state.save.playToday.seconds, 10);
  assert.equal(loadStore().playToday.seconds, 10);
  for (let second = 0; second < 10; second++) playTime.add(1);
  assert.equal(stored(), 2);
  assert.equal(loadStore().playToday.seconds, 20);
});

test('stored when the page is hidden or closed, and when a park is left', () => {
  const { browser, playTime, stored } = setUp();
  playTime.add(3);
  browser.hide(true);
  assert.equal(stored(), 1);
  browser.hide(false);
  playTime.add(3);
  browser.window.dispatch('pagehide');
  assert.equal(stored(), 2);
  playTime.add(3);
  playTime.store();
  assert.equal(stored(), 3);
  assert.equal(loadStore().playToday.seconds, 9);
});

test('nothing is written when no time was added', () => {
  const { browser, playTime, stored } = setUp();
  playTime.store();
  browser.hide(true);
  browser.hide(false);
  browser.window.dispatch('pagehide');
  assert.equal(stored(), 0);
  playTime.add(3);
  playTime.store();
  playTime.store();
  browser.hide(true);
  assert.equal(stored(), 1);
});

test('a finished day is counted and stored, and says when it is time to rest', () => {
  const { playTime, stored } = setUp({ limitMin: 0, breakEvery: 3 });
  assert.equal(playTime.dayDone(), null);
  assert.equal(playTime.dayDone(), null);
  assert.equal(playTime.dayDone(), 'break');
  assert.equal(playTime.dayDone(), null);
  assert.equal(stored(), 4);
  assert.deepEqual([loadStore().playToday.days, loadStore().playToday.sinceBreak], [4, 1]);
});

test('passing the limit is said once, and a used-up day outranks a break', () => {
  const { playTime } = setUp({ limitMin: 15, breakEvery: 1 });
  let passed = 0;
  for (let second = 0; second < 15 * 60 + 20; second++) if (playTime.add(1)) passed += 1;
  assert.equal(passed, 1);
  assert.equal(playTime.dayDone(), 'limit');
});

test('play time survives a choice made in between', () => {
  const { state, playTime } = setUp();
  playTime.add(4);
  state.change({ calm: true });
  assert.equal(loadStore().playToday.seconds, 4);
});

test('more time from a grown-up is what the card promises, also after a long day in the park', () => {
  const { state, playTime } = setUp({ limitMin: 15, breakEvery: 0 });
  for (let second = 0; second < 40 * 60; second++) playTime.add(1);
  // As `app/menus.js` gives it, after the sum.
  state.keep({ playToday: grantExtraTime(state.save) });
  state.store();
  assert.equal(limitReached(loadStore()), false, 'stored at once');
  let passed = 0;
  for (let second = 0; second < EXTRA_MINUTES * 60 - 1; second++) if (playTime.add(1)) passed += 1;
  assert.equal(passed, 0, 'the whole quarter of an hour can be played');
  assert.equal(playTime.add(1), true);
});
