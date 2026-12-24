/** Closing at any moment and coming back loses nothing: where the sun stood is kept with the island (D1). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createParkPictures, PARK_PICTURES } from '../../src/app/park-picture.js';
import { DAY_TICKS } from '../../src/shared/clock.js';
import { sanitize } from '../../src/platform/save-shape.js';
import { openGame } from './fake-game.js';

/** Put a ride down at this tick of the day. */
async function rideAt(park, tick) {
  park.hooks.ui.onSun(tick, 'start');
  park.hooks.ui.onSun(tick, 'end');
  await park.putRide();
}

test('a park is found again with the sun where it stood, so that what was put down in the afternoon is there', async () => {
  const park = openGame();
  await park.open();
  await rideAt(park, 600);
  park.game.close();
  assert.equal(park.state.save.islands[0].sun, 600);

  await park.open();
  assert.equal(park.game.peek().t, 600);
  assert.equal(park.game.peek().rides, 1);
});

test('a game that is hidden keeps the sun as it is, without being left', async () => {
  const park = openGame();
  await park.open();
  await rideAt(park, 200);
  park.hooks.ui.onSun(450, 'start');
  park.game.stow();
  assert.equal(park.state.save.islands[0].sun, 450);
});

test('the sun is kept by itself while a park is open', async () => {
  const park = openGame();
  await park.open();
  await rideAt(park, 100);
  park.hooks.ui.onSun(300, 'start');
  park.run(11);
  const kept = park.state.save.islands[0].sun;
  assert.ok(kept >= 300 && kept <= park.game.peek().t, `the sun is kept, not ${kept}`);
});

test('a day that was left in the evening shows its card again, and counts no heart twice', async () => {
  const park = openGame();
  await park.open();
  await rideAt(park, 0);
  park.hooks.ui.onSun(DAY_TICKS, 'start');
  park.hooks.ui.onSun(DAY_TICKS, 'end');
  const hearts = park.game.peek();
  const before = park.state.save.islands[0].park;
  assert.equal(hearts.t, DAY_TICKS);
  park.game.close();
  await park.open();
  park.run(2);

  assert.equal(park.game.peek().t, DAY_TICKS);
  assert.equal(park.last('ui', 'evening')[0].visitors, 25);
  assert.equal(park.state.save.islands[0].park, before, 'the hearts were counted once');
});

test('the next morning begins at eight, and the free island keeps a sun of its own', async () => {
  const park = openGame();
  await park.open();
  await rideAt(park, 0);
  park.hooks.ui.onSun(DAY_TICKS, 'start');
  park.hooks.ui.onSun(DAY_TICKS, 'end');
  park.hooks.ui.onLetter('plain');
  assert.ok(!park.state.save.islands[0].sun);
  assert.ok(park.sounds().includes('letter'));
  const yesterday = park.state.save.islands[0].yesterday;
  park.game.close();

  await park.open(0, true);
  assert.equal(park.game.peek().t, 0);
  park.hooks.ui.onSun(500, 'start');
  park.hooks.ui.onSun(500, 'end');
  park.game.stow();
  assert.equal(park.state.save.islands[0].freeSun, 500);
  assert.ok(!park.state.save.islands[0].sun);
  park.hooks.ui.onSun(DAY_TICKS, 'start');
  park.hooks.ui.onSun(DAY_TICKS, 'end');
  park.hooks.ui.onLetter('plain');
  assert.equal(park.state.save.islands[0].yesterday, yesterday, 'a morning on the free island leaves it alone');
});

test('a save keeps a sun that makes sense, and drops one that does not', () => {
  const island = (sun) => sanitize({ islands: [{ park: 'p', sun }] }).islands[0];
  assert.equal(island(700).sun, 700);
  assert.equal(island(0).sun, undefined);
  assert.equal(island('late').sun, undefined);
  assert.equal(island(9999).sun, DAY_TICKS);
});

test('the picture of a park is there at once for the start screen, and goes with a reset', async () => {
  const pictures = createParkPictures();
  const blob = new Blob(['park'], { type: 'image/png' });
  pictures.left(1, () => Promise.resolve(blob));
  assert.equal(await pictures.of(1), blob);
  assert.equal(await pictures.of(0), null);
  pictures.forget();
  assert.equal(await pictures.of(1), null);
  assert.equal(new Set(PARK_PICTURES).size, 3);
});

test('who is walking along when the day ends lets go, so that nothing lies over the letters', async () => {
  const park = openGame();
  await park.open();
  await rideAt(park, 0);
  park.hooks.ui.onFollow(3);
  assert.ok(park.last('ui', 'buttons')[0].includes('follow'));
  park.hooks.ui.onSun(DAY_TICKS, 'start');
  park.hooks.ui.onSun(DAY_TICKS, 'end');
  assert.equal(park.last('ui', 'guest')[0], null);
  park.run(2);
  assert.ok(park.last('ui', 'evening')[0]);
});
