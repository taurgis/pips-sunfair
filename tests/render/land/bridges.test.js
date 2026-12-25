/** Bridges on the screen, water in the map of the land and the lamps in it (docs/water.md, package WA2). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createBridges } from '../../../src/render/land/bridges.js';
import { changesOf, fillGround, sailedAt, waterAt } from '../../../src/render/land/ground.js';
import { MIRRORS, lampsInWater } from '../../../src/render/land/mirrors.js';
import { mapPixels } from '../../../src/render/along/sky.js';
import { N, TILES } from '../../../src/shared/iso.js';
import { ARCH, DECK } from '../../../src/shared/water.js';

const at = (x, y) => y * N + x;
const row = (x, y, n) => Array.from({ length: n }, (_, i) => at(x + i, y));
const column = (x, y, n) => Array.from({ length: n }, (_, i) => at(x, y + i));
const marked = (tiles) => tiles.reduce((out, tile) => out.fill(1, tile, tile + 1), new Uint8Array(TILES));

function laid(paths, water, sailed = []) {
  const given = [];
  const bridges = createBridges(/** @type {any} */ ({ lines: (name, data) => given.push([name, data]) }));
  bridges.lay(marked(paths), marked(water), marked(sailed));
  return { bridges, given, data: given.at(-1)?.[1] };
}

/** The corners of the drawn triangles, twelve numbers each: the first three the place, then an offset, the colour. */
const corners = (data) => Array.from({ length: data.length / 12 }, (_, i) => Array.from(data.subarray(i * 12, i * 12 + 9)));
const PLANKS = ['#e3b688', '#d9a373'].map((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255));
const isPlank = (corner) => PLANKS.some((colour) => colour.every((v, i) => Math.abs(corner[6 + i] - v) < 0.001));

const LAKE = Array.from({ length: 5 }, (_, v) => row(21, 28 + v, 5)).flat();

test('a path over open water is a flat deck, and there is none without water', () => {
  assert.equal(laid(row(20, 30, 7), []).given.length, 0);
  const { bridges, data } = laid(row(20, 30, 7), LAKE);
  assert.ok(Math.abs(bridges.lift(23.5, 30.5) - DECK) < 1e-6);
  assert.equal(bridges.lift(20.5, 30.5), 0, 'on land');
  assert.ok(data.length > 0);
  assert.ok(data.length / 36 <= 5 * 60, `${data.length / 36} triangles for five tiles`);
  assert.ok(laid([at(23, 30)], LAKE).data.length / 36 <= 60, 'open on all four sides');
});

test('over the way of the boats it climbs, and every foot is on the deck', () => {
  for (const [path, sailed, along] of /** @type {const} */ ([[row(20, 30, 7), [at(23, 30)], 0], [column(23, 27, 7), [at(23, 30)], 1]])) {
    const { bridges, data } = laid(path, LAKE, sailed);
    const spot = (s) => (along ? [23.5, s] : [s, 30.5]);
    assert.ok(bridges.lift(23.5, 30.5) >= ARCH, 'high enough to sail under');
    let before = bridges.lift(...spot(along ? 28.001 : 21.001));
    for (let s = (along ? 28 : 21) + 0.02; s < (along ? 33 : 26); s += 0.02) {
      const now = bridges.lift(...spot(s));
      assert.ok(Math.abs(now - before) < 0.05, `a step at ${s}: ${before} to ${now}`);
      before = now;
    }
    const all = corners(data);
    let feet = 0;
    for (let i = 0; i < all.length; i += 3) {
      if (!isPlank(all[i])) continue;
      const middle = [0, 1, 2].map((k) => (all[i][k] + all[i + 1][k] + all[i + 2][k]) / 3);
      for (const [x, height, y] of [all[i], all[i + 1], all[i + 2]]) {
        const lift = bridges.lift(x + (middle[0] - x) * 0.01, y + (middle[2] - y) * 0.01);
        assert.ok(Math.abs(height - lift) <= 0.03, `deck ${height} and feet ${lift} at ${x}, ${y}`);
        feet++;
      }
    }
    assert.ok(feet > 60);
  }
});

