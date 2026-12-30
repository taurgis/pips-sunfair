/** A page that is zoomed all the same: the park stops holding back the pinch that leads out of it. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createFingers } from '../../src/input/index.js';
import { fakeGlass } from './fake-glass.js';

globalThis.document ??= /** @type {any} */ ({ querySelector: () => null });

test('a zoomed page may be pinched back over the park, a page as large as it is may not be zoomed', () => {
  const glass = fakeGlass();
  // The mark that `guardZoom` of the engine puts on the page.
  let zoomed = false;
  const document = { documentElement: { hasAttribute: (name) => name === 'data-zoomed' && zoomed } };
  createFingers(/** @type {any} */ (glass.canvas), /** @type {any} */ ({}), {
    clock: glass.clock, page: /** @type {any} */ (Object.assign(glass.page, { document })),
  });
  const stopped = () => ['gesturestart', 'touchmove', 'contextmenu'].map((type) => glass.send(type, {}));
  assert.deepEqual(stopped(), [true, true, true]);
  zoomed = true;
  assert.deepEqual(stopped(), [false, false, true]);
});
