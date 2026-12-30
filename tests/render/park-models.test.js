/** What the park asks of the sheets when the network fails it once. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createModels } from '../../src/render/park/models.js';
import { createPictures } from '../../src/render/park/pictures.js';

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

/** A park view's pictures of a park with a sunflower wheel, of which the garden comes only when `here`. */
function parkPictures(t) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  t.mock.method(console, 'warn', () => {});
  const browser = Object.assign(new EventTarget(), {
    setTimeout: (...a) => setTimeout(...a), clearTimeout: (id) => clearTimeout(id), navigator: { onLine: true },
  });
  const before = globalThis.window;
  globalThis.window = /** @type {any} */ (browser);
  t.after(() => { globalThis.window = before; });
  const net = { here: false, asked: 0, brought: 0 };
  const sheets = {
    index: { garden: { models: ['sunflower-wheel'] }, common: { models: ['bench'] } },
    garden: { models: { 'sunflower-wheel': {} } },
    common: { models: { bench: {} } },
  };
  t.mock.method(globalThis, 'fetch', async (url) => ({ ok: true, json: async () => sheets[/(\w+)\.json$/.exec(String(url))[1]] }));
  const load = async (set) => {
    if (set !== 'garden') return;
    net.asked += 1;
    if (!net.here) throw new Error('no shapes of garden');
  };
  const models = createModels(/** @type {any} */ ({ load }), 'sheets/');
  const state = { rides: [{ kind: 'sunflower-wheel' }], things: [{ kind: 'bench' }], known: [], hearts: 0, day: 1 };
  const pictures = createPictures(models, { park: () => /** @type {any} */ ({ state }), brought: () => { net.brought += 1; } });
  /** Lets time go by, and what came of it. */
  const pass = async (ms) => {
    t.mock.timers.tick(ms);
    for (let i = 0; i < 30; i++) await Promise.resolve();
  };
  return { browser, net, models, pictures, pass };
}

test('a park with a set that did not come is shown, and the set is asked for until it is there', async (t) => {
  const { net, models, pictures, pass } = parkPictures(t);
  await pictures.need();
  assert.equal(pictures.missing(), true);
  assert.deepEqual([models.missed('sunflower-wheel'), models.missed('bench')], [true, false]);
  await pass(3000);
  assert.equal(net.asked, 2);
  await pass(3000);
  assert.equal(net.asked, 2, 'each time it waits longer');
  net.here = true;
  await pass(3000);
  assert.equal(net.asked, 3);
  assert.deepEqual([pictures.missing(), models.missed('sunflower-wheel'), Boolean(models.of('sunflower-wheel'))], [false, false, true]);
  assert.equal(net.brought, 3, 'the park hears of it');
  await pass(600_000);
  assert.equal(net.asked, 3);
});

test('without internet nothing is asked until it is back, and a view that is gone asks no more', async (t) => {
  const { browser, net, pictures, pass } = parkPictures(t);
  browser.navigator.onLine = false;
  await pictures.need();
  await pass(600_000);
  assert.equal(net.asked, 1);
  browser.navigator.onLine = true;
  browser.dispatchEvent(new Event('online'));
  await pass(0);
  assert.equal(net.asked, 2);
  pictures.stop();
  await pass(600_000);
  assert.equal(net.asked, 2);
});
