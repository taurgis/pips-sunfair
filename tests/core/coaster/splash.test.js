/** The splash (docs/loops.md): rails drawn over a large pond come down to the water, and only there. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readTrack } from '../../../src/core/coaster/index.js';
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

function drawn(water) {
  const park = createPark(newState('free'));
  if (!park.state.known.includes('coaster')) park.state.known.push('coaster');
  let wet = new Set();
  if (water) {
    const poured = park.ask({ do: 'water', tiles: pondAround(40, 50) }, 0);
    assert.ok(poured.ok);
    wet = new Set(poured.wet);
  }
  assert.ok(park.ask({ do: 'track', line: OVAL }, 0).ok);
  const track = readTrack(park.state.rides.find((ride) => ride.track).track);
  return { track, wet, splash: (track.pieces ?? []).filter((one) => one.kind === 'splash') };
}

test('over a large pond the rails come down to the water, and are low over no land but the station', () => {
  const { track, wet, splash } = drawn(true);
  assert.equal(splash.length, 1);
  assert.ok(Math.min(...track.h) < 0.2);
  const [one] = splash;
  for (let i = Math.floor(one.from); i <= Math.ceil(one.to); i++) {
    assert.ok(track.h[i] < 0.4, `${track.h[i]} at ${i}`);
    assert.ok(wet.has(Math.floor(track.y[i]) * N + Math.floor(track.x[i])), `land under the splash at ${i}`);
  }
});

test('without water there is no splash, and the same line stays higher', () => {
  const { track, splash } = drawn(false);
  assert.equal(splash.length, 0);
  assert.ok(Math.min(...track.h.slice(Math.floor(track.n / 4), Math.floor((track.n * 3) / 4))) > 0.2);
});
