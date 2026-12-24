import test from 'node:test';
import assert from 'node:assert/strict';
import { changedBefore, measure } from '../../../tools/clip/measure.mjs';
import { makePark } from '../../../tools/clip/parks.mjs';
import { planDay } from '../../../src/core/day/index.js';
import { DUCK_DAY, FAMILY, GROWN, findRoute } from '../../../src/core/day/passers.js';
import { worldOf } from '../../../src/core/world/index.js';
import { N } from '../../../src/shared/iso.js';

/** On day 11 the ducks have their turn. */
const make = (seed, day = 11) => makePark({ rides: 3 + seed, things: { icecream: 2, drinks: 1, bench: 4, pond: 6, bin: 2 }, seed, day });
const at = (plan) => {
  const out = /** @type {any} */ ({});
  const seen = [];
  for (let t = 0; t <= 1200; t += 3) for (let n = 0; n < (plan.passers ?? 0); n++) seen.push(plan.passerAt?.(n, t, out) ? [out.x, out.y] : null);
  return seen;
};
const paved = (input) => {
  const paths = new Set(input.paths.map(([tile]) => tile));
  return (tile) => paths.has(tile) || Boolean(worldOf('home').road[tile]);
};

test('a duck and her young walk in the day, and nobody passes through anybody', () => {
  for (const seed of [0, 1, 4]) {
    const plan = planDay(make(seed)).result();
    assert.equal(plan.passers, FAMILY);
    const found = measure(plan);
    assert.deepEqual([found.near, found.inside, found.step, found.line], [0, 0, 0, 0], found.examples.join('\n'));
  }
});

test('where no path can be crossed, they go their round over the grass', () => {
  const input = make(2);
  const route = findRoute({ world: worldOf('home'), park: input, open: input.open, paved: paved(input) }, 0);
  assert.equal(route?.grass, true);
  const found = measure(planDay(input).result());
  assert.deepEqual([found.near, found.inside, found.step, found.line], [0, 0, 0, 0], found.examples.join('\n'));
});

test('the same park gives the same ducks', () => {
  assert.deepEqual(at(planDay(make(1)).result()), at(planDay(make(1)).result()));
});

test('they are not there on the first days, and only on their turn while the park is young', () => {
  assert.equal(planDay(make(1, DUCK_DAY - 2)).result().passers ?? 0, 0);
  assert.equal(planDay(make(1, 12)).result().passers ?? 0, 0);
  assert.equal(planDay(make(1, GROWN + 1)).result().passers, FAMILY);
});

test('what comes later in the day changes nothing that was before it', () => {
  const input = make(1);
  const before = planDay(input).result();
  const out = /** @type {any} */ ({});
  before.passerAt?.(0, 300, out);
  /* A tree where the mother duck is, put down at tick 600. */
  const tile = Math.floor(out.y) * N + Math.floor(out.x);
  const later = { ...input, things: [...input.things, { id: 999, kind: 'tree', tile, opens: 600 }] };
  const after = planDay(later).result();
  assert.equal(changedBefore(before, after, 600), 0);
  /* And it does change something afterwards: the test would else say nothing. */
  assert.notEqual(changedBefore(before, after, 900), 0);
});
