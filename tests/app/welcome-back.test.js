/**
 * Coming back softly (docs/lasting.md section 2, package D2): a clock ten days ahead, in the middle of a day, with an
 * album that is empty or full. Pip's line is right, asks nothing and says nothing of time; a tap puts it away; and the
 * hands that show the gestures come back once.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { doing } from '../../src/app/coach-back.js';
import { askAgain } from '../../src/app/coach-again.js';
import { newState } from '../../src/core/park/index.js';
import { sanitize } from '../../src/platform/save-shape.js';
import { daysSince, localDay } from '../../src/shared/play-time.js';
import words from '../../src/ui/play/coach-words.js';
import { openGame, settle } from './fake-game.js';

/** @param {number} days @returns {string} the day so many before today */
const ago = (days) => localDay(new Date(Date.now() - days * 86_400_000));

/** A park with a ride, left in the middle of the day `days` ago. */
async function leftFor(days, { photo = false } = {}) {
  const park = openGame();
  await park.open();
  await park.putRide();
  park.hooks.ui.onSun(500, 'start');
  park.hooks.ui.onSun(500, 'end');
  await settle();
  if (photo) park.hooks.ui.onPhoto();
  await settle();
  park.game.close();
  park.state.island(0, { played: ago(days) });
  park.calls.ui.length = 0;
  await park.open();
  park.run(1);
  await settle();
  return park;
}

const said = (park) => park.calls.ui.filter(([name, line]) => name === 'say' && line).map(([, line]) => line.key);
const help = (park) => park.state.save.islands[0].help;

for (const photo of [false, true]) {
  test(`ten days later, in the middle of a day, the album ${photo ? 'full' : 'empty'}: one line about what they did`, async () => {
    const park = await leftFor(10, { photo });
    assert.equal(park.game.peek().t, 500, 'the day is as it was left');
    assert.deepEqual(said(park), ['coach.pause']);
    assert.equal(help(park)['again-place'], 1);
    // The sun waits under the welcome, and the line stays until a tap.
    park.run(30);
    assert.equal(park.game.peek().t, 500);
    assert.equal(park.last('ui', 'say')[0].key, 'coach.pause');

    park.browser.window.dispatch('pointerdown', { target: { id: 'scene' } });
    assert.equal(park.last('ui', 'say')[0], null, 'a tap puts it away');
    park.run(2);
    assert.ok(park.game.peek().t > 500, 'and the day goes on');
  });
}

test('a day or six later nothing welcomes, and the second visit of a day does not either', async () => {
  // Who has one ride and has not found the arrows yet may hear of them; that is a lesson, no welcome.
  const welcomes = (park) => said(park).filter((key) => key !== 'coach.faster');
  for (const days of [0, 1, 6]) assert.deepEqual(welcomes(await leftFor(days)), [], `${days} days`);
  const park = await leftFor(30);
  park.game.close();
  park.calls.ui.length = 0;
  await park.open();
  park.run(1);
  assert.deepEqual(welcomes(park), []);
  assert.equal(park.state.save.islands[0].played, localDay());
});

test('a save from before islands kept their day has the last day that was played at all', async () => {
  const park = openGame();
  await park.open();
  await park.putRide();
  park.game.close();
  park.state.island(0, { played: undefined });
  park.state.change({ playToday: { day: ago(12), seconds: 60, bonus: 0, days: 1, sinceBreak: 1 } });
  park.calls.ui.length = 0;
  await park.open();
  park.run(1);
  assert.deepEqual(said(park), ['coach.pause']);
});

test('no line of the welcome asks anything or says anything of time', () => {
  for (const language of ['nl', 'en']) {
    for (const key of ['pause', 'rails']) {
      const line = words[language][key];
      assert.doesNotMatch(line, /\?/, line);
      assert.doesNotMatch(line, /\b(dagen|dag|week|lang|geleden|terug|eindelijk|days?|weeks?|long|ago|back|again|finally|miss)/i, line);
    }
  }
});

test('the line is about rails when the last thing put down was a coaster or a train', () => {
  const state = newState();
  assert.equal(doing(state), 'pause');
  state.rides.push({ id: 1, kind: 'carousel', x: 1, y: 1, gate: 1, out: 2, opens: 0, since: 1 });
  state.rides.push({ id: 2, kind: 'coaster', x: 9, y: 9, gate: 3, out: 4, opens: 0, since: 2 });
  assert.equal(doing(state), 'rails');
  state.things.push({ id: 3, kind: 'tree', tile: 5, opens: 0, since: 3 });
  assert.equal(doing(state), 'pause');
});

test('a hand comes back only for what the child knew, and once', async () => {
  assert.deepEqual(Object.keys(askAgain(() => false)), ['again-place']);
  assert.equal(Object.keys(askAgain(() => true)).length, 7);

  const park = await leftFor(10);
  park.browser.window.dispatch('pointerdown', { target: { id: 'scene' } });
  // It puts something down by itself: that hand is not needed any more.
  await park.putRide(34, 40);
  park.run(1);
  assert.equal(help(park)['again-place'], 9);
});

test('the day of the last visit is kept and survives an old or a broken value', () => {
  const island = (played) => sanitize({ islands: [{ park: 'x', played }] }).islands[0].played;
  assert.equal(island('2026-12-25'), '2026-12-25');
  assert.equal(island('yesterday'), undefined);
  assert.equal(island(5), undefined);
  assert.equal(daysSince('2026-12-20', new Date(2026, 11, 27, 12)), 7);
  assert.equal(daysSince('2027-01-01', new Date(2026, 11, 27, 12)), -5);
  assert.ok(Number.isNaN(daysSince('', new Date())));
});
