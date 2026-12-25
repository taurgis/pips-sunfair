/** @file The land of the park, with a painter that only remembers what it was told. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPark } from '../../../src/core/park/index.js';
import { BLOW_SECONDS, CALM_SECONDS, cloudsOf, clearView, makeRoom } from '../../../src/render/land/clouds.js';
import { PATH, YARD } from '../../../src/render/land/ground.js';
import { createLand } from '../../../src/render/land/index.js';
import { giantPlace } from '../../../src/render/land/scenery.js';
import { MIST } from '../../../src/render/land/mist.js';
import { AREAS } from '../../../src/shared/catalog/index.js';
import { sketchPark } from '../../core/park/parks.js';

/** A number for every model and frame, and back. */
function fakePainter(more = {}) {
  const names = [''];
  const painter = {
    ground: new Uint8Array(0),
    rows: new Uint8Array(0),
    maps: 0,
    loaded: /** @type {string[]} */ ([]),
    put_: /** @type {string[]} */ ([]),
    name: (id) => names[id],
    load: async (set) => { painter.loaded.push(set); },
    colours() {},
    map(ground, rows) {
      painter.ground = Uint8Array.from(ground);
      painter.rows = Uint8Array.from(rows);
      painter.maps++;
    },
    id(model, frame = 'e') {
      const name = `${model} ${frame}`;
      if (!names.includes(name)) names.push(name);
      return names.indexOf(name);
    },
    put(id) { painter.put_.push(names[id]); },
    ...more,
  };
  return painter;
}

/** Everything that stands, over all blocks, as [name, x, y]. */
function all(land, painter) {
  const found = [];
  for (let block = 0; block < 16; block++) {
    const items = land.standing(block);
    assert.equal(items.length % 7, 0);
    for (let i = 0; i < items.length; i += 7) found.push([painter.name(items[i]), items[i + 1], items[i + 3]]);
  }
  return found;
}

const clouds = (land, painter) => all(land, painter).filter(([name]) => name.startsWith('cloud'));

async function islandOf(park, painter = fakePainter()) {
  const land = createLand(/** @type {any} */ (painter));
  await land.setPark(park);
  land.frame(250, 0);
  return { land, painter };
}

test('the first frame builds every block, the next one nothing', async () => {
  const { land, painter } = await islandOf(createPark());
  assert.equal(land.frame(250, 1), 0);
  const names = new Set(all(land, painter).map(([name]) => name.split(' ')[0]));
  for (const name of ['gate', 'lamp', 'cloud', 'giraffe-asleep']) assert.ok(names.has(name), name);
});

test('clouds hang over the closed areas only, and the ground under them is pale', async () => {
  const park = createPark();
  const { land, painter } = await islandOf(park);
  assert.ok(clouds(land, painter).length > 100);
  for (const [, x, y] of clouds(land, painter)) assert.ok(!park.world.ground[Math.floor(y) * 64 + Math.floor(x)] || land.clouded(x, y) || !inside(x, y));
  const [x, y] = AREAS[0].middle;
  assert.equal(land.clouded(x, y), false);
  assert.equal(painter.rows[y * 64 + x], 0);
  assert.ok(painter.rows.includes(MIST));
});

/** A cloud at the edge of an area may hang a little over the one next to it. */
function inside(x, y) {
  const [mx, my] = AREAS[0].middle;
  return Math.hypot(x - mx, y - my) < 6;
}

test('what grows makes way while something is held over it, and comes back', async () => {
  const park = createPark();
  const { land, painter } = await islandOf(park);
  const before = all(land, painter);
  const [name, x, y] = before.find(([kind, px, py]) => /^(tree|tree2|bush|tulip|sun) /.test(kind) && !land.clouded(px, py));
  const lot = { x: Math.floor(x) - 1, y: Math.floor(y) - 1, w: 3, h: 3 };
  const held = () => all(land, painter).some((item) => item[0] === name && item[1] === x && item[2] === y);
  land.aside(lot);
  const mask = land.frame(250, 1);
  assert.ok(mask > 0 && mask !== 65535, 'only the blocks of the lot');
  assert.equal(held(), false);
  land.aside(lot);
  assert.equal(land.frame(250, 2), 0);
  land.aside(null);
  assert.equal(land.frame(250, 3), mask);
  assert.equal(held(), true);
});

