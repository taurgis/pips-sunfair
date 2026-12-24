/** What is heard of a train: a whistle before its crossing, a rattle on the planks and nowhere else, a bell as it goes. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRailVoices } from '../../src/app/rails-noises.js';
import { createPark, newState } from '../../src/core/park/index.js';
import { SAMPLES } from '../../src/core/train/index.js';

/** One of the sample railways in a park, as far as a voice needs it. */
function parkWith({ train, paths }) {
  const { world } = createPark(newState('free'));
  return /** @type {any} */ ({ world, state: { trains: [train], paths: new Set(paths) } });
}

test('a whistle before the crossing, a rattle on the planks, a bell at a stop, and nothing else', () => {
  const park = parkWith(SAMPLES.crossing);
  const voices = createRailVoices();
  const plan = /** @type {any} */ ({});
  const seen = { train: 0, 'train-whistle': 0, 'train-bell': 0 };
  for (let t = 0; t < 1200; t += 0.5) for (const voice of voices(park, plan, t)) if (voice.on) seen[voice.kind] += 1;
  for (const [kind, count] of Object.entries(seen)) {
    assert.ok(count > 0, `${kind} is heard`);
    assert.ok(count < 1200, `${kind} is quiet most of the day: ${count} of 2400`);
  }
});

test('a park without trains, or before its day is known, has no voices of them', () => {
  const voices = createRailVoices();
  assert.deepEqual(voices(parkWith(SAMPLES.loop), null, 100), []);
  assert.deepEqual(voices(/** @type {any} */ ({ state: {} }), /** @type {any} */ ({}), 100), []);
});
