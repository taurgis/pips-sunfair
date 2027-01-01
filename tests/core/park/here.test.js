/** A coaster asked for `here` comes where its line is, or answers with what it would look like there. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPark } from '../../../src/core/park/index.js';
import { newState } from '../../../src/core/park/state.js';

const ring = (cx, cy, r = 5) => Array.from({ length: 25 }, (_, i) => {
  const a = (i / 24) * Math.PI * 2;
  return /** @type {[number, number]} */ ([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
});
const track = (line) => ({ do: /** @type {const} */ ('track'), line, here: /** @type {const} */ (true) });
const middle = (all) => (Math.min(...all) + Math.max(...all)) / 2;

/** What the park says in the end, as it does under a finger. @param {any} park @param {any} what */
function tried(park, what) {
  const work = park.trying(what);
  for (;;) {
    const next = work.next();
    if (next.done) return next.value;
  }
}

test('a line with room near it gets its coaster there', () => {
  const park = createPark(newState('free'));
  const answer = tried(park, track(ring(32, 51, 4)));
  assert.equal(answer.ok, true);
  assert.ok(Math.hypot(middle([...answer.coaster.x]) - 32, middle([...answer.coaster.y]) - 51) <= 5);
});

test('a line with no room near it is not laid somewhere else, and comes back as it would look there', () => {
  const park = createPark(newState('free'));
  const line = ring(32, 39);
  const answer = tried(park, track(line));
  assert.deepEqual([answer.ok, answer.why], [false, 'no-room']);
  assert.ok(Math.hypot(middle([...answer.coaster.x]) - 32, middle([...answer.coaster.y]) - 39) <= 2, 'the rails are on the line');
  assert.deepEqual([answer.spot.x, answer.spot.y], [answer.coaster.station.x, answer.coaster.station.y]);
  assert.ok(answer.blocked.length > 0, 'what is in the way');
  // Laying it says the same: nothing comes across the island.
  assert.equal(park.ask(track(line), 0).ok, false);
  assert.equal(park.state.rides.some((ride) => ride.kind === 'coaster'), false);
});

test('a line that is carried some tiles further looks the same there, to the last number', () => {
  const park = createPark(newState('free'));
  const one = tried(park, track(ring(32, 39)));
  const other = tried(park, track(ring(32, 39).map(([x, y]) => [x - 8, y - 3])));
  assert.deepEqual([other.ok, other.coaster.n], [false, one.coaster.n]);
  assert.deepEqual([...other.coaster.x].map((x) => x + 8), [...one.coaster.x]);
  assert.deepEqual([...other.coaster.y].map((y) => y + 3), [...one.coaster.y]);
  assert.deepEqual([...other.coaster.h], [...one.coaster.h]);
});
