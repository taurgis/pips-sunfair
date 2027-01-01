/** @file How long a child waits for a coaster: what is worked out after the finger let go gets more of each picture. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSteps } from '../../src/app/building-lines.js';

/** The pictures that one question takes, of 200 steps of a millisecond each. */
function pictures(since) {
  let time = 1000;
  const frames = [];
  const park = {
    *trying() {
      for (let i = 0; i < 200; i++) {
        time += 1;
        yield;
      }
      return { ok: true };
    },
  };
  const steps = createSteps(/** @type {any} */ ({ park }), { frame: (call) => frames.push(call), now: () => time });
  let told = false;
  steps.want(/** @type {any} */ ('line'), () => { told = true; }, undefined, since);
  let count = 0;
  for (; frames.length; count++) frames.shift()();
  assert.ok(told);
  return count;
}

test('what a child waits for is not worked out at the pace of a finger that still draws', () => {
  assert.ok(pictures(undefined) >= 50, 'under the finger: a few ms of each picture');
  assert.ok(pictures(1000) <= 8, 'after letting go: most of each picture');
});
