import test from 'node:test';
import assert from 'node:assert/strict';
import { createPark, standingWild } from '../../../src/core/park/index.js';
import { WILD } from '../../../src/shared/catalog/index.js';
import { N, xyOf } from '../../../src/shared/iso.js';
import { newState } from './parks.js';

for (const kind of /** @type {const} */ (['bench', 'bin'])) test(`nothing that grows reaches over a ${kind}, where somebody will be`, () => {
  const { world } = createPark(newState('free'));
  let tried = 0;
  for (const [tile, wild] of world.wild) {
    if (wild.kind !== 'pine' || world.wild.has(tile + 1) || world.road[tile + 1]) continue;
    const thing = { id: 1, kind, tile: tile + 1, opens: 0 };
    const pine = standingWild(world, { rides: [], things: [thing], paths: [] }).find((w) => w.tile === tile);
    const [x] = xyOf(tile % (N * N));
    if (!pine) continue;
    tried++;
    assert.ok(pine.x + WILD.pine.wide <= x + 1, `the pine at tile ${tile} reaches ${(pine.x + WILD.pine.wide - x - 1).toFixed(2)} over the ${kind}`);
  }
  assert.ok(tried > 0, 'there is a pine with room beside it');
});
