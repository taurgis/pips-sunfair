/** What the park asks of the sheets when the network fails it once. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createModels } from '../../src/render/park/models.js';

test('a list of the sets that did not come is asked for again', async (t) => {
  const asked = [];
  let network = false;
  t.mock.method(globalThis, 'fetch', async (url) => {
    asked.push(String(url));
    if (!network) throw new TypeError('Failed to fetch');
    return { ok: true, json: async () => (String(url).endsWith('index.json') ? { meadow: { models: ['bench'] } } : { models: { bench: { seats: 2 } } }) };
  });
  const models = createModels(/** @type {any} */ ({ load: async () => {} }), 'sheets/');
  await assert.rejects(models.need(['bench']));
  network = true;
  await models.need(['bench']);
  assert.deepEqual(models.of('bench'), { seats: 2 });
  assert.deepEqual(asked, ['sheets/index.json', 'sheets/index.json', 'sheets/meadow.json']);
});
