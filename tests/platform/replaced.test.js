/** A page whose service worker was replaced by that of a new version (src/platform/replaced.js). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { watchReplaced } from '../../src/platform/replaced.js';

function browser({ controller = {}, canReload = true } = {}) {
  const doc = Object.assign(new EventTarget(), { visibilityState: 'visible' });
  const serviceWorker = Object.assign(new EventTarget(), { controller });
  const page = { loads: 0, at: 0, canReload };
  const watched = watchReplaced({ canReload: () => page.canReload }, {
    doc, nav: { serviceWorker }, location: { reload: () => { page.loads += 1; } }, now: () => page.at,
  });
  return {
    page,
    watched,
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

test('taken over while hidden, and only seen later', () => {
  const { page, show, takeOver } = browser();
  show('hidden');
  takeOver();
  assert.equal(page.loads, 0, 'while it is hidden the engine does it');
  show('visible');
  assert.equal(page.loads, 1);
});

test('not in plain sight and not over a park, but before the next park opens', () => {
  const { page, watched, show, takeOver } = browser();
  page.at = 60_000;
  takeOver();
  assert.equal(page.loads, 0, 'somebody looks at the start screen');
  page.canReload = false;
  show('hidden');
  show('visible');
  assert.equal(page.loads, 0, 'a park is open');
  assert.equal(watched.reload(), true);
  assert.equal(page.loads, 1);
});

test('the first worker of all is of the same version, and a page without workers goes on', () => {
  const { page, watched, show, takeOver } = browser({ controller: null });
  show('visible');
  takeOver();
  assert.equal(watched.reload(), false);
  assert.equal(page.loads, 0);
  takeOver();
  assert.equal(watched.reload(), true, 'the second is not');
  const doc = Object.assign(new EventTarget(), { visibilityState: 'visible' });
  assert.equal(watchReplaced({ canReload: () => true }, { doc, nav: {}, location: { reload: assert.fail } }).reload(), false);
});
