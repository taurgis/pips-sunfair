/** Photos of very different parks: all of them are kept, and the album in hand is what is stored. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPark, packPark, readPark } from '../../src/core/park/index.js';
import { startState } from '../../src/app/beginnings/index.js';
import { BEGINNINGS, fieldsOf } from '../../src/shared/beginnings.js';
import { loadStore, saveStore } from '../../src/platform/store.js';
import { packAlbums, unpackAlbums } from '../../src/platform/save-text.js';
import { version1 } from '../app/full-island.js';

const KEY = 'pip-sunfair.v1';

function installStorage() {
  const map = new Map();
  globalThis.window = {
    localStorage: { getItem: (key) => map.get(key) ?? null, setItem: (key, value) => map.set(key, String(value)) },
    addEventListener() {},
  };
  return map;
}

const full = packPark(version1().state);

/** The full park after a day of taking things up and putting them down again: what was still stands in its text. */
function busy() {
  const park = createPark(readPark(full));
  let t = 0;
  for (const thing of park.state.things.slice(0, 200)) {
    t = Math.min(1190, t + 5);
    park.ask({ do: 'remove', id: thing.id }, t);
    park.ask({ do: 'thing', kind: thing.kind, x: (thing.tile % 64) + 0.5, y: Math.floor(thing.tile / 64) + 0.5, exact: true }, t + 1);
  }
  return packPark(park.state);
}

const ready = Object.fromEntries(BEGINNINGS.map((name) => [name, packPark(startState(name))]));
/** Parks with little in common, as the photos of one island may be: its own, a busy day, and ready-made ones. */
const parks = [full, busy(), ...Object.values(ready).slice(0, 3)];
/** The same park with a few things less, so that no two photos are the same. */
function varied(i) {
  const park = createPark(readPark(parks[i % parks.length]));
  for (let k = 0; k <= i % 7; k += 1) {
    const thing = park.state.things[k * 3];
    if (thing) park.ask({ do: 'remove', id: thing.id }, 0);
  }
  return packPark(park.state);
}
const shots = Array.from({ length: 30 }, (_, i) => varied(i));
/** Every park that an island can hold, each as large as they come. */
const cards = Object.fromEntries(BEGINNINGS.flatMap((name) => {
  const at = fieldsOf(name);
  return [[at.park, full], [at.unread, full], [at.spare, full]];
}));
const photo = (i, park) => ({ id: `photo-${i}`, day: 9, t: 100, camera: { x: 32, y: 32, zoom: 0.5 }, park });
const island = (n) => ({
  park: full, yesterday: full, unread: full, spare: full, free: full, freeSpare: full, ...cards,
  album: shots.map((park, i) => photo(n * 100 + i, park)),
});
const save = () => ({ islands: [0, 1, 2].map(island), last: 0, localeChosen: true, locale: 'nl' });

test('thirty photos of different parks on each island are all kept, and read back as they were', () => {
  const map = installStorage();
  const whole = save();
  assert.equal(saveStore(whole), true);
  assert.ok(map.get(KEY).length <= 290_000);
  const back = loadStore();
  assert.deepEqual(back.islands.map((one) => one.album.length), [30, 30, 30]);
  back.islands.forEach((one, n) => assert.deepEqual(one.album.map((p) => p.park), whole.islands[n].album.map((p) => p.park)));
});

test('when photos do have to go, they are gone from the album in hand too', () => {
  installStorage();
  // Thirty parks of which no two share anything, on every island: more than fits.
  const noise = (seed) => {
    let x = seed * 7919 + 1;
    return Array.from({ length: 6000 }, () => {
      x = (x * 48271) % 2147483647;
      return String.fromCharCode(97 + (x % 26));
    }).join('');
  };
  const album = (n) => Array.from({ length: 30 }, (_, i) => photo(n * 100 + i, noise(n * 100 + i)));
  const whole = { islands: [0, 1, 2].map((n) => ({ park: full, album: album(n) })), last: 0 };
  assert.equal(saveStore(whole), true);
  const stored = loadStore().islands.map((one) => one.album.map((p) => p.id));
  assert.ok(stored.flat().length < 90);
  assert.deepEqual(whole.islands.map((one) => one.album.map((p) => p.id)), stored);
});

test('a photo written as what it shares with an earlier one is left out, not garbled, by the game before it', () => {
  const album = [0, 1, 5, 6, 10].map((i) => photo(i, parks[[0, 1, 0, 1, 0][[0, 1, 5, 6, 10].indexOf(i)]]));
  const packed = packAlbums({ islands: [{ park: full, album }] });
  const written = packed.islands[0].album;
  const far = written.findIndex((one) => 'e' in one);
  assert.ok(far > 0, 'the third park is like the first, not like the one before it');
  // What that game reads is `d`, against the photo right before: never written after one it cannot read.
  written.slice(far).forEach((one) => assert.ok(!('d' in one)));
  assert.deepEqual(unpackAlbums(packed).islands[0].album, album);
});
