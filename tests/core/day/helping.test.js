/**
 * What makes helping show (docs/behaviour.md section 2): a large park draws fewer new visitors for each ride, a
 * stall serves faster, and a roof reaches further. The first day keeps the older numbers, which its story is made for.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { planDay } from '../../../src/core/day/index.js';
import { FIRST_DAY_SERVE, SERVE } from '../../../src/core/day/rules.js';
import { createCrowd } from '../../../src/core/day/who.js';
import { THINGS } from '../../../src/shared/catalog/index.js';
import { makePark } from '../../../tools/clip/parks.mjs';

const rides = (count, opens = 0) => Array.from({ length: count }, (_, i) => ({ id: i + 1, opens }));
const crowd = (day, list, island = 'home') => createCrowd(/** @type {any} */ ({ day, kind: 'plain', island, rides: list }));

test('after the twelfth ride each ride brings fewer, except on the first day and on the free island', () => {
  assert.equal(crowd(2, rides(12)).length, 212);
  assert.equal(crowd(2, rides(14)).length, 230);
  assert.equal(crowd(1, rides(14)).length, 246);
  assert.equal(crowd(2, rides(14), 'free').length, 246);
  /* A full park still has all it can hold. */
  assert.equal(crowd(2, rides(36)).length, 420);
});

test('a ride that is put down later brings as many as it would have in the morning, after those who were there', () => {
  for (const before of [2, 20]) {
    const morning = crowd(2, rides(before));
    const after = crowd(2, [...rides(before), { id: 99, opens: 300 }]);
    assert.equal(after.length, crowd(2, rides(before + 1)).length);
    assert.deepEqual(after.slice(0, morning.length), morning);
  }
});

test('a stall serves faster after the first day', () => {
  /* The shortest time between coming to a stall and leaving it: the walk to the counter and being served. */
  const shortest = (day) => {
    const plan = planDay(makePark({ rides: 5, things: { icecream: 3 }, day })).result();
    let least = Infinity;
    for (let n = 0; n < plan.count; n++) {
      for (const leg of plan.visitor(n).legs) if (leg.kind === 'stall') least = Math.min(least, leg.to - leg.from);
    }
    return least;
  };
  /* The way to the counter is a tick or so longer or shorter from one park to another. */
  assert.ok(shortest(1) >= FIRST_DAY_SERVE, `${shortest(1)} on the first day`);
  assert.ok(shortest(1) - shortest(8) >= FIRST_DAY_SERVE - SERVE - 1, `${shortest(1)} on the first day, ${shortest(8)} later`);
});

test('a shelter and a parasol reach no less far than a tree', () => {
  assert.ok(THINGS.shelter.reach > THINGS.tree.reach);
  assert.ok(THINGS.parasol.reach >= THINGS.tree.reach);
  assert.ok(THINGS.bandstand.reach > THINGS.parasol.reach);
});
