/** The two measurements of the day (nobody through anybody or anything, what was stays), with the three in the park. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { planDay } from '../../../src/core/day/index.js';
import { GUESTS, ORDER } from '../../../src/core/wishes/index.js';
import { changedBefore, measure } from '../../../tools/clip/measure.mjs';
import { throwPark } from '../../../tools/clip/thrown.mjs';
import { partOnly } from '../../helpers/part.mjs';
import { childPark, editor, GRANT } from './parks.js';

const part = partOnly(import.meta.url);
const today = (n) => ORDER.map((name, i) => `${name}-${(n + i) % 3}`);

/** The days one after the other, each from the tick at which it differs from the one before. */
function held(days, what) {
  let before = null;
  for (const { at, input } of days) {
    const plan = planDay(input).result();
    if (before) {
      const list = [];
      assert.equal(changedBefore(before, plan, at, list), 0, `${what}, changed at ${at}: ${list[0]}`);
    }
    const found = measure(plan, before ? at : 0);
    assert.deepEqual([found.near, found.inside, found.step, found.line], [0, 0, 0, 0], `${what}: ${found.examples[0]}`);
    before = plan;
  }
}

test('with the three in it, a thrown park stays in order and the past stays', () => {
  for (let seed = 0; seed < (part ? 1 : 6); seed++) {
    held(throwPark(seed).map(({ at, input }) => ({ at, input: { ...input, guests: today(seed) } })), `thrown ${seed}`);
  }
});

/** The park of the program, with everything it put down only there from tick `at` on. */
function later(park, edited, at) {
  const old = new Set([...park.rides, ...park.things].map((one) => one.id));
  const paths = new Set(park.paths.map(([tile]) => tile));
  const from = (one) => (old.has(one.id) ? one : { ...one, opens: at });
  /* The list keeps its order, as the park keeps it: what is taken away stays in it, with its last tick. */
  const kept = new Set(edited.rides.map((r) => r.id));
  return {
    ...edited,
    kind: park.kind,
    rides: [...park.rides.map((r) => (kept.has(r.id) ? r : { ...r, until: at })), ...edited.rides.filter((r) => !old.has(r.id)).map(from)],
    things: edited.things.map(from),
    paths: edited.paths.map(([tile, , to]) => [tile, paths.has(tile) ? 0 : at, to]),
  };
}

test('what is put down for a wish during the day changes nothing before it', () => {
  for (const name of ORDER) {
    for (let wish = 0; wish < GUESTS[name].wishes.length; wish++) {
      for (let seed = 0; seed < (part ? 1 : 3); seed++) {
        const park = { ...childPark(seed), guests: [`${name}-${wish}`] };
        const edit = editor(park);
        GRANT[name][wish](edit, 1);
        const at = 150 + ((seed * 311 + wish * 137) % 800);
        held([{ at: 0, input: park }, { at, input: later(park, edit.park, at) }], `${name}-${wish} in park ${seed}`);
      }
    }
  }
});
