/**
 * The ready-made parks (package TP1): the text on the device is the one its recipe makes and keeps to its limits;
 * each card is a park of its own, takes no room until it is changed, and beginning one anew never loses it.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createIslands, freeOpen } from '../../src/app/islands.js';
import { START, startState, untouched } from '../../src/app/beginnings/index.js';
import { createState } from '../../src/app/state.js';
import { createPark, newState, packPark, readPark } from '../../src/core/park/index.js';
import { turnOnSpot } from '../../src/core/park/stays.js';
import { sanitize } from '../../src/platform/save-shape.js';
import { loadStore, saveStore } from '../../src/platform/store.js';
import { BEGINNINGS, fieldsOf } from '../../src/shared/beginnings.js';
import { RIDES } from '../../src/shared/catalog/index.js';
import { fileOf, RECIPES } from '../../tools/beginnings/run.mjs';
import { root } from '../helpers/files.mjs';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';
import { openGame, settle } from './fake-game.js';

function openTab(islands, browser = installBrowser()) {
  if (islands) saveStore({ ...loadStore(), islands });
  const parts = { audio: { setMix() {}, setMuted() {} }, painter: { setQuality() {} } };
  const state = createState(parts, { onApplied() {}, onCrash() {} });
  return { browser, state, islands: createIslands(() => state) };
}

/** Where one more ride fits without anything making way: beside the avenue of the fair, south of the train of a lake. */
const ROOM = { fair: [37, 50], wood: [36, 58], west: [27, 58] };

const stored = (n = 0) => loadStore().islands[n];
const home = (more = {}) => packPark({ ...newState('home'), ...more });
const island = (more) => ({ park: home(), yesterday: null, free: null, album: [], help: {}, guests: {}, face: 0, ...more });
const tree = (park, x = 38, y = 51) => assert.equal(park.ask({ do: 'thing', kind: 'tree', x, y }, 0).ok, true);

test('every card has its recipe, and the text on the device is the one it makes', () => {
  assert.deepEqual(Object.keys(RECIPES), [...BEGINNINGS]);
  for (const name of BEGINNINGS) {
    const file = readFileSync(join(root, `src/app/beginnings/${name}.js`), 'utf8');
    assert.equal(file, fileOf(name), 'run `npm run beginnings`');
  }
});

test('a ready-made park keeps to its limits, and leaves room to build', () => {
  for (const name of BEGINNINGS) {
    const { park: text, sun } = START[name];
    const state = readPark(text);
    assert.ok(text.length <= 3000, `${text.length} characters`);
    const rides = state.rides.filter((ride) => !RIDES[ride.kind].giant);
    assert.ok(rides.length <= 12 && state.things.length <= 180 && (state.trains?.length ?? 0) <= 1, `${rides.length}, ${state.things.length}`);
    assert.ok(sun > 0 && sun < 600, 'it opens while there is a day to play');
    assert.equal(state.island, 'free');
    const park = createPark(state);
    const [x, y] = ROOM[name];
    assert.equal(park.ask({ do: 'ride', kind: 'carousel', x, y }, 0).ok, true, name);
  }
  const fair = readPark(START.fair.park);
  assert.ok(fair.rides.filter((ride) => !RIDES[ride.kind].giant).length <= 10 && fair.things.length <= 120);
});

test('a ride that comes later does not change the text of a ready-made park, and is there to put down', () => {
  for (const name of BEGINNINGS) {
    assert.deepEqual(readPark(START[name].park).known, newState().known, 'only the rides of a first day are written down');
    const { known } = openTab([island(), null, null]).islands.load(0, true, name).state;
    assert.deepEqual(known, newState('free').known, 'every ride, in the order of the empty island');
  }
});

test('everything in a ready-made park can be moved, turned, taken away and put down again', () => {
  for (const name of BEGINNINGS) {
    const park = createPark(readPark(START[name].park));
    for (const thing of [...park.state.things]) {
      assert.equal(park.ask({ do: 'remove', id: thing.id }, 0).ok, true, `remove ${thing.kind}`);
      park.undo();
    }
    for (const ride of park.state.rides.filter((each) => !RIDES[each.kind].giant)) {
      assert.equal(park.ask({ do: 'remove', id: ride.id }, 0).ok, true, `remove ${ride.kind}`);
      park.undo();
    }
  }
});

