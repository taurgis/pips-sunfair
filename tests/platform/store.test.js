import test from 'node:test';
import assert from 'node:assert/strict';
import { exportSave, importSave, loadStore, resetProgress, saveStore, storageWorks } from '../../src/platform/store.js';

const KEY = 'pip-sunfair.v1';
const BACKUP = 'pip-sunfair.v1.backup';
/** What the other Pip games keep on the same origin. */
const OTHERS = {
  'pip-pocket-forts.v2': '{"version":2,"checksum":"x","data":{"beaten":[1,2]}}',
  'pip-pocket-forts.v2.backup': '{"beaten":[1]}',
  'towertactics.v1': '{"beaten":[3]}',
  'pip-wind-ups.v1': '{"version":1,"checksum":"580002d2","data":{"solved":[1,2,3,9]}}',
  'pip-wind-ups.v1.backup': '{"version":1,"checksum":"580002d2","data":{"solved":[1,2,3]}}',
  'pip-fireflies.v1': '{"game":"pips-fireflies","version":1,"checksum":"x","data":{"solved":[1,2]}}',
  'pip-fireflies.v1.backup': '{"game":"pips-fireflies","version":1,"checksum":"x","data":{"solved":[1]}}',
  'pip-starfish.v1': '{"game":"pips-starfish","version":1,"checksum":"x","data":{"solved":[1,2]}}',
  'pip-starfish.v1.backup': '{"game":"pips-starfish","version":1,"checksum":"x","data":{"solved":[1]}}',
  'pip-penguins.v1': '{"game":"pips-penguins","version":1,"checksum":"x","data":{"solved":[1,2]}}',
  'pip-penguins.v1.backup': '{"game":"pips-penguins","version":1,"checksum":"x","data":{"solved":[1]}}',
  'pip-burrow.v1': '{"game":"pips-burrow","version":1,"checksum":"x","data":{"solved":[1,2]}}',
  'pip-burrow.v1.backup': '{"game":"pips-burrow","version":1,"checksum":"x","data":{"solved":[1]}}',
};

