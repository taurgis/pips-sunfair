import test from 'node:test';
import assert from 'node:assert/strict';
import { momentOf, snapshotOf } from '../../src/app/moment.js';
import { planDay } from '../../src/core/day/index.js';
import { createPark, packPark, readPark } from '../../src/core/park/index.js';
import { loadStore, saveStore } from '../../src/platform/store.js';
import { showerOf } from '../../src/render/sky/index.js';
import { THEMES } from '../../src/shared/themes/index.js';
import { chance, randomAsk, sketchPark } from '../core/park/parks.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';
import { openGame, settle } from './fake-game.js';

const KINDS = ['plain', 'warm', 'rain'];
const dayOf = (input) => planDay(input).result();

/** Everything that decides what is on the screen: the park, and where everybody is. */
function seen(park, plan, t) {
  const at = /** @type {any} */ ({});
  const bodies = [];
  const body = (found) => bodies.push(found ? [found.x, found.y, found.turn, found.far, found.doing, found.mood, found.ride, found.seat] : null);
  for (let n = 0; n < plan.count; n++) body(plan.where(n, t, at));
  for (let n = 0; n < plan.friends.length; n++) body(plan.friendAt(n, t, at));
  return {
    park: packPark(park.state), theme: park.state.theme, themes: park.state.themes, kind: park.state.kind, shower: showerOf(plan.input),
    stories: Array.from({ length: plan.count }, (_, n) => [plan.visitor(n).animal, plan.visitor(n).look]), bodies,
  };
}

/** Changes the weather, the theme and much of what stands. */
function change(park, pick, t) {
  const names = [null, ...Object.keys(THEMES)];
  park.morning(KINDS[pick(3)]);
  park.ask({ do: 'theme', theme: names[pick(names.length)] }, t);
  for (let i = 0; i < 12; i++) park.ask(/** @type {any} */ (randomAsk(park, pick)), t);
}

test('from a photo in a park that has changed since, the picture is as it was, weather and theme too: 50 parks', () => {
  installBrowser();
  const start = sketchPark().state;
  let themed = 0;
  const weathers = new Set();
  for (let seed = 0; seed < 50; seed++) {
    const pick = chance(seed);
    const park = createPark(start);
    change(park, pick, 0);
    const plan = dayOf(park.dayInput());
    const t = 100 + pick(1000) + pick(8) / 8;
    const visitor = plan.count && pick(2) ? pick(plan.count) : null;
    const camera = { x: 20 + pick(20), y: 30 + pick(20), zoom: 0.5 + pick(3) / 4 };
    const side = pick(4);
    const photo = snapshotOf({ park, plan, t, camera, guests: [], visitor, side }, `photo-${seed}`);
    const then = seen(park, plan, t);
    if (park.state.theme && park.state.theme !== 'plain') themed++;
    weathers.add(park.state.kind);

    change(park, pick, 0);
    change(park, pick, 0);
    // Through the save, as after the game was shut.
    saveStore({ ...loadStore(), islands: [{ park: packPark(park.state), album: [photo] }] });
    const kept = loadStore().islands[0].album[0];
    const moment = momentOf(kept);
    assert.ok(moment, `seed ${seed}: the park of the photo can be read`);
    assert.ok(Math.abs(moment.t - t) < 0.001, `seed ${seed}: the same tick`);
    assert.deepEqual(kept.camera, camera);
    assert.equal(kept.visitor, visitor ?? undefined);
    assert.equal(kept.side, side || undefined, 'the side that it was taken from; from the front nothing is written');
    const again = dayOf(moment.input);
    assert.deepEqual(seen(moment.park, again, moment.t), then, `seed ${seed}`);
    assert.ok(photo.mark, `seed ${seed}: the photo has its mark`);
    assert.equal(snapshotOf({ park: moment.park, plan: again, t: moment.t, camera, guests: [], visitor }, kept.id).mark, photo.mark);
  }
  // Or the test would not measure what it says.
  assert.ok(themed > 5, `${themed} with a theme`);
  assert.equal(weathers.size, 3);
});

test('a park that this version cannot read keeps only its picture', () => {
  assert.equal(momentOf(/** @type {any} */ ({ park: 'nonsense', t: 100 })), null);
  assert.equal(readPark('nonsense'), null);
});

test('coming back from a photo changes nothing of today', async () => {
  const game = openGame();
  await game.open();
  await game.putRide();
  game.hooks.ui.onSun(400, 'end');
  game.hooks.ui.onPhoto();
  await settle();
  const [photo] = game.state.save.islands[0].album;

  // Another day in another way: more in the park, and the sun elsewhere.
  await game.putRide(34, 40);
  game.hooks.ui.onSun(600, 'end');
  await settle();
  const before = () => {
    game.game.draw(0);
    const [t, camera] = game.last('view', 'draw');
    // The buttons as they would be drawn now.
    game.hooks.ui.onFollow(null);
    return { save: JSON.stringify(game.state.save.islands), t, camera: JSON.stringify(camera), buttons: game.last('ui', 'buttons')[0] };
  };
  const today = before();

  game.hooks.ui.onAlbum();
  await settle();
  game.hooks.album.onShow(photo.id);
  await settle();
  // While there a finger can only move the view and the way home: nothing is put down.
  game.run(3);
  game.hooks.fingers.onPlace(36, 40);
  game.hooks.fingers.onTap(36, 40);
  game.hooks.fingers.onPan(50, 20);
  game.hooks.fingers.onZoom(1.5, 0, 0);
  game.run(1);
  await settle();
  assert.equal(game.last('view', 'setPark')[0].state.rides.length, 1, 'the park of then is shown');

  game.hooks.album.onBack();
  await settle();
  assert.deepEqual(before(), today);
  assert.equal(game.last('view', 'setPark')[0].state.rides.length, 2);
  assert.equal(game.last('album', 'past')[0], null);
});

test('a day that comes out otherwise keeps its picture and says so', async () => {
  const game = openGame();
  await game.open();
  await game.putRide();
  game.hooks.ui.onSun(400, 'end');
  game.hooks.ui.onPhoto();
  await settle();
  const [photo] = game.state.save.islands[0].album;
  assert.ok(photo.mark);
  // As after a change of the rules of the day: the same park gives another day than the one that was marked.
  photo.mark = 'another';
  game.hooks.ui.onAlbum();
  await settle();
  game.hooks.album.onShow(photo.id);
  await settle();
  assert.equal(game.last('album', 'past')[0].changed, true);
  game.hooks.album.onBack();
});
