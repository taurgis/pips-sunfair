/**
 * @file The Moonflower keeps what she works out for a round of the day plan. What she answers from that must be what she
 * would answer without it: a copy of a round is a round that she has not seen yet.
 */
import assert from 'node:assert/strict';
import test from 'node:test';

import show from '../../../src/render/rides/moonflower.js';
import spec from '../../../src/shared/catalog/rides/moonflower.js';

const roundFrom = (from, seats) => ({ from, to: from + 2 * spec.seats + spec.round, seats: Int16Array.from(seats) });
/** A full round by day, one with empty seats in the evening, and one with a single rider. */
const ROUNDS = [roundFrom(300, [0, 1, 2, 3, 4, 5]), roundFrom(1000, [7, -1, 9, -1, 11, 12]), roundFrom(640, [-1, -1, 3, -1, -1, -1])];

/** All that the park asks her about a round at tick t, as numbers. */
function asked(round, t, calm) {
  const k = show.time(round, t);
  const riders = Array.from(round.seats, (who, n) => (who < 0 ? null : [...show.rider(n, round, t, 0, calm)]));
  const tune = show.tune(round, t);
  const parts = show.parts(k, 0, calm, t).map((p) => [p.model, p.frame, p.x, p.y, p.height, p.turn, p.pitch, p.roll]);
  return JSON.stringify({ k, riders, tune, parts });
}

test('she answers the same from what she kept as from a round that she sees for the first time', () => {
  for (const calm of [false, true]) {
    // One round after the other at each tick, as a park with rounds by day and by evening asks.
    for (let step = 0; step < 90; step += 7) {
      for (const round of ROUNDS) {
        const t = round.from - 3 + step;
        const kept = asked(round, t, calm);
        assert.equal(kept, asked(round, t, calm), `tick ${t}, asked again`);
        assert.equal(kept, asked({ ...round }, t, calm), `tick ${t}, a round not seen before`);
      }
    }
  }
});
