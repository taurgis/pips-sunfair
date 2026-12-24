/** The small parts beside game.js that need no park on a screen. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCamera } from '../../src/app/camera.js';
import { createGuests } from '../../src/app/guests.js';
import { createIslands } from '../../src/app/islands.js';
import { newState, packPark, readPark } from '../../src/core/park/index.js';
import { toPixel } from '../../src/shared/iso.js';
import { openGame, settle } from './fake-game.js';

/** A save that only remembers the islands. */
function fakeState(islands = [null, null, null]) {
  const save = { islands };
  return () => ({
    save,
    island(n, patch) {
      save.islands[n] = { yesterday: null, free: null, album: [], ...save.islands[n], ...patch };
    },
  });
}

test('the camera keeps the park under the finger, and stays between close and far', () => {
  const camera = createCamera();
  camera.home(375);
  const before = toPixel(camera.value.x, camera.value.y);
  camera.pan(50, 20);
  const after = toPixel(camera.value.x, camera.value.y);
  assert.deepEqual(after.map((value, i) => Math.round((before[i] - value) * camera.value.zoom)), [50, 20]);

  for (let i = 0; i < 20; i++) camera.zoom(2);
  const close = camera.value.zoom;
  for (let i = 0; i < 20; i++) camera.zoom(0.5);
  assert.ok(close > 1 && camera.value.zoom < 0.3 && camera.value.zoom > 0);
});

test('a park that cannot be read is kept as yesterday, never written over', () => {
  const state = fakeState([{ park: 'not a park', yesterday: null, free: null }, null, null]);
  const islands = createIslands(state);
  const park = islands.load(0, false);
  assert.equal(park.state.day, 1);
  islands.keep(0, false, park);
  assert.equal(state().save.islands[0].yesterday, 'not a park');
  assert.equal(state().save.islands[0].park, packPark(park.state));
});

test('an unreadable park falls back on yesterday', () => {
  const yesterday = packPark({ ...newState('home'), day: 4 });
  const islands = createIslands(fakeState([{ park: '{', yesterday, free: null }, null, null]));
  assert.equal(islands.load(0, false).state.day, 4);
});

test('the free island is kept beside the park of the game', () => {
  const state = fakeState();
  const islands = createIslands(state);
  islands.keep(2, true, islands.load(2, true));
  assert.equal(readPark(state().save.islands[2].free).island, 'free');
  assert.equal(readPark(state().save.islands[2].park).island, 'home');
});

test('no guest comes before package GU', () => {
  assert.deepEqual(createGuests(/** @type {any} */ ({})).today(), []);
});

test('a photo goes into the album of the island and leads back to its moment', async () => {
  const park = openGame();
  await park.open();
  park.hooks.ui.onSun(400, 'end');
  park.hooks.ui.onPhoto();
  await settle();
  const [photo] = park.state.save.islands[0].album;
  assert.equal(photo.t, 400);
  assert.ok(park.last('ui', 'buttons')[0].includes('album'));

  park.hooks.ui.onSun(0, 'end');
  park.hooks.ui.onAlbum();
  await settle();
  assert.equal(park.last('album', 'open')[0].length, 1);
  // Back to then is a visit: the day of today stays where it was.
  park.hooks.album.onShow(photo.id);
  await settle();
  assert.equal(park.game.peek().t, 0);
  assert.equal(park.last('album', 'past')[0].t, 400);
  park.hooks.album.onBack();
  await settle();
  assert.equal(park.last('album', 'past')[0], null);
  assert.equal(park.game.peek().t, 0);

  park.hooks.album.onRemove(photo.id);
  await settle();
  assert.deepEqual(park.state.save.islands[0].album, []);
});

test('nobody can get on where no coaster stands', async () => {
  const park = openGame();
  await park.open();
  await park.putRide();
  assert.ok(!park.last('ui', 'buttons')[0].includes('along'));
  assert.doesNotThrow(() => park.hooks.ui.onAlong());
});
