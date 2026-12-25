/** The parks in which the measuring page measures the game (measure/game-parks.js) are still what the text says they are. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { COASTER_LINES, TRAIN_LINES, dayOf, fullPark, layingPark, quietPark } from '../../measure/game-parks.js';
import { planDay } from '../../src/core/day/index.js';

const visitors = (park) => planDay(dayOf(park)).result().count;
/** Lays the first of these strokes that the park takes, as the page does. */
const laid = (park, ask, lines) => lines.some((line) => park.ask({ do: ask, line }, 0).ok);

test('the first day is a quiet park', () => {
  const park = quietPark();
  assert.equal(park.state.rides.length, 2);
  assert.ok(visitors(park) < 100);
});

test('the full island is still read whole, with trains, many rides and things and about 420 visitors', () => {
  const park = fullPark();
  assert.ok(park.state.rides.length >= 25, `${park.state.rides.length} rides`);
  assert.ok(park.state.things.length >= 200, `${park.state.things.length} things`);
  assert.ok((park.state.trains?.length ?? 0) >= 1);
  assert.ok(visitors(park) >= 400, `${visitors(park)} visitors`);
  assert.ok(park.state.rides.some((ride) => ride.track), 'no coaster to get on');
});

test('a coaster and a train fit on the island on which they are laid', () => {
  const park = layingPark();
  assert.ok(laid(park, 'track', COASTER_LINES), 'no coaster fits');
  assert.ok(laid(park, 'train', TRAIN_LINES), 'no train fits');
});
