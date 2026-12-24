/** The track looks like the line that was drawn: the limits keep what was reached from slipping back. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { followsLine, trackOf } from '../../../src/core/coaster/index.js';
import { siteOf } from '../../../src/core/coaster/site.js';
import { makePark, openTiles } from '../../../tools/coaster/parks.mjs';
import { stroke } from '../../../tools/coaster/strokes.mjs';
import { likeness } from './likeness.mjs';

const STROKES = 24;

test('on an empty park many lines give a track of their own shape, and it stays near the line', () => {
  const park = makePark(1);
  const site = siteOf(park);
  const tiles = openTiles(park);
  const far = [];
  let own = 0;
  for (let i = 0; i < STROKES; i++) {
    const line = stroke(i, tiles);
    const answer = trackOf(line, park);
    assert.ok(answer.ok, `stroke ${i}`);
    if (followsLine(line, site)) own++;
    far.push(...likeness(line, answer.track, site).far);
  }
  far.sort((a, b) => a - b);
  // 12 of 24 and 1.9 tiles when this was written
  assert.ok(own >= 10, `${own} of ${STROKES} lines gave their own shape`);
  assert.ok(far[far.length >> 1] < 2.5, `the line is ${far[far.length >> 1].toFixed(1)} tiles from the track, in the middle`);
});
