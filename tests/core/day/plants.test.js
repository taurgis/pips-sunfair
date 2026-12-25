/**
 * The plants a child can put down too (package PG): a hundred of each on a full island and nobody through anything,
 * and none of them so wide that who walks past on the next tile would be in its leaves.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { planDay } from '../../../src/core/day/index.js';
import { worldOf } from '../../../src/core/world/index.js';
import { RIDES, THINGS } from '../../../src/shared/catalog/index.js';
import { N } from '../../../src/shared/iso.js';
import { nameKey } from '../../../src/ui/names/index.js';
import { t } from '../../../src/i18n/index.js';
import { measure } from '../../../tools/clip/measure.mjs';
import { makePark } from '../../../tools/clip/parks.mjs';
import { root } from '../../helpers/files.mjs';

const PLANTS = ['cactus', 'palm', 'pine', 'redrock'];
/** The nearest that who walks on the next tile comes: its lane is three quarters of a tile off, a body 0.15 wide. */
const REACH = 0.6;

test('each of the four is a thing with a name, free to put down on grass', () => {
  for (const kind of PLANTS) {
    assert.equal(THINGS[kind].free, true, kind);
    assert.equal(THINGS[kind].on, 'grass', kind);
    assert.notEqual(t(nameKey(kind)), nameKey(kind), kind);
  }
});

test('none of them reaches into where somebody walks by at their height', () => {
  for (const kind of PLANTS) {
    const { outline } = JSON.parse(readFileSync(join(root, `art/baked/common/${kind}.json`), 'utf8'));
    for (const [x, y] of outline) assert.ok(Math.abs(x) <= REACH && Math.abs(y) <= REACH, `${kind} reaches ${x},${y}`);
  }
});

/** A full park with a hundred of each plant on the grass, those tiles first that lie beside a path. */
function planted() {
  const input = makePark({ rides: 12, things: { icecream: 6, drinks: 6, toilet: 3, bin: 6 } });
  const world = worldOf(input.island);
  const used = new Set([...input.paths.map(([tile]) => tile), ...input.things.flatMap((thing) => [thing.tile, thing.front])]);
  for (const ride of input.rides) {
    const { w, h } = RIDES[ride.kind];
    for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) used.add((ride.y + v) * N + ride.x + u);
  }
  const beside = (tile) => [-1, 1, -N, N].some((step) => input.paths.some(([path]) => path === tile + step));
  const free = Array.from({ length: N * N }, (_, tile) => tile).filter((tile) => world.ground[tile] && !world.road[tile] && !used.has(tile));
  free.sort((a, b) => Number(beside(b)) - Number(beside(a)));
  const plants = free.slice(0, 100 * PLANTS.length).map((tile, i) => ({ id: 1000 + i, kind: PLANTS[i % PLANTS.length], tile, opens: 0 }));
  return { ...input, things: [...input.things, ...plants] };
}

test('a hundred of each on a full island: nobody through anybody or anything', () => {
  const input = planted();
  for (const kind of PLANTS) assert.equal(input.things.filter((thing) => thing.kind === kind).length, 100, kind);
  const plan = planDay(input).result();
  assert.ok(plan.count > 100);
  const found = measure(plan);
  assert.deepEqual([found.near, found.inside, found.step, found.line], [0, 0, 0, 0], found.examples[0]);
});