test('a hump stays within 216 triangles a tile, and eighty tiles of them within 2 MB', () => {
  const [paths, water, sailed] = [[], [], []];
  for (let n = 0; n < 27; n++) {
    const [x, y] = [4 + (n % 6) * 8, 4 + Math.floor(n / 6) * 4];
    paths.push(...row(x, y, 5));
    water.push(...row(x + 1, y, 3));
    sailed.push(at(x + 2, y));
  }
  const { data } = laid(paths, water, sailed);
  assert.ok(data.length / 36 <= 81 * 216, `${data.length / 36} triangles`);
  assert.ok(data.byteLength <= 2e6, `${data.byteLength} bytes`);
});

test('water is in the map from the moment it is poured, with no stones on it or under a ramp', () => {
  const stay = (opens, until) => ({ opens, ...(until === undefined ? {} : { until }) });
  const state = { rides: [{ opens: 40, boats: { way: [at(23, 30)] } }], things: [], paths: new Map([[at(22, 30), stay(0)]]),
    water: new Map([[at(22, 30), stay(10)], [at(23, 30), stay(10, 90)]]) };
  assert.deepEqual([...changesOf(state)], [0, 10, 40, 90]);
  assert.equal(waterAt(state, 9)[at(22, 30)], 0);
  assert.equal(waterAt(state, 10)[at(23, 30)], 1);
  assert.equal(waterAt(state, 90)[at(23, 30)], 0);
  assert.equal(sailedAt(state, 39)[at(23, 30)], 0);
  assert.equal(sailedAt(state, 40)[at(23, 30)], 1);
  const world = { ground: new Uint8Array(TILES).fill(2) };
  const paths = marked([at(22, 30), at(25, 30), at(26, 30)]);
  const ground = fillGround(Uint8Array.from(world.ground), {
    world, paths, yards: new Uint8Array(TILES), wear: new Uint8Array(TILES).fill(3), water: waterAt(state, 20), bare: (tile) => tile === at(25, 30),
  });
  const pixels = new Uint8Array(TILES * 4);
  mapPixels(pixels, ground);
  const of = (x) => [pixels[at(x, 30) * 4], pixels[at(x, 30) * 4 + 1]];
  assert.deepEqual(of(22), [2 | 64, 0], 'water under the bridge, not stones');
  assert.deepEqual(of(25), [2, 0], 'grass under the ramp');
  assert.deepEqual(of(26), [2 | (3 << 4), 255], 'a worn path as before');
});

test('where boats still finish an old way, their water is seen until they are in', () => {
  const state = { water: new Map([[at(20, 20), { opens: 0, until: 100 }]]), paths: new Map(), things: [],
    rides: [{ opens: 0, until: 100, boats: { way: [at(20, 20)], round: 50 } }] };
  assert.deepEqual([99, 100, 189, 190].map((t) => waterAt(state, t)[at(20, 20)]), [1, 1, 1, 0]);
  assert.ok(changesOf(state).includes(190));
});

test('the lamps that stand near water show in it, sixteen at most', () => {
  const water = marked(LAKE);
  const posts = /** @type {[number, number][]} */ (Array.from({ length: 30 }, (_, i) => [20 + (i % 8), 26 + Math.floor(i / 8)]));
  const state = { things: [{ kind: 'lamp', tile: at(21, 34), opens: 0 }, { kind: 'lamp', tile: at(50, 50), opens: 0 }] };
  const found = lampsInWater(water, posts, state, 1200);
  assert.equal(found.length, MIRRORS * 3);
  assert.deepEqual([...found.slice(0, 3)], [21.5, 34.5, 1]);
  assert.equal(lampsInWater(new Uint8Array(TILES), posts, state, 1200).length, 0);
});
