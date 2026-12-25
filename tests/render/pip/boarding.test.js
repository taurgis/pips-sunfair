import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBoarding } from '../../../src/render/pip/boarding.js';
import { COUNTS } from '../../../src/render/pip/frames.js';
import { pipWay } from '../../../src/app/along-ahead.js';

const behind = { x: 2, y: 3, h: 1.5 };
const beside = { x: 3.4, y: 3, h: 1.5 };
const seat = { x: 4.2, y: 2.5, h: 1.6 };

test('Pip walks along the platform, hops in and then sits', () => {
  const boarding = createBoarding(pipWay({ home: true, seat, beside, behind }).legs);
  let spot = boarding.at(100);
  assert.deepEqual([spot.x, spot.y, spot.kind, spot.way], [behind.x, behind.y, 'walk', 0]);
  assert.ok(boarding.onWay);
  let high = 0;
  for (let s = 100; s < 101.6; s += 0.05) high = Math.max(high, boarding.at(s).h);
  assert.ok(high > seat.h + 0.2, 'he hops over the side of the car');
  spot = boarding.at(101.7);
  assert.deepEqual([spot.x, spot.y, spot.h, spot.kind, boarding.onWay], [seat.x, seat.y, seat.h, 'sit', false]);
});

test('while he waits he blinks and lifts a paw, never for long', () => {
  const boarding = createBoarding(pipWay({ home: true, seat, beside, behind }).legs);
  boarding.at(0);
  const seen = { sit: 0, blink: 0, wave: 0 };
  for (let s = 2; s < 18; s += 0.05) {
    const spot = boarding.at(s);
    seen[spot.kind] += 1;
    assert.ok(spot.n < COUNTS[spot.kind]);
  }
  assert.ok(seen.blink > 0 && seen.wave > 0, 'he moves');
  assert.ok(seen.wave < seen.sit / 4, 'the paw goes up now and then only');
});

test('while the car is away he waits on the platform', () => {
  const boarding = createBoarding(pipWay({ home: false, seat, beside, behind }).legs);
  boarding.at(0);
  const spot = boarding.at(5);
  assert.deepEqual([spot.x, spot.y, spot.h], [beside.x, beside.y, beside.h]);
});