test('nothing in a ready-made park is fixed: every piece is picked up and turned as the game does it', () => {
  for (const name of BEGINNINGS) {
    const park = createPark(readPark(START[name].park));
    for (const stay of [...park.state.rides, ...park.state.things].filter((each) => !RIDES[each.kind]?.giant)) {
      const [x, y] = turnOnSpot(stay, stay.face ?? 0);
      assert.equal(park.ask({ do: 'move', id: stay.id, x, y }, 0).ok, true, `move ${stay.kind}`);
      park.undo();
      const face = /** @type {0|1|2|3} */ (((stay.face ?? 0) + 1) % 4);
      const [u, v] = turnOnSpot(stay, face);
      const turned = park.ask({ do: 'move', id: stay.id, x: u, y: v, face }, 0);
      if (turned.ok) park.undo();
      // A ride in a tight spot has no room for a quarter turn where it stands: then the game shows what is in the way.
      else assert.equal(turned.why, 'no-room', `turn ${stay.kind}`);
    }
  }
});

test('a card that nobody changed takes no room in the save, and opens as the recipe made it', () => {
  const { islands } = openTab([island(), null, null]);
  const park = islands.load(0, true, 'fair');
  assert.equal(untouched(park.state, 'fair'), true);
  islands.keep(0, true, park, { fairSun: 300, played: '2026-12-25' }, 'fair');
  assert.equal(stored().fair, undefined);
  assert.equal(stored().fairSun, undefined);
  assert.equal(stored().played, '2026-12-25');
  assert.deepEqual(islands.card(0, 'fair'), { changed: false, undo: false });
});

test('a changed card is kept beside the empty island, and neither changes the other or the island of the game', () => {
  const free = packPark(newState('free'));
  const { islands } = openTab([island({ free }), null, null]);
  const own = stored().park;
  const park = islands.load(0, true, 'fair');
  tree(park);
  islands.keep(0, true, park, { fairSun: 300 }, 'fair');
  assert.equal(stored().free, free);
  assert.equal(stored().park, own);
  assert.equal(stored().fairSun, 300);
  assert.equal(islands.card(0, 'fair').changed, true);
  assert.equal(islands.card(0, null).changed, false);
  assert.equal(islands.load(0, true, 'fair').state.things.length, park.state.things.length);
  assert.equal(islands.load(0, true).state.things.length, 0);
  // And the fair of another island is untouched.
  assert.equal(islands.load(1, true, 'fair').state.things.length, park.state.things.length - 1);
});

test('begun anew, a card opens as the recipe made it, and what stood there can come back', () => {
  const { islands } = openTab([island(), null, null]);
  const park = islands.load(0, true, 'fair');
  tree(park);
  islands.keep(0, true, park, {}, 'fair');
  const mine = stored().fair;

  islands.anew(0, 'fair');
  assert.equal(stored().fair, null);
  assert.equal(stored().fairSpare, mine);
  assert.deepEqual(islands.card(0, 'fair'), { changed: false, undo: true });
  assert.equal(untouched(islands.load(0, true, 'fair').state, 'fair'), true);

  // Looked at and left again: it is still there to come back.
  islands.keep(0, true, islands.load(0, true, 'fair'), {}, 'fair');
  assert.equal(islands.card(0, 'fair').undo, true);
  islands.back(0, 'fair');
  assert.equal(stored().fair, mine);
  assert.deepEqual(islands.card(0, 'fair'), { changed: true, undo: false });
});

test('the empty island is begun anew in the same way, and the way to it stays on the start screen', () => {
  const free = createPark(newState('free'));
  tree(free, 33, 45);
  const mine = packPark(free.state);
  const { islands } = openTab([island({ free: mine }), null, null]);
  islands.anew(0, null);
  assert.equal(stored().free, null);
  assert.equal(stored().freeSpare, mine);
  assert.equal(freeOpen(stored()), 'seen');
  islands.back(0, null);
  assert.equal(stored().free, mine);
});

