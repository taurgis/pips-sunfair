/** The saved choices on the page, the sound and the painter. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { applyPreferences } from '../../src/app/preferences.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';

function setUp() {
  installBrowser();
  const seen = [];
  const painter = /** @type {any} */ ({ setQuality: (quality) => seen.push(['quality', quality]) });
  const audio = /** @type {any} */ ({ setMix: (mix) => seen.push(['mix', mix.master]), setMuted: (muted) => seen.push(['muted', muted]) });
  const save = /** @type {any} */ ({ localeChosen: false, calm: true, leftHanded: true, muted: true, mix: { master: 0.5 }, quality: 'low' });
  return { seen, painter, audio, save };
}

test('the choices reach the page, the sound and the painter', () => {
  const { seen, painter, audio, save } = setUp();
  applyPreferences(save, null, { audio, painter });
  assert.ok(document.documentElement.classList.contains('calm'));
  assert.ok(document.documentElement.classList.contains('left-handed'));
  assert.deepEqual(seen, [['mix', 0.5], ['muted', true], ['quality', 'low']]);
});

test('a quality that has not changed is not set again, and automatic is left to the painter', () => {
  const { seen, painter, audio, save } = setUp();
  applyPreferences({ ...save, quality: 'auto' }, null, { audio, painter });
  applyPreferences(save, save, { audio, painter });
  applyPreferences(save, null, { audio, painter: null });
  assert.equal(seen.filter(([what]) => what === 'quality').length, 0);
});

test('without a choice of its own the game is calm only when the device asks for it', () => {
  const { painter, audio, save } = setUp();
  applyPreferences({ ...save, calm: null }, null, { audio, painter });
  assert.equal(document.documentElement.classList.contains('calm'), false);
});
