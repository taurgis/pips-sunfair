/** @file The day with a train in it: nobody touches anybody or the train, nobody is left aboard, and what was stays. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { planDay } from '../../../src/core/day/index.js';
import { changedBefore, measure } from '../../../tools/clip/measure.mjs';
import { trainPark } from '../../../tools/train/parks.mjs';
import { partOnly } from '../../helpers/part.mjs';

const plan = (input) => planDay(input).result();

/** How often the train is taken, and who is still on it or beside it when the day is over. */
function rides(day) {
  let taken = 0;
  let left = 0;
  for (let n = 0; n < day.count; n++) {
    const { legs } = day.visitor(n);
    taken += legs.filter((leg) => leg.kind === 'train').length;
    const last = legs.at(-1);
    if (last && (last.kind === 'train' || last.kind === 'platform')) left++;
  }
  return { taken, left };
}

/* A train in the morning, one in the middle of the day that is taken away, and one that is laid anew. */
const SEEDS = partOnly(import.meta.url) ? [4, 3] : [4, 3, 8, 10, 16, 54];

test('a day with a train holds every rule, at every moment a train comes, goes or changes', () => {
  let taken = 0;
  for (const seed of SEEDS) {
    const days = trainPark(seed);
    let before = null;
    for (const { at, input } of days) {
      const day = plan(input);
      if (before) assert.equal(changedBefore(before, day, at), 0, `park ${seed}: nothing before ${at}`);
      const found = measure(day);
      assert.deepEqual(found.examples, [], `park ${seed} from ${at}`);
      const ridden = rides(day);
      assert.equal(ridden.left, 0, `park ${seed} from ${at}: nobody is left on a train`);
      taken += ridden.taken;
      for (const train of input.trains ?? []) {
        const run = day.train(train.id);
        if (run && train.until === undefined) assert.equal(run.to, 1200);
        else if (run) assert.ok(run.to >= train.until, `park ${seed}: it drives until the last one is off`);
      }
      before = day;
    }
  }
  assert.ok(taken > 10, `the train is taken: ${taken}`);
});

test('the same park with a train gives the same day', () => {
  const { input } = trainPark(3)[1];
  assert.deepEqual(plan(input).packed, plan(input).packed);
});
