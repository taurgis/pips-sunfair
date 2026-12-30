/** A boat on the same line (sorts.js): it takes what a coaster takes, rides level under its hill, and glides over water. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { followsLine, makeField, readTrack, SORTS, trackOf, trainAt } from '../../../src/core/coaster/index.js';
import { shedFree } from '../../../src/core/coaster/hill.js';
import { siteOf } from '../../../src/core/coaster/site.js';
import { createPark, newState } from '../../../src/core/park/index.js';
import { N } from '../../../src/shared/iso.js';
import { makePark, openTiles } from '../../../tools/coaster/parks.mjs';
import { withSigns } from '../../../tools/coaster/signs.mjs';
import { stroke } from '../../../tools/coaster/strokes.mjs';
import { broken } from './table.mjs';

const empty = makePark(1);
const tiles = openTiles(empty);
const site = siteOf(empty);
const TAKEN = 24; // lines that are tried
const made = Array.from({ length: TAKEN }, (_, i) => trackOf(stroke(i, tiles), empty, [], SORTS.ferry));

test('what a coaster takes a boat takes too, and it keeps the table', () => {
  for (const [i, answer] of made.entries()) {
    assert.ok(answer.ok, `line ${i}`);
    assert.equal(answer.sort, 'ferry');
    assert.deepEqual(broken(answer.track.base ?? answer.track, site), [], `line ${i}`);
  }
});

test('after the station it goes level and straight under its hill, slowly, on free grass', () => {
  const field = makeField(site);
  for (const [i, { track, shed }] of made.entries()) {
    assert.ok(shed === 5 || shed === 3, `${shed}`);
    assert.equal(track.lift.from, 4 + shed);
    for (let s = 0; s < track.lift.from - 0.5; s += track.step) {
      const at = Math.round(s / track.step);
      assert.ok(Math.abs(track.h[at] - track.h[0]) < 0.02 && Math.abs(track.y[at] - track.y[0]) < 0.02, `line ${i} at ${s}`);
      if (s > 2 && s < track.lift.from - 0.5) assert.ok(track.speed[at] <= 1.001, `${track.speed[at]} at ${s}`);
    }
    assert.ok(shedFree(track, field), `line ${i}`);
  }
});

test('its two halves stay one boat, and its saved numbers give the same way again', () => {
  const [{ track, points, shed }] = made;
  assert.equal(trainAt(track, 0).length, 2);
  const again = readTrack({ points, sort: 'ferry', shed });
  assert.equal(again.lift.from, 4 + shed);
  assert.deepEqual(again.data.points, points);
  assert.equal(again.data.sort, 'ferry');
});

test('most of the lines that a coaster follows, a boat follows too', () => {
  let coaster = 0;
  let boat = 0;
  for (let i = 0; i < TAKEN; i++) {
    if (!followsLine(stroke(i, tiles), site)) continue;
    coaster++;
    if (followsLine(stroke(i, tiles), site, [], SORTS.ferry)) boat++;
  }
  assert.ok(boat >= coaster * 0.75, `${boat} of ${coaster}`);
});

test('a lake under its line becomes its splash', () => {
  const park = createPark(newState('free'));
  const water = [];
  for (let y = 40; y < 52; y++) for (let x = 24; x < 36; x++) if ((x - 29.5) ** 2 / 36 + (y - 45.5) ** 2 / 25 <= 1) water.push(y * N + x);
  assert.ok(park.ask({ do: 'water', tiles: water }, 0).ok);
  const answer = trackOf(withSigns(30, 46, 11, 7, [], { from: Math.PI * 0.75 }), park, [], SORTS.ferry);
  assert.ok(answer.ok);
  assert.ok(answer.track.pieces?.some((piece) => piece.kind === 'splash'));
  assert.ok(Math.min(...answer.track.h) < 0.2);
});
