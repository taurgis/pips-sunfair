/** The two notices of the engine carry this game's drawing, and a park that cannot be drawn leaves none to close. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { watchContext } from '../../src/app/recovery.js';
import { showStartupError } from '../../src/app/startup-error.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';

/** The class of what stands first in the notice: the drawing, above the words. */
const emblem = (browser) => browser.byClass('notice').children[0].getAttribute('class');

test('a painter that cannot draw says so with Pip above it, a line for a grown-up and only Reload', () => {
  const browser = installBrowser();
  const canvas = browser.document.createElement('canvas');
  watchContext(canvas, { onLost() {}, onRestored() {} });
  canvas.dispatch('paintfailed', { detail: 'shader sprite · Mali-G52' });
  assert.equal(emblem(browser), 'brand-emblem');
  assert.equal(browser.byClass('notice-detail').textContent, 'shader sprite · Mali-G52');
  assert.equal(browser.byClass('notice').children.filter((child) => child.className.includes('btn')).length, 1);
});

test('a game that cannot start says so with Pip above it', (context) => {
  context.mock.method(console, 'error', () => {});
  const browser = installBrowser();
  browser.document.getElementById = () => null;
  showStartupError(new Error('no'));
  assert.equal(emblem(browser), 'brand-emblem');
});
