/** @file Day one's suggestions: the flower that was suggested is let go of after it is planted. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSuggest } from '../../src/app/coach-suggest.js';

test('after the suggested flower is planted the hand points at the cross, so that the day goes on', () => {
  const state = { rides: [], things: [], cart: 0, known: [] };
  const desk = {
    park: { state }, building: { chosen: null, holds: false }, sun: { pace: 1 }, t: 100, island: { n: 0 },
    state: () => ({ save: { islands: [{}] } }),
  };
  const marked = new Set();
  // Only the small cross of a folded tray is on the screen.
  const root = () => ({ querySelector: (selector) => (selector.includes('"drop"') ? {} : null) });
  const suggest = createSuggest(/** @type {any} */ (desk), {
    learnt: (name) => marked.has(name), mark: (name) => marked.add(name), idle: () => 60, ready: () => true, walking: () => false,
    root: /** @type {any} */ (root), gestures: /** @type {any} */ ({ freeSpot: () => [100, 200] }),
  });
  suggest.step(1);
  suggest.step(30);
  assert.deepEqual(suggest.now(1)?.hand, { key: 'item-tulip' });
  desk.building.chosen = 'tulip';
  assert.equal(suggest.now(1)?.phase, 'place');
  state.things.push({ kind: 'tulip' });
  const shut = suggest.now(1);
  assert.equal(shut?.phase, 'shut');
  assert.deepEqual(shut?.hand, { key: 'drop' });
  desk.building.chosen = null;
  assert.equal(suggest.now(1), null);
  assert.ok(marked.has('flowers'));
});
