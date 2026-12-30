/** A finger means one place: the park looks there and nowhere else, and says what is in the way. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPark } from '../../../src/core/park/index.js';

const carousel = (x, y, more = {}) => ({ do: /** @type {const} */ ('ride'), kind: 'carousel', x, y, ...more });
const exact = /** @type {const} */ (true);

/** The first place near this point where it fits, as a park without `exact` finds it. */
const found = (park, x, y) => /** @type {any} */ (park.can(carousel(x, y))).lot;

test('an exact ask that does not fit is not put down beside, and tells which tiles are in the way', () => {
  const park = createPark();
  const lot = found(park, 29, 45);
  const [x, y] = [lot.x + lot.w / 2, lot.y + lot.h / 2];
  const first = park.ask(carousel(x, y, { exact }), 0);
  assert.equal(first.ok, true);
  assert.deepEqual(/** @type {any} */ (first).lot, lot);

  const again = /** @type {any} */ (park.can(carousel(x, y, { exact })));
  assert.equal(again.ok, false, 'without `exact` it would go beside it');
  assert.equal(/** @type {any} */ (park.can(carousel(x, y))).ok, true);
  assert.ok(Math.abs(again.spot.x + again.spot.w / 2 - x) <= 0.5 && Math.abs(again.spot.y + again.spot.h / 2 - y) <= 0.5, 'the finger\'s own place');
  assert.ok(again.blocked.length > 0);
  for (const [u, v] of again.blocked) assert.ok(u >= lot.x - 1 && u <= lot.x + lot.w && v >= lot.y - 1 && v <= lot.y + lot.h, `${u},${v}`);
});

test('a bin on grass with no path beside it stays where the finger is, with no tile in the way', () => {
  const park = createPark();
  const lot = found(park, 29, 45);
  const spot = /** @type {[number, number]} */ ([lot.x + 1.5, lot.y + 1.5]);
  const answer = /** @type {any} */ (park.can({ do: 'thing', kind: 'bin', x: spot[0], y: spot[1], exact }));
  assert.equal(answer.ok, false);
  assert.equal(answer.why, 'not-beside-path');
  assert.deepEqual(answer.spot, { x: lot.x + 1, y: lot.y + 1, w: 1, h: 1 });
  assert.deepEqual(answer.blocked, []);
});

test('an exact move that does not fit moves nothing', () => {
  const park = createPark();
  const lot = found(park, 29, 45);
  const made = /** @type {any} */ (park.ask(carousel(lot.x + lot.w / 2, lot.y + lot.h / 2, { exact }), 0)).made[0];
  const other = found(park, 38, 50);
  park.ask(carousel(other.x + other.w / 2, other.y + other.h / 2, { exact }), 0);
  const before = JSON.stringify(park.state.rides);
  const answer = /** @type {any} */ (park.ask({ do: 'move', id: made, x: other.x + other.w / 2, y: other.y + other.h / 2, exact }, 0));
  assert.equal(answer.ok, false);
  assert.ok(answer.blocked.length > 0);
  assert.equal(JSON.stringify(park.state.rides), before);
});
