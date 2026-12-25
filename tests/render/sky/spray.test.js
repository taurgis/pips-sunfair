/** The water of a splash (render/sky/spray.js): over water only, quieter in calm, and who is wet shakes it off. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readTrack } from '../../../src/core/coaster/index.js';
import { createPark, newState } from '../../../src/core/park/index.js';
import { wetPose } from '../../../src/render/rides/coaster-wet.js';
import { drenched, setWater, spray, splashing, watching } from '../../../src/render/sky/spray.js';
import { N, TILES, tileOf } from '../../../src/shared/iso.js';
import { withSigns } from '../../../tools/coaster/signs.mjs';

function pondTrack() {
  const park = createPark(newState('free'));
  if (!park.state.known.includes('coaster')) park.state.known.push('coaster');
  const tiles = [];
  for (let ty = 43; ty <= 57; ty++) {
    for (let tx = 33; tx <= 47; tx++) if (((tx - 39.5) / 6) ** 2 + ((ty - 49.5) / 5.5) ** 2 <= 1) tiles.push(ty * N + tx);
  }
  const poured = park.ask({ do: 'water', tiles }, 0);
  assert.ok(park.ask({ do: 'track', line: withSigns(40, 44, 11, 7, [], { from: Math.PI * 0.75 }) }, 0).ok);
  const water = new Uint8Array(TILES);
  for (const i of poured.wet) water[i] = 1;
  return { track: readTrack(park.state.rides.find((ride) => ride.track).track), water };
}

const { track, water } = pondTrack();
const none = new Uint8Array(TILES);
const [one] = track.pieces.filter((piece) => piece.kind === 'splash');
/** When the middle of the train is at the middle of the splash, as a share of the round. */
const k = track.time[Math.round((one.from + one.to) / 2)] / track.seconds;

function drops(calm, seat = false) {
  const list = [];
  watching(seat);
  splashing(track, k, ((one.from + one.to) / 2) * track.step);
  spray((x, h, y, size) => list.push({ x, h, y, size }), calm);
  watching(false);
  return list;
}

test('drops fly over water only, fewer in calm, more beside who rides along', () => {
  setWater(water, none, none);
  const all = drops(false);
  assert.ok(all.length > 100);
  for (const drop of all) assert.equal(water[tileOf(drop.x, drop.y)], 1, `${drop.x} ${drop.y}`);
  assert.ok(drops(true).length < all.length / 3);
  assert.ok(drops(false, true).length > all.length + 500);
});

test('where the water is gone, or boats sail, nothing is thrown and nobody gets wet', () => {
  setWater(none, none, none);
  assert.equal(drops(false).length, 0);
  assert.equal(drenched(track, k, 0), -1);
  setWater(water, none, water);
  assert.equal(drops(false).length, 0);
});

test('who is wet shuts their eyes and then shakes, in calm only the eyes, and it passes', () => {
  setWater(water, none, none);
  assert.ok(drenched(track, k, 0) > 0);
  assert.equal(drenched(track, 0, 0), -1);
  assert.deepEqual({ ...wetPose(-1, false, 0) }, { shut: false, turn: 0, roll: 0 });
  assert.deepEqual({ ...wetPose(0.3, false, 0) }, { shut: true, turn: 0, roll: 0 });
  assert.notEqual(wetPose(1.2, false, 0).turn, 0);
  assert.deepEqual({ ...wetPose(1.2, true, 0) }, { shut: true, turn: 0, roll: 0 });
  assert.equal(wetPose(3, false, 0).shut, false);
});
