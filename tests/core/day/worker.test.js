import test from 'node:test';
import assert from 'node:assert/strict';
import { createDayMaker } from '../../../src/worker/index.js';
import { serveDays } from '../../../src/worker/serve.js';
import { makePark } from '../../../tools/clip/parks.mjs';

const park = (rides) => makePark({ rides, things: { icecream: 1 }, day: 1 });

/** A worker that lives in this process, with the same code inside. Answers go through a structured clone. */
function pretend(log) {
  const made = {
    onmessage: null,
    onerror: null,
    terminate: () => log.push('terminated'),
    postMessage(question) {
      log.push(question.id);
      hear(structuredClone(question));
    },
  };
  const hear = serveDays((message, give) => made.onmessage({ data: structuredClone(message, { transfer: give }) }), (next) => setImmediate(next));
  return made;
}

for (const [name, spawn] of [['without a worker', async () => null], ['with a worker', async () => pretend([])]]) {
  test(`${name}: a newer question ends the older one`, async () => {
    const maker = createDayMaker({ spawn });
    let first = 'waiting';
    maker.ask(park(2)).then(() => { first = 'answered'; });
    assert.equal(maker.busy, true);
    const plan = await maker.ask(park(3));
    assert.equal(plan.input.rides.length, 3);
    assert.ok(plan.count > 10);
    assert.equal(maker.busy, false);
    assert.equal(first, 'waiting');
    maker.dispose();
  });
}

test('a worker that dies leaves the work to the page', async () => {
  const made = { terminate: () => {}, postMessage: () => setImmediate(() => made.onerror()), onerror: null, onmessage: null };
  const maker = createDayMaker({ spawn: async () => made });
  const plan = await maker.ask(park(2));
  assert.equal(plan.input.rides.length, 2);
});
