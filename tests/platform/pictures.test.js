/** The pictures of the photos, on a small stand-in for IndexedDB: with a database, without one and with a sick one. */
import test from 'node:test';
import assert from 'node:assert/strict';

/** Requests answer in a later turn, and a transaction completes after its requests, as in a browser. */
function fakeDatabase() {
  const rows = new Map();
  const fake = { rows, opens: 0, names: [], lose: 0, full: false, silent: false };
  const later = (run) => setImmediate(run);
  function objectStore(transaction) {
    const request = (result) => {
      const made = { result };
      later(() => made.onsuccess?.());
      return made;
    };
    return {
      put(value, key) {
        if (fake.full) transaction.failed = new Error('QuotaExceededError');
        else rows.set(key, value);
        return request(key);
      },
      get: (key) => request(rows.get(key)),
      delete(key) {
        rows.delete(key);
        return request(undefined);
      },
      openCursor() {
        const keys = [...rows.keys()];
        const made = {};
        /** Each step holds the transaction open; a cursor that is not moved on ends it. */
        const step = () => {
          transaction.pending += 1;
          later(() => {
            const key = keys.shift();
            made.result = key === undefined ? null : { key, value: rows.get(key), delete: () => rows.delete(key), continue: step };
            made.onsuccess?.();
            transaction.pending -= 1;
          });
        };
        step();
        return made;
      },
    };
  }
  const database = {
    close() {},
    transaction(name) {
      assert.equal(name, 'photos');
      if (fake.lose > 0) {
        fake.lose -= 1;
        throw new Error('InvalidStateError');
      }
      const transaction = { pending: 0, failed: null, error: null };
      const finish = () => later(() => {
        if (transaction.pending > 0) return finish();
        transaction.error = transaction.failed;
        if (transaction.failed) transaction.onabort?.();
        else transaction.oncomplete?.();
      });
      finish();
      transaction.objectStore = () => objectStore(transaction);
      return transaction;
    },
  };
  globalThis.indexedDB = {
    open(name) {
      fake.opens += 1;
      fake.names.push(name);
      const request = { result: database };
      if (!fake.silent) {
        later(() => {
          request.onupgradeneeded?.();
          request.onsuccess?.();
        });
      }
      return request;
    },
  };
  database.createObjectStore = () => {};
  return fake;
}

let visits = 0;
/** The module as a new visit has it: with no connection yet and nothing held. */
const visit = () => import(`../../src/platform/pictures.js?visit=${visits += 1}`);

const picture = (text) => new Blob([text], { type: 'image/png' });
const textOf = async (loadPicture, id) => {
  const found = await loadPicture(id);
  return found ? `${found.type} ${await found.text()}` : null;
};

test('without a database a picture is there for this visit, and nothing fails', async () => {
  delete globalThis.indexedDB;
  const { loadPicture, removePicture, savePicture, tidyPictures } = await visit();
  await savePicture('a', picture('one'));
  assert.equal(await textOf(loadPicture, 'a'), 'image/png one');
  assert.equal(await loadPicture('b'), null);
  await tidyPictures(() => new Set());
  await removePicture('a');
  assert.equal(await loadPicture('a'), null);
});

test('a database that never answers is given up on, and asked again the next time', async (t) => {
  const fake = fakeDatabase();
  fake.silent = true;
  const { loadPicture, savePicture } = await visit();
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const waiting = loadPicture('a');
  t.mock.timers.tick(5000);
  assert.equal(await waiting, null);
  t.mock.timers.reset();
  fake.silent = false;
  await savePicture('a', picture('one'));
  assert.equal(await textOf(loadPicture, 'a'), 'image/png one');
  assert.equal(fake.opens, 2);
});

test('a picture is kept in our own database, survives a lost connection and can be thrown away', async () => {
  const fake = fakeDatabase();
  const { loadPicture, removePicture, savePicture } = await visit();
  fake.lose = 1;
  await savePicture('kept', picture('two'));
  assert.deepEqual(fake.names, ['pip-sunfair', 'pip-sunfair'], 'lost once, opened again, and only our own');
  assert.equal(fake.rows.get('kept').type, 'image/png');
  assert.equal(await textOf(loadPicture, 'kept'), 'image/png two');
  await removePicture('kept');
  assert.equal(fake.rows.size, 0);
  assert.equal(await loadPicture('kept'), null);
});

test('a full database keeps the picture for this visit', async () => {
  const fake = fakeDatabase();
  const { loadPicture, savePicture } = await visit();
  fake.full = true;
  await savePicture('big', picture('three'));
  fake.rows.clear();
  assert.equal(await textOf(loadPicture, 'big'), 'image/png three');
  assert.equal(fake.rows.size, 0);
});

test('tidying takes only old pictures that no photo names, and nothing when the save is unknown', async () => {
  const fake = fakeDatabase();
  const { tidyPictures } = await visit();
  const old = Date.now() - 2 * 3_600_000;
  for (const [id, at] of [['named', old], ['left', old], ['young', Date.now()]]) fake.rows.set(id, { type: '', bytes: new ArrayBuffer(0), at });
  await tidyPictures(() => null);
  assert.equal(fake.rows.size, 3);
  await tidyPictures(() => new Set(['named']));
  assert.deepEqual([...fake.rows.keys()], ['named', 'young']);
});
