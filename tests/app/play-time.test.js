/** Days in this game's save, and more time from a grown-up. How time is counted is pips-engine's test. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { dayLimits } from '../../src/platform/play-limits.js';
import { createPlayTime } from 'pips-engine/app/play-time.js';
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
  const playTime = createPlayTime(() => state, dayLimits);
  const stored = () => browser.storage.writes.slice(before).filter((key) => key === 'pip-sunfair.v1').length;
  return { browser, state, playTime, stored };
}

test('a finished day is counted and stored, and says when it is time to rest', () => {
  const { playTime, stored } = setUp({ limitMin: 0, breakEvery: 3 });
  assert.equal(playTime.done(), null);
  assert.equal(playTime.done(), null);
  assert.equal(playTime.done(), 'break');
  assert.equal(playTime.done(), null);
  assert.equal(stored(), 4);
  assert.deepEqual([loadStore().playToday.days, loadStore().playToday.sinceBreak], [4, 1]);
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
  state.keep({ playToday: dayLimits.more(state.save) });
  state.store();
  assert.equal(limitReached(loadStore()), false, 'stored at once');
  let passed = 0;
  for (let second = 0; second < EXTRA_MINUTES * 60 - 1; second++) if (playTime.add(1)) passed += 1;
  assert.equal(passed, 0, 'the whole quarter of an hour can be played');
  assert.equal(playTime.add(1), true);
});