test('a new path comes tile after tile, and is worn where it leads somewhere', async () => {
  const park = sketchPark();
  const { land, painter } = await islandOf(park);
  assert.ok(painter.ground.some((byte) => byte & YARD), 'a ride has a paved yard');
  assert.ok(painter.ground.some((byte) => byte >> 6), 'some path is worn');
  const paths = () => painter.ground.reduce((sum, byte) => sum + (byte & PATH ? 1 : 0), 0);
  const before = paths();
  const way = [[30, 44], [29, 44], [28, 44]].filter(([x, y]) => !(painter.ground[y * 64 + x] & PATH));
  assert.ok(way.length > 1);
  const answer = park.ask({ do: 'path', tiles: way.map(([x, y]) => y * 64 + x) }, 250);
  assert.ok(answer.ok);
  land.changed();
  land.frame(250, 9.9);
  land.frame(250, 10);
  assert.equal(paths(), before, 'not yet at once');
  for (let i = 1; i < 30; i++) land.frame(250, 10 + i * 0.05);
  assert.ok(paths() >= before + way.length);
  const grown = paths();
  const fresh = await islandOf(park);
  assert.equal(fresh.painter.ground.reduce((sum, byte) => sum + (byte & PATH ? 1 : 0), 0), grown, 'all of it has come');
});

for (const [calm, seconds] of /** @type {[boolean, number][]} */ ([[false, BLOW_SECONDS], [true, CALM_SECONDS]])) {
  test(`the clouds of an area blow away${calm ? ' in calm motion' : ''} and are gone after ${seconds} seconds`, async () => {
    const park = createPark();
    const { land, painter } = await islandOf(park);
    const count = clouds(land, painter).length;
    park.state.open.push('garden');
    land.changed();
    land.frame(250, 1, calm);
    land.blow('garden');
    const [x, y] = AREAS[1].middle;
    assert.equal(land.clouded(x, y), true);
    painter.put_.length = 0;
    land.frame(250, 1.5, calm);
    assert.ok(painter.put_.some((name) => name.startsWith('cloud')));
    assert.equal(land.extra().sparks.length > 0, !calm, 'calm motion has no stars');
    for (let time = 2; time <= 1 + seconds + 0.5; time += 0.25) land.frame(250, time, calm);
    painter.put_.length = 0;
    land.frame(250, 2 + seconds, calm);
    assert.equal(painter.put_.filter((name) => name.startsWith('cloud')).length, 0);
    assert.equal(land.clouded(x, y), false);
    assert.equal(painter.rows[y * 64 + x], 0);
    assert.ok(clouds(land, painter).length < count);
  });
}

test('the sleeping elephant is left to render/giants/', async () => {
  const { land, painter } = await islandOf(createPark());
  painter.put_.length = 0;
  land.frame(250, 1);
  assert.ok(!painter.put_.some((name) => name.startsWith('elephant')));
  assert.ok(!painter.loaded.includes('elephant-asleep'));
});

test('the clouds before the face of the sleeping elephant hang low', () => {
  const { world } = createPark();
  const [x, y] = giantPlace(world.giants.find((giant) => giant.kind === 'elephant'));
  const before = cloudsOf(world);
  const after = makeRoom(before, [{ kind: 'elephant', x, y }]);
  const near = (cloud) => cloud.x + cloud.y > x + y && Math.abs(cloud.x - cloud.y - (x - y)) < 2;
  assert.ok(before.filter(near).some((cloud) => cloud.h > 0.8));
  assert.ok(after.filter(near).every((cloud) => cloud.x + cloud.y > x + y + 5 || cloud.h < 0.8));
  assert.ok(before.length - after.length < 12, 'the sky stays full');
});

test('in a turned view a cloud before the open land is not drawn or hangs low, and one far from it hangs as it did', () => {
  // Turned twice: what lies behind on the screen lies towards +x +y in the park. Open land: beyond 20.
  const view = { seen: (x, y) => [64 - x, 64 - y], back: (u, v) => /** @type {[number, number]} */ ([64 - u, 64 - v]) };
  const open = (x, y) => x >= 20 && y >= 20;
  const cloud = (x) => ({ area: /** @type {const} */ ('snow'), x, y: x, h: 1.2, size: 0, shape: 0, seed: 0 });
  const [low, lower, far, ...more] = clearView([cloud(19.4), cloud(18.6), cloud(17.8), cloud(10)], open, view);
  assert.equal(more.length, 0, 'the one right at the edge is left out');
  assert.deepEqual([low.size, low.h], [2, 0.15]);
  assert.deepEqual([lower.size, lower.h], [1, 0.4]);
  assert.deepEqual(far, cloud(10));
});
