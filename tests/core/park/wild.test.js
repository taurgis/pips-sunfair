import test from 'node:test';
import assert from 'node:assert/strict';
import { createPark, standingWild } from '../../../src/core/park/index.js';
import { WILD } from '../../../src/shared/catalog/index.js';
import { N, xyOf } from '../../../src/shared/iso.js';
import { newState } from './parks.js';

test('nothing that grows reaches over a bench, where two will sit', () => {
  const { world } = createPark(newState('free'));
  let tried = 0;
  for (const [tile, wild] of world.wild) {
    if (wild.kind !== 'pine' || world.wild.has(tile + 1) || world.road[tile + 1]) continue;
    const bench = { id: 1, kind: /** @type {const} */ ('bench'), tile: tile + 1, opens: 0 };
    const pine = standingWild(world, { rides: [], things: [bench], paths: [] }).find((w) => w.tile === tile);
    const [x] = xyOf(tile % (N * N));
    if (!pine) continue;
    tried++;
    assert.ok(pine.x + WILD.pine.wide <= x + 1, `the pine at tile ${tile} reaches ${(pine.x + WILD.pine.wide - x - 1).toFixed(2)} over the bench`);
  }
  assert.ok(tried > 0, 'there is a pine with room for a bench beside it');
});
