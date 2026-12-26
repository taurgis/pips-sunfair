/** A looping's gate stays where it is (docs/water.md section 4): boats that come later go round its feet, or do not come. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeField, readTrack, supportsOf } from '../../../src/core/coaster/index.js';
import { siteOf } from '../../../src/core/coaster/site.js';
import { createPark, newState, packPark, readPark } from '../../../src/core/park/index.js';
import { N } from '../../../src/shared/iso.js';
import { withSigns } from '../../../tools/coaster/signs.mjs';

const POND = Array.from({ length: 9 * 11 }, (_, i) => (40 + Math.floor(i / 9)) * N + 35 + (i % 9));

/** The gates of the coaster as the picture works them out: with the park as it is, without the coaster itself. */
function gates(park) {
  const ride = park.state.rides.find((one) => one.track);
  const ground = makeField(siteOf({ ...park, state: { ...park.state, rides: park.state.rides.filter((one) => one !== ride) } }));
  const track = readTrack(ride.track);
  ground.setHome(track.station);
  return supportsOf(track, ground).filter((post) => post.kind === 'gate').map((post) => post.feet.join(' '));
}

test('boats that are put down beside a looping leave its gate standing, also after reading the park back', () => {
  const park = createPark(newState('free'));
  for (const kind of ['coaster', 'lily-boats']) if (!park.state.known.includes(kind)) park.state.known.push(kind);
  assert.ok(park.ask({ do: 'water', tiles: POND }, 0).ok);
  assert.ok(park.ask({ do: 'track', line: withSigns(33, 40, 10, 9, [{ t: 0.62, kind: 'loop', r: 1.4 }]) }, 0).ok);
  const before = gates(park);
  assert.equal(before.length, 1);
  const quay = park.ask({ do: 'ride', kind: 'lily-boats', x: 37, y: 51 }, 0);
  assert.ok(quay.ok, quay.why);
  assert.deepEqual(gates(park), before);
  const way = park.state.rides.find((one) => one.boats).boats.way;
  const read = readPark(packPark(park.state));
  const again = createPark(read);
  assert.deepEqual(again.state.rides.find((one) => one.boats).boats.way, way);
  assert.deepEqual(gates(again), before);
});