test('a card that another tab began anew stays so, and one begun anew is heard by another tab', () => {
  const first = openTab([island(), null, null]);
  const park = first.islands.load(0, true, 'fair');
  tree(park);
  first.islands.keep(0, true, park, {}, 'fair');
  const second = openTab(null, first.browser);
  second.islands.anew(0, 'fair');
  assert.equal(stored().fair, null);
  first.state.island(0, { sun: 5 });
  assert.equal(stored().fair, null, 'the first tab does not bring it back');
  assert.equal(stored().fairSpare !== null, true);
});

test('a save keeps the fields of the cards, and a save from before is read as it was', () => {
  const before = island({ free: packPark(newState('free')), freeSun: 40 });
  assert.deepEqual(sanitize({ islands: [before] }).islands[0], sanitize({ islands: [{ ...before }] }).islands[0]);
  assert.equal(Object.keys(sanitize({ islands: [before] }).islands[0]).some((name) => name.startsWith('fair')), false);
  const read = sanitize({ islands: [island({ fair: null, fairSun: 9999, fairSpare: 'p', fairUnread: 7 })] }).islands[0];
  assert.deepEqual([read.fair, read.fairSun, read.fairSpare, read.fairUnread], [null, 1200, 'p', null]);
  assert.equal(freeOpen(read), 'seen');
});

test('a card that cannot be read is put by and never written over', () => {
  const later = packPark({ ...newState('free'), open: ['meadow', 'moon'] });
  const { islands } = openTab([island({ fair: later }), null, null]);
  assert.equal(islands.card(0, 'fair').changed, true);
  islands.anew(0, 'fair');
  assert.equal(stored().fair, later, 'it is not moved');
  const park = islands.load(0, true, 'fair');
  tree(park);
  islands.keep(0, true, park, {}, 'fair');
  assert.equal(stored().fairUnread, later);
});

test('in the game: the fair opens alive with its sun running, and only a change is kept, with a picture', async () => {
  const left = [];
  const park = openGame({ onParkLeft: (n, _make, card) => left.push([n, card]) });
  park.game.open(0, true, 'fair');
  await settle();
  assert.deepEqual(park.last('ui', 'running'), [true]);
  park.run(2);
  park.game.close();
  assert.equal(stored().fair, undefined);
  assert.deepEqual(left, []);

  park.game.open(0, true, 'fair');
  await settle();
  park.hooks.ui.onTab('rides');
  park.hooks.ui.onItem('carousel');
  // Where it shows green.
  park.hooks.fingers.onPlace(38, 47.5);
  await settle();
  park.game.close();
  assert.equal(readPark(stored().fair).rides.length, startState('fair').rides.length + 1);
  assert.deepEqual(left, [[0, 'fair']]);
  assert.equal(stored().free, null);

  // And it opens where it was left, its sun standing.
  const sun = stored().fairSun;
  park.game.open(0, true, 'fair');
  await settle();
  assert.equal(park.game.peek().t, sun);
  assert.equal(fieldsOf('fair').sun, 'fairSun');
});

test('three islands with every card full and ninety photos stay under 300 KB of text, and no park goes', () => {
  installBrowser();
  // As long as a park gets, and each unlike the others: nothing to share between them.
  const full = (seed) => Array.from({ length: 6000 }, (_, i) => 'abcdefghijklmnopqrstuvwxyz'[(i * i * 7 + i * seed + seed) % 26]).join('');
  const parks = ['park', 'yesterday', 'free', 'freeSpare', ...BEGINNINGS.flatMap((name) => [fieldsOf(name).park, fieldsOf(name).spare])];
  const islands = [0, 1, 2].map((n) => {
    const mine = Object.fromEntries(parks.map((field, i) => [field, full(n * 16 + i + 1)]));
    const album = Array.from({ length: 30 }, (_, i) => (
      { id: `${n}-${i}`, day: 3, t: 400, camera: { x: 30, y: 40, zoom: 0.5 }, park: `${mine.park.slice(0, 5900)}${i}` }));
    return island({ ...mine, album });
  });
  saveStore({ ...loadStore(), islands });
  assert.ok(JSON.stringify(window.localStorage.getItem('pip-sunfair.v1')).length < 300_000);
  for (const [n, kept] of loadStore().islands.entries()) {
    for (const field of parks) assert.equal(kept[field], islands[n][field], field);
    assert.equal(kept.album.length, 30);
  }
});
