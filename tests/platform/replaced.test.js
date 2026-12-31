/**
 * A page whose service worker was replaced by that of a new version: the engine reloads it, and `makeRoom` does so
 * before a park opens (main.js). Played with a browser that stands in.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { startUpdates } from 'pips-engine/platform/pwa-core.js';

function browser({ controller = {}, canApply = true } = {}) {
  const doc = Object.assign(new EventTarget(), { visibilityState: 'visible' });
  const serviceWorker = Object.assign(new EventTarget(), { controller });
  const page = { loads: 0, at: 0, canApply };
  const updates = startUpdates({ registerSW: () => async () => {}, canApply: () => page.canApply }, {
    doc, nav: { serviceWorker }, location: { reload: () => { page.loads += 1; } }, now: () => page.at,
    setIntervalFn: () => {}, setTimeoutFn: () => {},
  });
  return {
    page,
    updates,
    show(state) {
      doc.visibilityState = state;
      doc.dispatchEvent(new Event('visibilitychange'));
    },
    takeOver: () => serviceWorker.dispatchEvent(new Event('controllerchange')),
  };
}

test('taken over while it stood still: the page that is taken up again makes room at once', () => {
  const { page, show, takeOver } = browser();
  show('hidden');
  page.at = 60_000;
  show('visible');
  page.at += 300;
  takeOver();
  assert.equal(page.loads, 1);
});

test('taken over while hidden: it reloads there and then', () => {
  const { page, show, takeOver } = browser();
  show('hidden');
  takeOver();
  assert.equal(page.loads, 1);
});

test('not in plain sight and not over a park, but before the next park opens', () => {
  const { page, updates, show, takeOver } = browser();
  page.at = 60_000;
  takeOver();
  assert.equal(page.loads, 0, 'somebody looks at the start screen');
  page.canApply = false;
  show('hidden');
  show('visible');
  assert.equal(page.loads, 0, 'a park is open');
  assert.equal(updates.makeRoom(), true);
  assert.equal(page.loads, 1);
});

test('the first worker of all is of the same version', () => {
  const { page, updates, show, takeOver } = browser({ controller: null });
  page.at = 60_000;
  show('visible');
  page.at = 120_000;
  takeOver();
  assert.equal(updates.makeRoom(), false);
  assert.equal(page.loads, 0);
  takeOver();
  assert.equal(updates.makeRoom(), true, 'the second is not');
});
