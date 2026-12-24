/** What the settings write is what the next visit reads. */
import test from 'node:test';
import assert from 'node:assert/strict';
import messages from '../../../src/ui/settings/messages.js';
import { loadStore, saveStore } from '../../../src/platform/store.js';
import { freshSave, setUp } from './harness.js';

test('every setting survives a reload', () => {
  const ui = setUp();
  ui.settings.open('settings');
  for (const key of ['sound', 'calm', 'readAloud', 'leftHanded', 'balloons', 'language']) ui.press(key);
  ui.press('lang-de');
  ui.press('volume');
  const music = ui.find('vol-music');
  music.value = '4';
  music.dispatch('input');
  ui.press('back');
  ui.enterCorner();
  for (const key of ['limit-45', 'break-3', 'tab-game', 'quality-middle', 'tab-about', 'crash']) ui.press(key);

  const kept = new Map();
  window.localStorage = {
    getItem: (key) => kept.get(key) ?? null,
    setItem: (key, value) => kept.set(key, value),
  };
  saveStore(ui.app.save);
  const next = loadStore();
  const chosen = {
    muted: false, soundChosen: true, calm: true, readAloud: false, leftHanded: true, balloons: false,
    locale: 'de', localeChosen: true, quality: 'middle', crashReports: true, crashPromptDismissed: true,
    mix: { master: 1, music: 0.4, sfx: 0.8 },
    parental: { limitMin: 45, breakEvery: 3 },
  };
  for (const [field, value] of Object.entries(chosen)) {
    assert.deepEqual(next[field], value, field);
    assert.notDeepEqual(freshSave()[field], value, `${field} was changed by the test`);
  }
});

test('Dutch and English have the same texts', () => {
  const keys = (locale) => Object.keys(messages[locale]).sort();
  assert.deepEqual(keys('nl'), keys('en'));
});
