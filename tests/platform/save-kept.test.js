/** Nothing is lost: what a later version added, a save of a later version, and three full islands of photos. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  exportSave, importSave, loadStore, newerSave, photoIds, readStored, resetProgress, saveStore, storageWorks,
} from '../../src/platform/store.js';
import { packAlbums, unpackAlbums } from '../../src/platform/save-text.js';

const KEY = 'pip-sunfair.v1';
const BACKUP = 'pip-sunfair.v1.backup';

function installStorage(entries = {}) {
  const map = new Map(Object.entries(entries));
  const storage = {
    map,
    failWrites: false,
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem(key, value) {
      if (storage.failWrites) throw new Error('QuotaExceededError');
      map.set(key, String(value));
    },
  };
  globalThis.window = { localStorage: storage };
  return storage;
}

/** The same numbers on every run. */
function dice(seed) {
  let state = seed >>> 0 || 1;
  return (sides) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return (state >>> 8) % sides;
  };
}

/** A park of 6 KB: the size of 40 rides and 400 things (docs/architecture.md section 6). */
const entry = (roll) => `${'rtp'[roll(3)]}${roll(40).toString(36)},${roll(4096).toString(36)},${roll(16)};`;
const fullPark = (roll) => Array.from({ length: 900 }, () => entry(roll)).join('').slice(0, 6000);
/** The same park after a child changed a handful of things. */
function changed(park, roll) {
  let next = park;
  for (let n = 0; n < 8; n += 1) {
    const at = roll(next.length - 20);
    next = `${next.slice(0, at)}${entry(roll)}${next.slice(at + roll(12))}`;
  }
  return next.slice(0, 6000);
}

const photo = (id, park) => ({ id, day: 3, t: 400, camera: { x: 30, y: 40, zoom: 0.5 }, park });
const island = (park, more = {}) => ({ park, yesterday: null, free: null, album: [], help: {}, guests: {}, face: 0, ...more });

/** Three islands as full as they get: a park, yesterday's, a free island and thirty photos each. */
function fullSave(nextPark) {
  const roll = dice(7);
  const islands = [0, 1, 2].map((n) => {
    let park = fullPark(roll);
    const album = Array.from({ length: 30 }, (_, i) => {
      park = nextPark(park, roll);
      return photo(`${n}-${i}`, park);
    });
    return island(fullPark(roll), { yesterday: fullPark(roll), free: fullPark(roll), album });
  });
  return { ...loadStore(), islands };
}

test('three full islands with thirty photos each stay under 300 KB of text, and come back whole', () => {
  const storage = installStorage();
  const save = fullSave(changed);
  assert.equal(saveStore(save), true);
  const text = storage.map.get(KEY);
  assert.ok(text.length < 300_000, `${text.length} characters`);
  const back = loadStore();
  assert.deepEqual(back.islands, save.islands);
  assert.ok(exportSave().length < 300_000);
});

test('photos of parks with nothing in common: the oldest go, the parks and the newest stay', () => {
  const storage = installStorage();
  const save = fullSave((_, roll) => fullPark(roll));
  assert.equal(saveStore(save), true);
  assert.ok(storage.map.get(KEY).length < 300_000);
  const back = loadStore();
  for (const [n, kept] of back.islands.entries()) {
    assert.equal(kept.park, save.islands[n].park);
    assert.equal(kept.free, save.islands[n].free);
    assert.ok(kept.album.length >= 8, `${kept.album.length} photos`);
    assert.deepEqual(kept.album, save.islands[n].album.slice(-kept.album.length));
  }
});

test('the parks of photos survive packing, also with the signs that packing uses', () => {
  const awkward = ['', 'a', '~', '~~;~;', 'ride~1:2;ride~1:2;ride~1:2;ride~1:2;', 'é€😀'.repeat(20), 'ab'.repeat(3000)];
  const roll = dice(11);
  for (let n = 0; n < 40; n += 1) awkward.push(Array.from({ length: roll(200) }, () => '~;:a1 ,'[roll(7)]).join(''));
  const album = awkward.filter(Boolean).map((park, n) => photo(`p${n}`, park));
  const save = { islands: [island('one', { album }), null, null] };
  const back = unpackAlbums(JSON.parse(JSON.stringify(packAlbums(save))));
  assert.deepEqual(back.islands[0].album, album);
});

test('a packed park that does not fit drops its photo, never the island', () => {
  const data = { islands: [{ park: 'one', album: [{ ...photo('a'), d: '~0:zz;' }, { ...photo('b'), d: 'b~' }, photo('c', 'park')] }] };
  const [first] = unpackAlbums(data).islands;
  assert.deepEqual(first.album.map((one) => [one.id, one.park]), [['a', undefined], ['b', undefined], ['c', 'park']]);
});

