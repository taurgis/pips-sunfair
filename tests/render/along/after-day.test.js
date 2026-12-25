/**
 * A round that a child rides along in the evening may run on over the end of the day. Nothing that stays to the end of
 * the day may then go: the coaster vanished from under Pip.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lookPark } from '../../../src/app/look.js';
import { planDay } from '../../../src/core/day/index.js';
import { createRideDrawing } from '../../../src/render/park/rides.js';
import { DAY_TICKS, lasting } from '../../../src/shared/clock.js';
import { MODELS, fakePainter } from '../park/fake.js';

test('every ride that stands at the end of the day still stands long after it', () => {
  const park = lookPark();
  const plan = planDay(park.dayInput()).result();
  const painter = fakePainter();
  const rides = createRideDrawing(/** @type {any} */ (painter), /** @type {any} */ ({ of: (name) => MODELS.get(name) }));
  rides.show(park, plan);
  const at = (t) => {
    painter.clear();
    rides.put(t, false);
    return painter.puts.map((put) => put.model).sort();
  };
  const evening = at(DAY_TICKS - 1);
  assert.ok(evening.length >= park.state.rides.length, `${evening.length} drawn of ${park.state.rides.length} rides`);
  assert.deepEqual(at(DAY_TICKS + 1), evening);
  assert.deepEqual(at(DAY_TICKS + 300), evening);
});

test('what stays never goes, what was taken away goes when it was', () => {
  assert.equal(lasting(undefined), Infinity);
  assert.equal(lasting(DAY_TICKS), Infinity);
  assert.equal(lasting(640), 640);
});
