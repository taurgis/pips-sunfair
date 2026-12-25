/** @file How long a child waits for a coaster: what is worked out after the finger let go gets more of each picture. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSteps } from '../../src/app/building-lines.js';
import { createCoasterLine } from '../../src/app/coaster-line.js';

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

test('another place for a line that does not fit is not worked out at the pace of a finger that still draws', () => {
  assert.ok(pictures(undefined) >= 50, 'under the finger: a few ms of each picture');
  assert.ok(pictures(1000) <= 8, 'after letting go: most of each picture');
});

/** What Pip has said when a line came back without room, `ms` after the finger let go. */
function said(t, ms) {
  let time = 1000;
  t.mock.method(performance, 'now', () => time);
  const words = [];
  const asked = [];
  const nothing = () => {};
  const desk = /** @type {any} */ ({
    park: { state: { rides: [] } }, view: { ghost: nothing }, say: (event, why) => words.push(why),
    painter: { toScreen: () => [0, 0], toTile: () => [0, 0] },
  });
  const steps = /** @type {any} */ ({
    finish(what, tell) {
      time += ms;
      tell({ ok: false, why: 'no-room' });
    },
    want: (what, tell) => asked.push(tell),
    stop: nothing,
  });
  const line = createCoasterLine(desk, { steps, ask: () => false, pause: nothing, resume: nothing, dark: nothing, close: nothing, on: () => true });
  line.stroke([[10, 10], [14, 10], [14, 14], [10, 14], [10, 10]], true);
  assert.equal(asked.length, 1, 'another place is looked for');
  return words;
}

test('a child who has waited for it hears at once that there is no room, while another place is looked for', (t) => {
  assert.deepEqual(said(t, 2000), ['no-room']);
});

test('where the answer is there at once, Pip speaks only of what is offered', (t) => {
  assert.deepEqual(said(t, 100), []);
});
