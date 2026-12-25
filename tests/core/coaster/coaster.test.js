/** Coaster rules (package CO): from a stroke to a track that keeps the table of docs/rides/coaster.md. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { longSpans, readTrack, supportsOf, trackOf, trainAt, makeField } from '../../../src/core/coaster/index.js';
import { siteOf } from '../../../src/core/coaster/site.js';
import { makePark, openTiles } from '../../../tools/coaster/parks.mjs';
import { KINDS, stroke } from '../../../tools/coaster/strokes.mjs';
import { broken } from './table.mjs';

const empty = makePark(1);
const tiles = openTiles(empty);
const oval = (cx, cy, rx, ry) => Array.from({ length: 41 }, (_, i) => /** @type {[number, number]} */ (
  [cx + rx * Math.cos(i / 40 * 2 * Math.PI), cy + ry * Math.sin(i / 40 * 2 * Math.PI)]));
const drawn = trackOf(oval(24, 50, 10, 7), empty);

test('strokes of every kind on an empty park become coasters that keep the whole table', () => {
  const site = siteOf(empty);
  for (let i = 0; i < KINDS.length; i++) {
    const answer = trackOf(stroke(i, tiles), empty);
    assert.ok(answer.ok, KINDS[i]);
    // The table is for the plain way; what a piece may do is measured by itself (pieces.test.js).
    assert.deepEqual(broken(answer.track.base ?? answer.track, site), [], KINDS[i]);
  }
});

test('on a half full park what is given back keeps the table too, and its posts stand on free ground', () => {
  const park = makePark(2, 6, 30);
  const site = siteOf(park);
  const field = makeField(site);
  let made = 0;
  for (let i = 0; i < 8; i++) {
    const answer = trackOf(stroke(100 + i, openTiles(park)), park);
    if (answer.ok === false) {
      assert.equal(answer.why, 'no-room');
      continue;
    }
    made++;
    assert.deepEqual(broken(answer.track.base ?? answer.track, site), []);
    const posts = supportsOf(answer.track, field);
    assert.deepEqual(longSpans(answer.track, posts, field), []);
  }
  assert.ok(made > 0);
});

test('the saved whole numbers give the same track again, and the same stroke the same numbers', () => {
  assert.ok(drawn.ok);
  assert.ok(drawn.points.every(Number.isInteger) && drawn.points.length % 3 === 0);
  assert.ok(Number.isInteger(drawn.round) && drawn.low.every(Number.isInteger));
  const again = readTrack(drawn.points);
  assert.deepEqual(again.data.points, drawn.points);
  assert.equal(again.data.round, drawn.round);
  assert.ok(again.data.low.every((tile) => drawn.low.includes(tile)));
  const fresh = trackOf(oval(24, 50, 10, 7), siteOf(empty));
  assert.ok(fresh.ok);
  assert.equal(JSON.stringify(fresh.points), JSON.stringify(drawn.points));
});

test('the station comes first and the park can put it down', () => {
  assert.ok(drawn.ok);
  const { track, station } = drawn;
  assert.ok(Math.abs(track.x[0] - (station.dir > 0 ? station.x : station.x + 4)) < 0.01);
  assert.ok(Math.abs(track.y[0] - station.y - 1) < 0.01);
  const park = makePark(1);
  const answer = park.ask({ do: 'track', line: oval(24, 50, 10, 7) }, 0);
  assert.ok(answer.ok, JSON.stringify(answer));
});

test('a tap is too short, and a line in the sea finds no room', () => {
  assert.deepEqual(trackOf([[24, 50]], empty), { ok: false, why: 'too-short' });
  assert.deepEqual(trackOf([[24, 50], [24.3, 50]], empty), { ok: false, why: 'too-short' });
  const full = makePark(1, 40, 200);
  const answer = trackOf(oval(24, 50, 10, 7), full);
  assert.ok(answer.ok === false && answer.why === 'no-room');
});

test('pulling the first hill up makes it higher, and the rest follows within the table', () => {
  const higher = trackOf(oval(24, 50, 10, 7), empty, [1.5]);
  assert.ok(drawn.ok && higher.ok);
  assert.ok(higher.track.top > drawn.track.top + 0.3, `${drawn.track.top} then ${higher.track.top}`);
  assert.deepEqual(broken(higher.track, siteOf(empty)), []);
});

test('six cars ride the round at one speed, each on the rail at its own place', () => {
  assert.ok(drawn.ok);
  const { track } = drawn;
  for (const k of [-1, 0, 0.2, 0.5, 0.8, 1]) {
    const cars = trainAt(track, k);
    assert.equal(cars.length, 6);
    for (let i = 1; i < 6; i++) assert.ok(Math.abs(cars[i - 1].s - cars[i].s - 0.62) < 1e-9);
  }
  const standing = trainAt(track, 0);
  assert.ok(standing.every((car) => car.s > 0 && car.s < 4), 'in the station');
  assert.ok(trainAt(track, 0.5)[0].s > 4, 'under way');
});