/** FNV-1a, the check that seals a copy of every Pip game. */
function fnv(text) {
  let hash = 0x811c9dc5;
  for (const char of text) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/** As Pip's Wind-Ups writes its copies: `{ version, checksum, data }`, no name of a game. */
const windUpsCopy = (data) => JSON.stringify({ version: 1, checksum: fnv(JSON.stringify(data)), data });

/** As Fireflies and Starfish write their copies: with the name, which is part of the check. */
const namedCopy = (game, data) => JSON.stringify({
  game, version: 1, checksum: fnv(`${game}:${JSON.stringify(data)}`), data,
});

/** An in-memory localStorage that records which keys are touched. */
function installStorage(entries = {}) {
  const map = new Map(Object.entries(entries));
  const storage = {
    map,
    touched: new Set(),
    failWrites: false,
    blocked: false,
    getItem(key) {
      if (storage.blocked) throw new Error('SecurityError');
      storage.touched.add(key);
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      if (storage.blocked || storage.failWrites) throw new Error('QuotaExceededError');
      storage.touched.add(key);
      map.set(key, String(value));
    },
    removeItem() {
      throw new Error('the store never removes a key');
    },
    clear() {
      throw new Error('the store never clears storage');
    },
  };
  globalThis.window = { localStorage: storage };
  return storage;
}

const island = (park, more = {}) => ({ park, yesterday: null, free: null, album: [], help: {}, guests: {}, face: 0, ...more });
/** A save whose islands hold these park texts. */
const withParks = (...parks) => ({ ...loadStore(), islands: [0, 1, 2].map((n) => (parks[n] ? island(parks[n]) : null)) });
const parks = (save = loadStore()) => save.islands.map((one) => one?.park ?? null);
const EMPTY = [null, null, null];

test('a missing save gives the defaults and writes nothing', () => {
  const storage = installStorage();
  assert.deepEqual(loadStore(), {
    version: 1,
    islands: EMPTY,
    last: 0,
    muted: true,
    soundChosen: false,
    mix: { master: 1, music: 1, sfx: 0.8 },
    locale: 'en',
    localeChosen: false,
    quality: 'auto',
    calm: null,
    readAloud: true,
    leftHanded: false,
    balloons: true,
    freeBalloons: false,
    parental: { limitMin: 0, breakEvery: 0 },
    playToday: { day: '', seconds: 0, bonus: 0, days: 0, sinceBreak: 0 },
    crashReports: false,
    crashPromptDismissed: false,
  });
  assert.equal(storage.map.size, 0);
});

const photo = { id: 'a-1', day: 2, t: 530, camera: { x: 30, y: 40, zoom: 0.5 }, park: 'p', visitor: 3, guest: 'rabbit' };

test('every field survives saving and loading', () => {
  installStorage();
  const save = {
    version: 1,
    islands: [island('one', { yesterday: 'before', free: 'free', album: [photo], help: { rides: 2 }, guests: { rabbit: 1 }, face: 2 }),
      null, island('three')],
    last: 2,
    muted: false,
    soundChosen: true,
    mix: { master: 0.5, music: 0, sfx: 1 },
    locale: 'ar',
    localeChosen: true,
    quality: 'low',
    calm: false,
    readAloud: false,
    leftHanded: true,
    balloons: false,
    freeBalloons: true,
    parental: { limitMin: 30, breakEvery: 2 },
    playToday: { day: '2026-12-21', seconds: 90, bonus: 15, days: 4, sinceBreak: 2 },
    crashReports: true,
    crashPromptDismissed: true,
  };
  assert.equal(saveStore(save), true);
  assert.deepEqual(loadStore(), save);
});

test('a half-written save loads the backup, and saving again keeps that backup', () => {
  const storage = installStorage();
  saveStore(withParks('one'));
  saveStore(withParks('one', 'two'));
  const backup = storage.map.get(BACKUP);
  storage.map.set(KEY, storage.map.get(KEY).slice(0, 40));

  assert.deepEqual(parks(), ['one', null, null]);
  assert.equal(storage.map.get(BACKUP), backup, 'loading writes nothing');
  saveStore(withParks('one', 'new'));
  assert.equal(storage.map.get(BACKUP), backup, 'the damaged save did not replace the backup');
  assert.deepEqual(parks(), ['one', 'new', null]);
});

test('a changed or foreign envelope is not trusted', () => {
  const storage = installStorage();
  saveStore(withParks('one'));
  const envelope = JSON.parse(storage.map.get(KEY));
  for (const damaged of [
    { ...envelope, data: { ...envelope.data, last: 1 } },
    { ...envelope, version: 2 },
    { ...envelope, game: 'pips-burrow' },
    { ...envelope, data: null },
  ]) {
    storage.map.set(KEY, JSON.stringify(damaged));
    assert.deepEqual(parks(), EMPTY);
  }
});

test('a missing save with a backup loads the backup', () => {
  const storage = installStorage();
  saveStore(withParks('one'));
  saveStore(withParks('two'));
  storage.map.delete(KEY);
  assert.deepEqual(parks(), ['one', null, null]);
});

test('asking whether storage works never hides a backup behind an empty save', () => {
  const storage = installStorage();
  saveStore(withParks('one'));
  saveStore(withParks('two'));
  storage.map.delete(KEY);
  assert.equal(storageWorks(), true);
  assert.deepEqual(parks(), ['one', null, null]);
});

test('junk in both places gives the defaults and never throws', () => {
  for (const junk of ['}{', 'null', '42', '"text"', '[1,2]', '{}', '']) {
    installStorage({ [KEY]: junk, [BACKUP]: junk });
    assert.deepEqual(parks(), EMPTY, junk);
  }
});

/** A save with a sound seal around whatever it holds, as a damaged game could write it. */
function stored(data) {
  installStorage({ [KEY]: namedCopy('pips-sunfair', data) });
  return loadStore();
}

test('a bad field falls back on its own and the parks stay', () => {
  const save = stored({
    islands: [island('one', { album: [photo, { id: 'b' }, null], help: { rides: 99, 'Bad Name': 1 }, face: -1 }), { park: 7 }, 'x', island('four')],
    last: 9,
    muted: false,
    mix: { master: 9, music: -1, sfx: 'loud' },
    locale: 'xx',
    localeChosen: true,
    quality: 'ultra',
    calm: 'yes',
    parental: { limitMin: 7, breakEvery: 2 },
    playToday: { day: 'today', seconds: -5, bonus: 1e9, days: 2.7 },
    crashReports: 'true',
  });
  assert.deepEqual(parks(save), ['one', null, null]);
  assert.deepEqual(save.islands[0].album, [photo]);
  assert.deepEqual(save.islands[0].help, { rides: 9 });
  assert.equal(save.islands[0].face, 0);
  assert.equal(save.last, 2);
  assert.equal(save.muted, true, 'sound only plays when someone switched it on');
  assert.deepEqual(save.mix, { master: 1, music: 0, sfx: 0.8 });
  assert.equal(save.localeChosen, false);
  assert.equal(save.quality, 'auto');
  assert.equal(save.calm, null);
  assert.deepEqual(save.parental, { limitMin: 0, breakEvery: 2 });
  assert.deepEqual(save.playToday, { day: '', seconds: 0, bonus: 1440, days: 2, sinceBreak: 0 });
  assert.equal(save.crashReports, false);
});

test('a browser that blocks storage still plays, and export holds this visit', () => {
  const storage = installStorage();
  storage.blocked = true;
  assert.deepEqual(parks(), EMPTY);
  assert.equal(saveStore(withParks('one')), false);
  const text = exportSave();
  installStorage();
  assert.deepEqual(parks(importSave(text).save), ['one', null, null]);
});

test('a full storage keeps the previous save', () => {
  const storage = installStorage();
  saveStore(withParks('one'));
  storage.failWrites = true;
  assert.equal(saveStore(withParks('two')), false);
  assert.deepEqual(parks(), ['one', null, null]);
});

test('a copy that the browser will not store is not reported as restored', () => {
  installStorage();
  const copy = exportSave(withParks('theirs'));
  const storage = installStorage();
  saveStore(withParks('one'));
  storage.failWrites = true;
  assert.deepEqual(importSave(copy), { status: 'storage_failed' });
  assert.deepEqual(parks(), ['one', null, null]);
  assert.equal(JSON.parse(exportSave()).data.islands[0].park, 'one', 'the refused copy is not this visit’s progress');
});

test('the store says whether the browser keeps the progress', () => {
  const storage = installStorage();
  assert.equal(storageWorks(), true);
  saveStore(withParks('one'));
  const kept = storage.map.get(KEY);
  assert.equal(storageWorks(), true);
  assert.equal(storage.map.get(KEY), kept, 'asking changes nothing');
  storage.failWrites = true;
  assert.equal(storageWorks(), false);
  saveStore(withParks('two'));
  storage.failWrites = false;
  assert.equal(storageWorks(), false, 'the last write failed');
  saveStore(withParks('two'));
  assert.equal(storageWorks(), true);
  storage.blocked = true;
  assert.equal(storageWorks(), false);
});

test('export and import make a round trip, and other text changes nothing', () => {
  installStorage();
  saveStore(withParks('one', 'two'));
  const text = exportSave();
  const storage = installStorage();
  for (const wrong of ['', 'not json', '{"islands":', '{"islands":[]}', OTHERS['pip-pocket-forts.v2']]) {
    assert.deepEqual(importSave(wrong), { status: 'invalid' }, wrong);
  }
  assert.equal(storage.map.size, 0);
  assert.deepEqual(parks(importSave(`  ${text}\n`).save), ['one', 'two', null]);
  assert.deepEqual(parks(), ['one', 'two', null]);
});

test('a copy of another Pip game is refused, and a copy of this one is not theirs', () => {
  const storage = installStorage();
  assert.deepEqual(importSave(windUpsCopy({ solved: [1, 2, 3], crashReports: false })), { status: 'invalid' });
  assert.equal(storage.map.size, 0);
  for (const other of ['pips-fireflies', 'pips-starfish', 'pips-penguins', 'pips-burrow']) {
    assert.deepEqual(importSave(namedCopy(other, { solved: [1, 2, 3] })), { status: 'invalid' }, other);
  }
  assert.equal(storage.map.size, 0);
  const ours = JSON.parse(exportSave(withParks('one')));
  assert.equal(ours.game, 'pips-sunfair');
  assert.notEqual(ours.checksum, JSON.parse(windUpsCopy(ours.data)).checksum, 'their check of the seal fails on ours');
  for (const other of ['pips-fireflies', 'pips-starfish', 'pips-penguins', 'pips-burrow']) {
    assert.notEqual(ours.checksum, JSON.parse(namedCopy(other, ours.data)).checksum, other);
  }
});

test('an import never switches crash reports on', () => {
  installStorage();
  const yes = exportSave({ ...loadStore(), crashReports: true });
  installStorage();
  assert.equal(importSave(yes).save.crashReports, false);
  assert.equal(loadStore().crashReports, false);
  saveStore({ ...loadStore(), crashReports: true });
  assert.equal(importSave(yes).save.crashReports, true, 'a yes on this device stays');
});

test('reset takes the parks and leaves the choices and the play time', () => {
  installStorage();
  const save = {
    ...withParks('one', 'two'),
    last: 1,
    leftHanded: true,
    parental: { limitMin: 15, breakEvery: 0 },
    playToday: { day: '2026-12-21', seconds: 600, bonus: 0, days: 3, sinceBreak: 3 },
  };
  const next = resetProgress(save);
  assert.deepEqual([next.islands, next.last], [EMPTY, 0]);
  assert.deepEqual(loadStore(), next);
  assert.equal(loadStore().playToday.seconds, 600);
  assert.equal(loadStore().leftHanded, true);
});

test('a save of the other Pip games is never read, changed or removed', () => {
  const storage = installStorage(OTHERS);
  loadStore();
  storageWorks();
  saveStore(withParks('one'));
  saveStore(withParks('two'));
  importSave(exportSave());
  resetProgress(loadStore());
  storage.map.set(KEY, 'damaged');
  loadStore();
  assert.deepEqual([...storage.touched].sort(), [KEY, BACKUP]);
  for (const [key, value] of Object.entries(OTHERS)) assert.equal(storage.map.get(key), value, key);
});
