// The first days as a program plays them (tools/days/weeks.mjs, `npm run days -- weeks`), and the train for parks
// that were saved before it came. That two gifts never come on one morning is in tests/core/park/gifts.test.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createLessons } from '../../src/app/coach-lessons.js';
import { createPark, newState, packPark, readPark, trainsCome } from '../../src/core/park/index.js';
import { weeks } from '../../tools/days/weeks.mjs';

/** Four days of a child of this sort: the evening on which the garden opened. */
const opens = (who) => weeks(who, 4).find((row) => row.opened === 'garden')?.day;

test('the flower garden opens on the evening of day 2 for who helps, and by day 4 for every child', () => {
  assert.equal(opens('helps'), 2);
  for (const who of /** @type {const} */ (['builds', 'watches'])) assert.ok((opens(who) ?? 99) <= 4, who);
});

/** A round of rails on the meadow, as a finger draws it. */
const OVAL = Array.from({ length: 60 }, (_, i) => {
  const a = (i / 59) * Math.PI * 2.02;
  return /** @type {[number, number]} */ ([34 + Math.cos(a) * 8, 47 + Math.sin(a) * 11]);
});

/** The morning on which the park may first have a train, and that a train can be laid there then. */
function firstTrain(state) {
  const park = createPark(state);
  while (!trainsCome(park.state)) park.morning('plain');
  const { day } = park.state;
  const answer = park.ask({ do: 'train', line: OVAL }, 0);
  return { day, answer };
}

test('a park saved before day 8 gets the train on day 8', () => {
  // As a park of day 5 was saved: no letter for trains.
  const early = { ...newState('home'), day: 5 };
  const text = packPark(early);
  assert.ok(!('L' in JSON.parse(text)));
  const { day, answer } = firstTrain(readPark(text));
  assert.equal(day, 8);
  assert.ok(answer.ok, `${answer.ok === false ? answer.why : ''}`);
});

test('a park saved before there were trains has the train at once when it is old enough', () => {
  const file = fileURLToPath(new URL('saves/first-parks.json', import.meta.url));
  const park = JSON.parse(JSON.parse(readFileSync(file, 'utf8')).data.islands[0].park);
  delete park.L;
  const state = readPark(JSON.stringify(park));
  assert.ok(state.day >= 8 && !state.trains?.length);
  assert.ok(trainsCome(state));
  const { answer } = firstTrain(state);
  assert.notEqual(answer.ok === false && answer.why, 'clouds');
});

test('on the day of the train the hand does not go on to the ride along on the coaster', () => {
  const learnt = new Set(['track']);
  const state = { ...newState('home'), day: 8, known: ['coaster'], rides: [{ kind: 'coaster', track: {}, opens: 0 }] };
  const desk = { park: { state }, t: 100 };
  const know = {
    learnt: (name) => learnt.has(name), tab: () => null, rail: () => 'coaster', tapped: () => false,
    root: () => null, gestures: {}, first: {},
  };
  const lessons = createLessons(/** @type {any} */ (desk), /** @type {any} */ (know));
  assert.ok(trainsCome(state));
  assert.equal(lessons.now(8)?.id, 'train');
  learnt.add('train');
  assert.equal(lessons.now(8), null);
  state.day = 9;
  assert.equal(lessons.now(9)?.id, 'along');
  // The water lesson waits for it: one thing at a time.
  learnt.add('along');
  assert.equal(lessons.now(9)?.id, 'water');
});
