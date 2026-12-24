import test from 'node:test';
import assert from 'node:assert/strict';
import { planDay } from '../../../src/core/day/index.js';
import { GUESTS, ORDER, guestIn } from '../../../src/core/wishes/index.js';
import { partOnly } from '../../helpers/part.mjs';
import { byItself, childPark, grant } from './parks.js';

/** Twenty parks as a child might have them; only a few when nothing of the day changed. */
const PARKS = Array.from({ length: partOnly(import.meta.url) ? 3 : 20 }, (_, seed) => childPark(seed));

for (const name of ORDER) {
  GUESTS[name].wishes.forEach((id, wish) => {
    test(`the ${name}'s wish "${id}" comes true within ten changes in every park, and seldom by itself`, () => {
      let alone = 0;
      for (const [seed, park] of PARKS.entries()) {
        if (byItself(park, name, wish)) alone++;
        const changes = grant(park, name, wish);
        assert.ok(changes !== null && changes <= 10, `park ${seed}: ${changes === null ? 'not granted' : `${changes} changes`}`);
      }
      assert.ok(alone <= PARKS.length / 3, `${alone} of ${PARKS.length} by itself`);
    });
  });
}

test('the three stay until evening and each has a place of its own at the gate', () => {
  for (const [seed, park] of PARKS.entries()) {
    const plan = planDay({ ...park, guests: ORDER.map((name, i) => `${name}-${(seed + i) % 3}`) }).result();
    const spots = new Set();
    for (const name of ORDER) {
      const n = guestIn(plan, name);
      const legs = plan.visitor(n).legs;
      assert.equal(legs[1].kind, 'wave', `${name} waves in park ${seed}`);
      const at = plan.where(n, 1, /** @type {any} */ ({}));
      spots.add(`${at.x},${at.y}`);
    }
    assert.equal(spots.size, ORDER.length, `park ${seed}`);
  }
});
