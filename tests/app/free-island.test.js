/**
 * The fullest parks of the free island (full-island.js), built by the park's rules: they can be saved and read back,
 * their day has 420 visitors, and in it nobody walks through anybody or anything.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { planDay } from '../../src/core/day/index.js';
import { packPark, readPark } from '../../src/core/park/index.js';
import { measure } from '../../tools/clip/measure.mjs';
import { partOnly } from '../helpers/part.mjs';
import { everyArea, version1 } from './full-island.js';

/** What a park may take in the save (docs/architecture.md section 6). */
const LONGEST = 6144;

function holds(park) {
  const { rides, things, trains } = park.state;
  const text = packPark(park.state);
  assert.ok(text.length <= LONGEST, `${text.length} characters`);
  const read = readPark(text);
  assert.deepEqual(
    [read.rides.length, read.things.length, read.trains.length], [rides.length, things.length, trains.length], 'read back whole',
  );
  const plan = planDay(park.dayInput()).result();
  assert.equal(plan.count, 420);
  const found = measure(plan);
  assert.deepEqual([found.near, found.inside, found.step, found.line], [0, 0, 0, 0], found.examples.join('; '));
}

test('40 rides, 3 trains, 400 things and 420 visitors: saved small, and nobody through anybody', () => {
  const park = everyArea();
  assert.equal(park.state.rides.length, 40);
  assert.equal(park.state.trains.length, 3);
  assert.equal(park.state.things.length, 400);
  holds(park);
});

/* Building it takes a while: `npm run quick` leaves it out when nothing that it is made of changed. */
const skip = partOnly(import.meta.url) && 'runs in npm run verify and on GitHub';

test('the fullest free island of version 1: more than thirty rides and three trains, all on meadow and garden', { skip }, () => {
  const park = version1();
  const { rides, things, trains } = park.state;
  assert.ok(rides.length >= 30, `${rides.length} rides`);
  assert.equal(trains.length, 3);
  assert.ok(things.length >= 200, `${things.length} things`);
  for (const kind of ['moonflower', 'sun-clock', 'coaster', 'elephant']) assert.ok(rides.some((ride) => ride.kind === kind), kind);
  holds(park);
});
