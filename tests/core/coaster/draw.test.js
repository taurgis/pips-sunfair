// The stroke of a finger becomes a coaster, in one go or in small steps: the ghost under the finger is the track
// that letting go lays.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSteps } from '../../../src/app/building-lines.js';
import { createPark, newState } from '../../../src/core/park/index.js';
import { SHAPES } from './shapes.mjs';

const parkWithCart = () => {
  const state = newState();
  state.known.push('coaster');
  state.cart = 40;
  return createPark(state);
};

test('what is shown under the finger is what letting go lays', () => {
  const park = parkWithCart();
  const what = { do: /** @type {const} */ ('track'), line: SHAPES.heart(30, 40) };
  const work = park.trying(what);
  let steps = 0;
  let got = work.next();
  while (!got.done) {
    steps++;
    got = work.next();
  }
  assert.ok(steps > 10, `worked out in ${steps} steps`);
  const shown = /** @type {any} */ (got.value);
  assert.equal(shown.ok, true);
  assert.equal(park.state.rides.filter((ride) => ride.track).length, 0, 'asking lays nothing');
  assert.equal(park.ask(what, 0).ok, true);
  const laid = park.state.rides.find((ride) => ride.track);
  assert.deepEqual(laid.track.points, shown.coaster.data.points);
});

test('letting go goes on with what was worked out for that line, with more of each picture', () => {
  let started = 0;
  let time = 0;
  const frames = [];
  const park = {
    *trying(what) {
      started++;
      for (let i = 0; i < 40; i++) {
        time += 2;
        yield;
      }
      return { ok: true, what };
    },
  };
  const steps = createSteps(/** @type {any} */ ({ park }), { frame: (call) => frames.push(call), now: () => time });
  const told = [];
  steps.want({ do: 'track', line: [[1, 2]] }, () => told.push('under the finger'));
  frames.shift()();
  steps.finish({ do: 'track', line: [[1, 2]] }, () => told.push('let go'));
  let pictures = 0;
  while (frames.length) {
    const before = time;
    frames.shift()();
    // The finger is off the glass: a picture may give more of itself, and stays far under 50 ms at twelve times slower.
    assert.ok(time - before <= 28, 'no picture loses more than its slice');
    pictures++;
  }
  assert.equal(started, 1);
  assert.deepEqual(told, ['let go']);
  assert.ok(pictures <= 3, `${pictures} pictures`);
});

test('a child that has waited half a second gets more of each picture, and its coaster sooner', () => {
  let time = 0;
  const frames = [];
  const park = {
    trying: function* () {
      for (let k = 0; k < 3000; k++) {
        time += 1;
        yield;
      }
      return { ok: true };
    },
  };
  const steps = createSteps(/** @type {any} */ ({ park }), { frame: (call) => frames.push(call), now: () => time });
  steps.finish({ do: 'track', line: [[1, 2]] }, () => {});
  const taken = [];
  while (frames.length) {
    const before = time;
    frames.shift()();
    taken.push({ at: before, ms: time - before });
  }
  assert.ok(taken.every(({ at, ms }) => ms <= (at > 500 ? 70 : 28)), 'a picture is short at first, and never long');
  assert.ok(taken.some(({ ms }) => ms === 70), 'later it gives more');
});
