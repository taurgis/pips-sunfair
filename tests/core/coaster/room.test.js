/** Room for who rides: no crown of what grows reaches into the cars. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { crownInRails } from '../../../src/core/coaster/crowns.js';
import { gridOf } from '../../../src/core/park/grid.js';
import { createPark } from '../../../src/core/park/index.js';
import { standingWild } from '../../../src/core/park/wild.js';
import { makePark, openTiles } from '../../../tools/coaster/parks.mjs';
import { KINDS, stroke } from '../../../tools/coaster/strokes.mjs';

/** A copy of `base` with the coaster of stroke `n`, or null where it is refused. */
function ridden(base, n) {
  const park = createPark(structuredClone(base.state));
  return park.ask({ do: 'track', line: stroke(n, openTiles(park), KINDS[n % KINDS.length]) }, 0).ok ? park : null;
}

test('what grows makes way with its crown for the cars, and its tile stays free', () => {
  const base = makePark(1);
  const before = standingWild(base.world, base.state);
  let freed = 0;
  for (let n = 0; n < 16; n++) {
    const park = ridden(base, n);
    if (!park) continue;
    const { track } = park.state.rides.find((ride) => ride.track);
    const standing = standingWild(park.world, park.state);
    for (const wild of standing) assert.ok(!crownInRails(track.points, wild.kind, wild.x, wild.y), `stroke ${n}: ${wild.kind} at ${wild.tile}`);
    const left = new Set(standing.map((wild) => wild.tile));
    const grid = gridOf(park.state, park.world);
    for (const wild of before) {
      if (!left.has(wild.tile) && crownInRails(track.points, wild.kind, wild.x, wild.y) && grid.free(wild.tile)) freed++;
    }
  }
  assert.ok(freed > 0, 'no coaster came near enough to a crown');
});
