/**
 * A ready-made park as a day (package TP1): nobody through anybody or anything, as it comes and after a hundred
 * changes a child might make, and the same day again from the same text.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { START } from '../../src/app/beginnings/index.js';
import { planDay } from '../../src/core/day/index.js';
import { createPark, everything, packPark, readPark } from '../../src/core/park/index.js';
import { BEGINNINGS } from '../../src/shared/beginnings.js';
import { RIDES } from '../../src/shared/catalog/index.js';
import { measure } from '../../tools/clip/measure.mjs';

/** The same numbers on every run. */
function dice(seed) {
  let state = seed >>> 0 || 1;
  return (sides) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return (state >>> 8) % sides;
  };
}

const parkOf = (name) => createPark(everything(readPark(START[name].park)));
const dayOf = (park) => planDay(park.dayInput()).result();
const clean = (plan, what) => {
  const found = measure(plan);
  assert.deepEqual([found.near, found.inside, found.step, found.line], [0, 0, 0, 0], `${what}: ${found.examples[0]}`);
};

/** One thing a child might do: move, take away or put down somewhere in the fair. Whether it was done. */
function change(park, roll) {
  const { rides, things } = park.state;
  const live = things.filter((thing) => thing.until === undefined);
  const movable = rides.filter((ride) => ride.until === undefined && !RIDES[ride.kind].giant);
  const what = roll(10);
  const [x, y] = [15 + roll(34), 30 + roll(32)];
  if (what < 3) return park.ask({ do: 'move', id: live[roll(live.length)].id, x, y }, 0).ok;
  if (what < 4) return movable.length > 0 && park.ask({ do: 'move', id: movable[roll(movable.length)].id, x, y }, 0).ok;
  if (what < 6) return park.ask({ do: 'remove', id: live[roll(live.length)].id }, 0).ok;
  if (what < 7) return movable.length > 0 && park.ask({ do: 'remove', id: movable[roll(movable.length)].id }, 0).ok;
  if (what < 9) {
    const kinds = /** @type {const} */ (['icecream', 'drinks', 'toilet', 'bench', 'bin', 'lamp', 'tree', 'bush', 'flag']);
    return park.ask({ do: 'thing', kind: kinds[roll(kinds.length)], x, y }, 0).ok;
  }
  const kinds = /** @type {const} */ (['carousel', 'teacups', 'swan-pond', 'sunflower-wheel', 'giraffe-slide']);
  return park.ask({ do: 'ride', kind: kinds[roll(kinds.length)], x, y }, 0).ok;
}

test('each ready-made park is in order as it comes, and gives the same day from the same text', () => {
  for (const name of BEGINNINGS) {
    const plan = dayOf(parkOf(name));
    assert.ok(plan.count > 20, `${name}: ${plan.count} visitors`);
    clean(plan, name);
    const again = dayOf(createPark(everything(readPark(packPark(parkOf(name).state)))));
    assert.equal(again.count, plan.count);
    for (const tick of [200, 600, 1000]) {
      const at = (day) => Array.from({ length: day.count }, (_, n) => {
        const out = {};
        return day.where(n, tick, out) ? [out.x, out.y] : null;
      });
      assert.deepEqual(at(again), at(plan));
    }
  }
});

test('after a hundred random changes a ready-made park is still in order', () => {
  for (const name of BEGINNINGS) {
    const park = parkOf(name);
    const roll = dice(2026);
    let done = 0;
    for (let tries = 0; done < 100 && tries < 2000; tries++) {
      if (!change(park, roll)) continue;
      done += 1;
      if (done % 20 === 0) clean(dayOf(park), `${name} after ${done} changes`);
    }
    assert.equal(done, 100);
  }
});
