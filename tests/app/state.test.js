/** A change of the save is stored and heard, through the real preferences. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../../src/app/state.js';
import { importSave, loadStore, resetProgress, saveStore } from '../../src/platform/store.js';
import { localDay } from '../../src/shared/play-time.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';

function openTab() {
  const seen = { muted: [], quality: [], applied: [], takenOver: 0 };
  const parts = {
    audio: { setMix() {}, setMuted: (muted) => seen.muted.push(muted) },
    painter: { setQuality: (quality) => seen.quality.push(quality) },
  };
  const state = createState(parts, {
    onApplied: (save) => seen.applied.push(save),
    onCrash() {},
    onTakenOver: () => { seen.takenOver += 1; },
  });
  return { state, seen };
}

function setUp() {
  const browser = installBrowser();
  return { browser, ...openTab() };
}

/** The browser tells a tab that another one has written the save. */
const tellTab = (browser) => browser.window.dispatch('storage', { key: 'pip-sunfair.v1' });
const parks = (save = loadStore()) => save.islands.map((one) => one?.park ?? null);

test('change stores the fields and applies them at once', () => {
  const { browser, state, seen } = setUp();
  state.change({ muted: true, calm: true, leftHanded: true });
  assert.equal(loadStore().muted, true);
  assert.equal(state.save.calm, true);
  assert.equal(seen.muted.at(-1), true);
  assert.equal(seen.applied.at(-1), state.save);
  assert.ok(browser.document.documentElement.classList.contains('calm'));
  assert.ok(browser.document.documentElement.classList.contains('left-handed'));
});

test('replace applies a save that the store has already written', () => {
  const { browser, state, seen } = setUp();
  const writes = browser.storage.writes.length;
  state.replace({ ...state.save, muted: true });
  assert.equal(browser.storage.writes.length, writes);
  assert.equal(state.save.muted, true);
  assert.equal(seen.muted.at(-1), true);
  assert.equal(seen.applied.length, 1);
});

test('quality "auto" is left to the painter and never set twice', () => {
  const { state, seen } = setUp();
  state.apply();
  state.change({ muted: true });
  assert.deepEqual(seen.quality, []);
  state.change({ quality: 'low' });
  state.change({ muted: false });
  assert.deepEqual(seen.quality, ['low']);
});

test('keep holds a change until store, and applies nothing', () => {
  const { browser, state, seen } = setUp();
  const writes = browser.storage.writes.length;
  state.keep({ muted: false });
  assert.equal(state.save.muted, false);
  assert.equal(browser.storage.writes.length, writes);
  assert.equal(seen.applied.length, 0);
  state.store();
  assert.ok(browser.storage.writes.length > writes);
  const stored = browser.storage.writes.length;
  state.store();
  assert.equal(browser.storage.writes.length, stored, 'nothing left to write');
});

test('a new island starts empty around its park and becomes the last one', () => {
  installBrowser();
  const { state } = openTab();
  state.island(1, { park: 'b' });
  state.island(1, { yesterday: 'a' });
  assert.deepEqual(loadStore().islands[1], { park: 'b', yesterday: 'a', free: null, album: [], help: {}, guests: {}, face: 0 });
  assert.equal(loadStore().last, 1);
});

test('the island of a second tab survives a change here', () => {
  const browser = installBrowser();
  const here = openTab();
  const there = openTab();
  here.state.island(0, { park: 'mine' });
  there.state.island(1, { park: 'theirs' });
  tellTab(browser);
  assert.deepEqual(parks(here.state.save), ['mine', 'theirs', null]);
  assert.ok(here.seen.takenOver > 0, 'the screens are told');
  here.state.island(0, { park: 'mine again' });
  assert.deepEqual(parks(), ['mine again', 'theirs', null]);
});

test('starting again in one tab is not undone by the other', () => {
  const browser = installBrowser();
  const here = openTab();
  here.state.island(0, { park: 'a' });
  const there = openTab();
  here.state.keep({ playToday: { day: localDay(), seconds: 4, bonus: 0, days: 0, sinceBreak: 0 } });
  there.state.replace(resetProgress(there.state.save));
  tellTab(browser);
  here.state.store();
  assert.deepEqual(parks(), [null, null, null]);
  assert.equal(loadStore().playToday.seconds, 4, 'play time counted here is not lost');
});

test('play time and extra time counted in two tabs add up', () => {
  installBrowser();
  const day = localDay();
  const counters = (patch) => ({ playToday: { day, seconds: 0, bonus: 0, days: 0, sinceBreak: 0, ...patch } });
  const here = openTab();
  const there = openTab();
  here.state.keep(counters({ seconds: 8.5 }));
  there.state.change(counters({ seconds: 600, bonus: 15, days: 3, sinceBreak: 3 }));
  here.state.store();
  assert.deepEqual(loadStore().playToday, { day, seconds: 608, bonus: 15, days: 3, sinceBreak: 3 });
  assert.equal(here.state.save.playToday.seconds, 608.5);
});

test('a text that cannot be trusted is not taken over', () => {
  const browser = installBrowser();
  const here = openTab();
  here.state.island(0, { park: 'a' });
  const backup = browser.window.localStorage.getItem('pip-sunfair.v1');
  browser.window.localStorage.setItem('pip-sunfair.v1', '{"version":1');
  tellTab(browser);
  assert.deepEqual(parks(here.state.save), ['a', null, null]);
  assert.equal(here.seen.takenOver, 0);
  browser.window.dispatch('storage', { key: 'pip-wind-ups.v1' });
  assert.equal(here.seen.takenOver, 0);
  assert.equal(importSave(backup).status, 'ok');
  assert.equal(saveStore(here.state.save), true);
});

const snapshot = (id) => ({ id, day: 1, t: 1, camera: { x: 1, y: 1, zoom: 1 }, park: 'p' });
const album = () => loadStore().islands[0].album.map((photo) => photo.id);

test('a photo taken in another tab of the same island is not lost, also before that tab is heard', () => {
  installBrowser();
  const here = openTab();
  here.state.island(0, { park: 'a' });
  const there = openTab();
  there.state.island(0, { album: [snapshot('there')] });
  here.state.island(0, { park: 'b', album: [snapshot('here')] });
  assert.deepEqual(album(), ['there', 'here']);
  assert.equal(loadStore().islands[0].park, 'b');
  assert.ok(here.seen.takenOver > 0, 'the screens are told');
});

test('a tab that only looked takes the other tab\u2019s park and writes nothing over it', () => {
  installBrowser();
  const here = openTab();
  here.state.island(0, { park: 'a' });
  const there = openTab();
  there.state.island(0, { park: 'built there' });
  here.state.island(0, { park: 'a' });
  assert.equal(loadStore().islands[0].park, 'built there');
});

test('a park goes through two tabs and a backup byte for byte, whatever it holds', () => {
  const browser = installBrowser();
  const park = '{"theme":"winter","themes":{"meadow":"feast"},"since":4,"kept":["~;sled","~0:9;"]}';
  const here = openTab();
  const there = openTab();
  here.state.island(0, { park });
  tellTab(browser);
  there.state.island(1, { park: 'other' });
  tellTab(browser);
  assert.equal(loadStore().islands[0].park, park);
  browser.storage.setItem('pip-sunfair.v1', 'half');
  assert.equal(loadStore().islands[0].park, park, 'from the backup');
});
