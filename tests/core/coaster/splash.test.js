/** The splash (docs/loops.md): rails drawn over a large pond come down to the water, and only there. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readTrack, smallPond } from '../../../src/core/coaster/index.js';
import { createPark, newState } from '../../../src/core/park/index.js';
import { N } from '../../../src/shared/iso.js';
import { withSigns } from '../../../tools/coaster/signs.mjs';

const OVAL = withSigns(40, 44, 11, 7, [], { from: Math.PI * 0.75 });

/** A round pond of about a hundred tiles round (mx, my). */
function pondAround(mx, my) {
  const tiles = [];
  for (let ty = my - 7; ty <= my + 7; ty++) {
    for (let tx = mx - 7; tx <= mx + 7; tx++) {
      if (((tx + 0.5 - mx) / 6) ** 2 + ((ty + 0.5 - my) / 5.5) ** 2 <= 1) tiles.push(ty * N + tx);
    }
  }
  return tiles;
}

function rect(x, y, wide, deep) {
  return Array.from({ length: wide * deep }, (_, i) => (y + Math.floor(i / wide)) * N + x + (i % wide));
}

function drawn(water) {
  const park = createPark(newState('free'));
  if (!park.state.known.includes('coaster')) park.state.known.push('coaster');
  let wet = new Set();
  if (water) {
    const poured = park.ask({ do: 'water', tiles: water }, 0);
    assert.ok(poured.ok);
    wet = new Set(poured.wet);
  }
  assert.ok(park.ask({ do: 'track', line: OVAL }, 0).ok);
  const track = readTrack(park.state.rides.find((ride) => ride.track).track);
  return { track, wet, splash: (track.pieces ?? []).filter((one) => one.kind === 'splash') };
}

test('over a large pond the rails come down to the water, and are low over no land but the station', () => {
  const { track, wet, splash } = drawn(pondAround(40, 50));
  assert.equal(splash.length, 1);
  assert.ok(Math.min(...track.h) < 0.2);
  const [one] = splash;
  for (let i = Math.floor(one.from); i <= Math.ceil(one.to); i++) {
    assert.ok(track.h[i] < 0.4, `${track.h[i]} at ${i}`);
    assert.ok(wet.has(Math.floor(track.y[i]) * N + Math.floor(track.x[i])), `land under the splash at ${i}`);
  }
});

test('without water there is no splash, and the same line stays higher', () => {
  const { track, splash } = drawn(null);
  assert.equal(splash.length, 0);
  assert.ok(Math.min(...track.h.slice(Math.floor(track.n / 4), Math.floor((track.n * 3) / 4))) > 0.2);
});

const onWater = (wet) => (tx, ty) => wet.has(ty * N + tx);

test('a pond too small for the long one gets the short, steeper splash', () => {
  const { track, wet, splash } = drawn(rect(35, 37, 4, 4));
  assert.equal(splash.length, 1);
  assert.equal(splash[0].count, 2);
  assert.ok(Math.min(...track.h) < 0.2);
  assert.equal(smallPond(track, onWater(wet)), null);
});

test('rails over water that is too small for either are told apart, so that the pond can say it may be bigger', () => {
  const { track, wet, splash } = drawn(rect(27, 35, 2, 6));
  assert.equal(splash.length, 0);
  const spot = smallPond(track, onWater(wet));
  assert.ok(spot && wet.has(Math.floor(spot[1]) * N + Math.floor(spot[0])), `${spot}`);
  assert.equal(smallPond(drawn(null).track, () => false), null);
});
