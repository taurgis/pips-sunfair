import test from 'node:test';
import assert from 'node:assert/strict';
import { giveNewcomer, nearly, NEWCOMERS } from '../../../src/core/park/newcomers.js';
import { ridesOf } from '../../../src/core/park/grid.js';
import { RIDES } from '../../../src/shared/catalog/index.js';

/** What a morning adds, when every newcomer is in this version. */
function given(hearts, { open = ['meadow', 'garden'], known = [], busy = false } = {}) {
  const state = { hearts, open, known: [...known] };
  giveNewcomer(/** @type {any} */ (state), busy, () => true);
  return state.known.slice(known.length);
}

test('the swing boat comes from 350 hearts, the chair swing from 500, the story corner from 650 and the ferry from 800', () => {
  assert.deepEqual(given(349), []);
  assert.deepEqual(given(350), ['swing-boat']);
  assert.deepEqual(given(2000), ['swing-boat']);
  assert.deepEqual(given(499, { known: ['swing-boat'] }), []);
  assert.deepEqual(given(500, { known: ['swing-boat'] }), ['chair-swing']);
  assert.deepEqual(given(649, { known: ['swing-boat', 'chair-swing'] }), []);
  assert.deepEqual(given(650, { known: ['swing-boat', 'chair-swing'] }), ['story-corner']);
  assert.deepEqual(given(799, { known: ['swing-boat', 'chair-swing', 'story-corner'] }), []);
  assert.deepEqual(given(800, { known: ['swing-boat', 'chair-swing', 'story-corner'] }), ['moon-ferry']);
  assert.deepEqual(given(2000, { known: ['swing-boat', 'chair-swing', 'story-corner', 'moon-ferry'] }), []);
});

test('nothing comes while the garden is under clouds, or on a morning on which something else is new', () => {
  assert.deepEqual(given(900, { open: ['meadow'] }), []);
  assert.deepEqual(given(900, { busy: true }), []);
});

test('a ride that this version does not have yet is not given', () => {
  const state = { hearts: 900, open: ['garden'], known: [] };
  giveNewcomer(/** @type {any} */ (state), false, (kind) => kind === 'chair-swing');
  assert.deepEqual(state.known, ['chair-swing']);
});

test('the areas do not bring a newcomer: it comes on its own', () => {
  for (const { kind } of NEWCOMERS) if (RIDES[kind]) assert.ok(!ridesOf(['meadow', 'garden']).includes(kind), kind);
});

test('a ride is fetched ahead from 150 hearts before it comes', () => {
  assert.deepEqual(nearly(199), []);
  assert.deepEqual(nearly(200), ['swing-boat']);
  assert.deepEqual(nearly(350), ['swing-boat', 'chair-swing']);
});
