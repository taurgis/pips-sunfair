/** A child sees their own line come back as a coaster: the limits keep what was reached from slipping back. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { followsLine, trackOf } from '../../../src/core/coaster/index.js';
import { siteOf } from '../../../src/core/coaster/site.js';
import { makePark, openTiles } from '../../../tools/coaster/parks.mjs';
import { SHAPES, placesOn } from './shapes.mjs';

test('on an empty park the first shapes of a child mostly keep their shape', () => {
  const park = makePark(1);
  const site = siteOf(park);
  const places = placesOn(openTiles(park));
  const lost = [];
  let all = 0;
  for (const [name, draw] of Object.entries(SHAPES)) {
    for (const [at, [x, y]] of places.entries()) {
      all++;
      if (followsLine(draw(x, y), site)) continue;
      lost.push(`${name}@${at}`);
      assert.ok(trackOf(draw(x, y), park).ok, `${name}@${at} is refused`);
    }
  }
  // 10 of 45 were lost when this was written, nearly all of them in the narrow north of the island
  assert.ok(lost.length <= 13, `${lost.length} of ${all} lost their shape: ${lost.join(' ')}`);
  // where there is room, a big circle and an eight come back as they were drawn
  for (const name of ['circle', 'eight']) for (const at of [1, 2, 3]) assert.ok(!lost.includes(`${name}@${at}`), `${name}@${at}`);
});

test('on a half full park more than half keep their shape, and none is refused', () => {
  const park = makePark(1, 6, 30);
  const site = siteOf(park);
  const places = placesOn(openTiles(makePark(1)));
  const lost = [];
  for (const [name, draw] of Object.entries(SHAPES)) {
    for (const [at, [x, y]] of places.entries()) {
      if (followsLine(draw(x, y), site)) continue;
      lost.push(`${name}@${at}`);
      assert.ok(trackOf(draw(x, y), park).ok, `${name}@${at} is refused`);
    }
  }
  // 14 of 45 were lost when this was written
  assert.ok(lost.length <= 16, `${lost.length} lost their shape: ${lost.join(' ')}`);
});
