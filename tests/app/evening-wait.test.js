/** The evening is counted from the day of the park as it is now, also when working it out takes a while (app/evening.js). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readPark } from '../../src/core/park/index.js';
import { planDay } from '../../src/core/day/index.js';
import { DAY_TICKS } from '../../src/shared/clock.js';
import { openGame, settle } from './fake-game.js';

/** A park with one ride and its day, then a second ride whose day is not worked out yet. */
async function building() {
  const park = openGame();
  await park.open();
  await park.putRide();
  park.dayMaker.later = true;
  await park.putRide(40, 52);
  assert.equal(park.game.peek().rides, 2);
  return park;
}

const cards = (park) => park.calls.ui.filter(([name, card]) => name === 'evening' && card).map(([, card]) => card);
const counted = (park) => readPark(park.state.save.islands[0].park).counted;
const toEvening = (park) => park.hooks.ui.onSun(DAY_TICKS, 'end');

test('to the evening before the new day is there: the card waits and counts the new one', async () => {
  const park = await building();
  toEvening(park);
  park.run(3);
  assert.deepEqual(cards(park), [], 'the day of before the second ride is not counted');
  assert.equal(counted(park), 0);

  const newest = park.questions.at(-1);
  newest.answer();
  await settle();
  park.run(3);

  const score = planDay(newest.input).result().score();
  assert.equal(cards(park).length, 1);
  assert.equal(cards(park)[0].visitors, score.visitors);
  assert.equal(cards(park)[0].happy, score.happy);
  assert.equal(counted(park), score.hearts);
});

test('the sun that is turned back while the evening waits: no card comes afterwards', async () => {
  const park = await building();
  toEvening(park);
  park.run(3);
  park.hooks.ui.onSun(600, 'end');
  park.questions.at(-1).answer();
  await settle();
  park.run(3);

  assert.deepEqual(cards(park), []);
});

test('a day that changes under the card counts again, without a second chime', async () => {
  const park = openGame();
  await park.open();
  await park.putRide();
  toEvening(park);
  park.run(3);
  const [first] = cards(park);
  const chimes = park.sounds().filter((name) => name === 'evening').length;
  // Forward and back again is not on the card: a key still does it.
  park.hooks.ui.onStep('undo');
  await settle();
  park.run(1);

  assert.ok(cards(park).at(-1).visitors < first.visitors, 'the ride is gone');
  assert.equal(park.sounds().filter((name) => name === 'evening').length, chimes);
});

test('a day that cannot be worked out does not hold the evening up for ever', async (context) => {
  // The failure is reported: it is thrown in a turn of its own.
  context.mock.method(globalThis, 'setTimeout', (run) => {
    try {
      run();
    } catch (error) {
      assert.equal(error.message, 'no day');
    }
  });
  const park = await building();
  toEvening(park);
  park.questions.at(-1).fail(new Error('no day'));
  await settle();
  park.run(3);

  assert.equal(cards(park).length, 1);
});
