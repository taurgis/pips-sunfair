/** The game has its own sixteen languages: no page lets a browser translate it, and the device's order counts. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { detectLocale } from '../../src/i18n/index.js';
import { applyPreferences } from '../../src/app/preferences.js';
import { installBrowser } from '../app/fake-browser.js';
import { root } from '../helpers/files.mjs';

const read = (file) => readFileSync(join(root, file), 'utf8');

const unlike = (page, lang) => {
  assert.match(page, new RegExp(`<html lang="${lang}" translate="no">`));
  assert.match(page, /<meta name="google" content="notranslate"/);
};

test('every page asks the browser not to translate it', () => {
  unlike(read('index.html'), 'en');
  for (const page of ['measure/index.html', 'measure/check.html']) unlike(read(page), 'nl');
});

test('the game takes the first language of the device that it speaks', () => {
  assert.equal(detectLocale({ languages: ['nl-BE'] }), 'nl');
  assert.equal(detectLocale({ languages: ['en-US', 'nl'] }), 'en');
  assert.equal(detectLocale({ languages: ['en-US', 'en'] }), 'en');
  assert.equal(detectLocale({ languages: ['sv-SE', 'nl-BE'] }), 'nl');
});

test('the page says which language is on the screen, and a saved choice beats the device', () => {
  installBrowser();
  Object.defineProperty(globalThis, 'navigator', { value: { languages: ['nl-BE', 'en'] }, configurable: true });
  const parts = { audio: { setMix() {}, setMuted() {} }, board: null };
  const save = { localeChosen: false, locale: 'en' };
  applyPreferences(save, null, parts);
  assert.equal(document.documentElement.lang, 'nl');
  applyPreferences({ ...save, localeChosen: true, locale: 'ar' }, save, parts);
  assert.equal(document.documentElement.lang, 'ar');
  assert.equal(document.documentElement.dir, 'rtl');
});