/** What a later version of the game might add, at every level of the save. */
const LATER = {
  seasons: { winter: true },
  islands: [island('{"theme":"winter","since":3,"kept":["sled"]}', {
    album: [{ ...photo('a', 'p1'), weather: 'snow', camera: { x: 1, y: 2, zoom: 1, turn: 2 } }],
    themes: { meadow: 'winter' }, help: { sleds: 2 },
  }), null, null],
  mix: { master: 1, music: 1, sfx: 1, voices: 0.5 },
  parental: { limitMin: 15, breakEvery: 0, quiet: 'evening' },
  playToday: { day: '2026-12-24', seconds: 3, bonus: 0, days: 1, sinceBreak: 1, rides: 4 },
};

function assertKept(save) {
  assert.deepEqual(save.seasons, LATER.seasons);
  assert.deepEqual(save.islands, LATER.islands);
  assert.deepEqual([save.mix.voices, save.parental.quiet, save.playToday.rides], [0.5, 'evening', 4]);
}

test('what a later version added is kept through saving, the backup, a copy and starting again', () => {
  const storage = installStorage();
  saveStore({ ...loadStore(), ...LATER });
  assertKept(loadStore());
  saveStore(loadStore());
  storage.map.set(KEY, 'half a te');
  assertKept(loadStore());
  const copy = exportSave();
  installStorage();
  assert.equal(importSave(copy).status, 'ok');
  assertKept(loadStore());
  const next = resetProgress(loadStore());
  assert.deepEqual([loadStore().seasons, next.islands], [LATER.seasons, [null, null, null]]);
});

test('a field that is too large or oddly named is not carried along', () => {
  installStorage();
  saveStore({ ...loadStore(), huge: 'x'.repeat(20_000), 'Not A Name': 1, ['__proto__']: { no: true } });
  const save = loadStore();
  assert.deepEqual([save.huge, save['Not A Name'], save.no], [undefined, undefined, undefined]);
});

test('an island whose park is gone keeps the one of that morning, with its photos', () => {
  installStorage();
  saveStore({ ...loadStore(), islands: [{ ...island('x', { yesterday: 'before', album: [photo('a', 'p')] }), park: null }, null, null] });
  const [first] = loadStore().islands;
  assert.deepEqual([first.park, first.album.length], ['before', 1]);
});

/** As a later version might write it: another number, and data that this one cannot know. */
const newer = () => JSON.stringify({ game: 'pips-sunfair', version: 2, checksum: 'other', data: { islands: 'differently' } });

test('a save of a newer version is never written over, and the game says so', () => {
  installStorage();
  saveStore({ ...loadStore(), islands: [island('old'), null, null] });
  saveStore({ ...loadStore(), islands: [island('old'), island('two'), null] });
  const storage = installStorage(Object.fromEntries(window.localStorage.map));
  storage.map.set(KEY, newer());
  const backup = storage.map.get(BACKUP);
  assert.equal(loadStore().islands[0].park, 'old', 'the backup is shown');
  assert.equal(readStored().save, null);
  assert.equal(newerSave(), true);
  assert.equal(storageWorks(), false);
  assert.equal(saveStore({ ...loadStore(), islands: [island('mine'), null, null] }), false);
  assert.equal(JSON.parse(exportSave()).data.islands[0].park, 'mine', 'a copy still holds this visit');
  assert.deepEqual(importSave(exportSave()), { status: 'storage_failed' });
  resetProgress(loadStore());
  assert.equal(photoIds(), null, 'and no picture of it is thrown away');
  assert.equal(storage.map.get(KEY), newer());
  assert.equal(storage.map.get(BACKUP), backup);
});

test('a full store loses nothing that was stored', () => {
  const storage = installStorage();
  saveStore(fullSave(changed));
  const before = loadStore();
  storage.failWrites = true;
  assert.equal(saveStore({ ...before, islands: [island('new'), null, null] }), false);
  assert.deepEqual(loadStore(), before);
});

test('the photos of the save and of its backup are wanted, and nothing is said when there is no save', () => {
  const storage = installStorage();
  assert.equal(photoIds(), null);
  const holding = (...ids) => ({ ...loadStore(), islands: [island('p', { album: ids.map((id) => photo(id, 'p')) }), null, null] });
  saveStore(holding('a', 'b'));
  saveStore(holding('b', 'c'));
  assert.deepEqual([...photoIds()].sort(), ['a', 'b', 'c']);
  storage.map.set(KEY, 'damaged');
  assert.equal(photoIds(), null);
});
