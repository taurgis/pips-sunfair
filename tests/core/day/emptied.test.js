import test from 'node:test';
import assert from 'node:assert/strict';
import { planDay } from '../../../src/core/day/index.js';
import { measure } from '../../../tools/clip/measure.mjs';
import { makePark } from '../../../tools/clip/parks.mjs';

const THINGS = { icecream: 14, drinks: 14, toilet: 8, bin: 14, bench: 6 };

/** A full park in which everything goes at tick t and the same is put down on its own ground. */
function renewed(t) {
  const park = makePark({ rides: 24, things: THINGS, day: 8 });
  let id = 1000;
  for (const list of /** @type {any[][]} */ ([park.rides, park.things])) {
    for (const stay of [...list]) {
      stay.until = t;
      list.push({ ...stay, id: id++, opens: t, until: undefined });
    }
  }
  return park;
}

test('what is put where something went stands there when the last one is out', () => {
  /* At 671 somebody on the way to a stall that has gone finds no other way, and takes their place back. */
  for (const t of [671, 906]) {
    const { inside, near, step, examples } = measure(planDay(renewed(t)).result(), t);
    assert.deepEqual({ inside, near, step }, { inside: 0, near: 0, step: 0 }, `${t}: ${examples[0]}`);
  }
});
