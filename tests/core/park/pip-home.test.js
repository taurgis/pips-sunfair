import test from 'node:test';
import assert from 'node:assert/strict';
import { createPark, newState, packPark, readPark } from '../../../src/core/park/index.js';
import { PIP_HOME, worldOf } from '../../../src/core/world/index.js';
import { planDay } from '../../../src/core/day/index.js';
import { xyOf } from '../../../src/shared/iso.js';

const [x, y] = xyOf(PIP_HOME);

test('nothing is put down where Pip waits, and nothing grows there', () => {
  for (const island of /** @type {const} */ (['home', 'free'])) assert.ok(!worldOf(island).wild.has(PIP_HOME), island);
  for (const what of [{ do: 'thing', kind: 'bin', x, y }, { do: 'thing', kind: 'icecream', x, y }, { do: 'ride', kind: 'carousel', x: x - 1, y: y - 1 }]) {
    const park = createPark(newState('free'));
    const answer = park.ask(/** @type {any} */ (what), 0);
    const { things, rides } = park.state;
    assert.ok(things.every((thing) => thing.tile !== PIP_HOME && thing.front !== PIP_HOME), JSON.stringify([what, answer]));
    for (const ride of rides) assert.ok(!(ride.x <= x && x < ride.x + 3 && ride.y <= y && y < ride.y + 4), JSON.stringify([what, ride]));
  }
});

test('a park saved with something there still opens, and Pip waits where he did before', () => {
  const morning = (state) => {
    const plan = planDay(createPark(state).dayInput()).result();
    const at = plan.pip(0, /** @type {any} */ ({}));
    return [at.x, at.y];
  };
  assert.deepEqual(morning(newState('free')), [x + 0.75, y + 0.25]);
  const old = newState('free');
  old.things.push({ id: 900, kind: 'bin', tile: PIP_HOME, opens: 0, since: 1 });
  const read = readPark(packPark(old));
  assert.ok(read.things.some((thing) => thing.tile === PIP_HOME), 'what was there stays');
  assert.deepEqual(morning(read), [30.75, 60.25]);
});
