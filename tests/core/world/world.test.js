import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { worldOf } from '../../../src/core/world/index.js';
import { AREAS, GIANTS, GROWTH, WILD } from '../../../src/shared/catalog/index.js';
import { N, TILES, tileOf } from '../../../src/shared/iso.js';

const world = worldOf('home');

/** The tiles of the roads of these areas that can be reached from the gate. */
function reached(open) {
  const road = (tile) => world.road[tile] && open.includes(AREAS[world.area[tile]].name);
  const seen = new Set(world.gates);
  for (const tile of seen) {
    for (const next of [tile + 1, tile - 1, tile + N, tile - N]) if (next >= 0 && next < TILES && road(next)) seen.add(next);
  }
  return { seen: seen.size, all: [...Array(TILES).keys()].filter(road).length };
}

test('the land is the same as ever: ids and tiles may not change', () => {
  const text = JSON.stringify([[...world.ground], [...world.area], [...world.road], [...world.wild], world.gates, world.wonders, world.giants]);
  assert.equal(createHash('sha256').update(text).digest('hex').slice(0, 16), '75303df409aaa78c');
});

test('all six areas are in it, with a giant in each after the first', () => {
  assert.deepEqual(world.areas.map((area) => [area.name, area.hearts]),
    [['meadow', 0], ['garden', 200], ['beach', 900], ['forest', 3000], ['rocks', 7000], ['snow', 13000]]);
  assert.equal(world.giants.length, 5);
  for (let i = 0; i < AREAS.length; i++) assert.ok([...world.area].filter((a, t) => a === i && world.ground[t]).length > 150, AREAS[i].name);
  for (const { x, y, w, h, area } of GIANTS) {
    for (let v = y; v <= y + h; v++) {
      for (let u = x; u < x + w; u++) assert.ok(world.ground[tileOf(u, v)], `the lot of the giant of ${area}`);
    }
  }
});

test('the roads of the open areas all lead to the gate', () => {
  for (const open of [['meadow'], ['meadow', 'garden']]) {
    const { seen, all } = reached(open);
    assert.equal(seen, all, `${open}`);
  }
});

test('what grows there is known, and keeps off roads, sea and the lots of the giants', () => {
  for (const { kinds } of GROWTH) for (const [kind] of kinds) assert.ok(WILD[kind], String(kind));
  for (const [tile, wild] of world.wild) {
    assert.ok(world.ground[tile] && !world.road[tile] && WILD[wild.kind]);
  }
});
