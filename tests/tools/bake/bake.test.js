import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { box, cyl, footPoint, group, mesh, rim, role, seat } from '../../../art/kit/index.js';
import { loadModels } from '../../../tools/bake/models.mjs';
import { bake, sourceOf } from '../../../tools/bake/one.mjs';
import { decode, encode } from '../../../tools/bake/png.mjs';
import { folder } from '../../../tools/bake/write.mjs';
import { partOnly } from '../../helpers/part.mjs';
import { CODE_INK, DIRECTIONS, PALETTE, roleNumber } from '../../../src/shared/palette.js';

const post = (width = 0.6, extra = []) => ({
  name: 'test-post',
  set: 'common',
  casts: true,
  frames: {
    e: () => group(mesh([box(width, 0.4, width, 0.05, role('roof1'), [0, 0.2, 0]), cyl(0.05, 0.05, 1, '#fff3dc', [0, 0.9, 0])]), ...extra),
  },
});

test('the list of colours fits in a byte, and each direction has a length of one', () => {
  assert.ok(PALETTE.length <= 256);
  assert.equal(DIRECTIONS.length, 254);
  for (const d of DIRECTIONS) assert.ok(Math.abs(Math.hypot(...d) - 1) < 1e-3);
});

test('a PNG comes back as it went in', () => {
  const data = Uint8Array.from({ length: 30 * 20 * 3 }, (_, i) => (i * 7) % 251);
  assert.deepEqual(decode(encode(data, 30, 20)).data, data);
});

test('the same model gives the same bytes', () => {
  assert.deepEqual(bake(post()).png, bake(post()).png);
});

test('one changed number gives another source', () => {
  assert.notEqual(sourceOf(post(0.6)), sourceOf(post(0.61)));
  assert.equal(sourceOf(post()), bake(post()).json.source);
});

test('a role keeps its number, and the line round it is the ink of that role', () => {
  const { json, png } = bake(post());
  const strip = decode(png);
  const cut = json.frames.e[0];
  const found = new Set();
  for (let y = cut.y; y < cut.y + cut.h; y++) {
    for (let x = cut.x; x < cut.x + cut.w; x++) {
      const [number, code] = strip.data.subarray((y * strip.width + x) * 3);
      found.add(`${number}:${code === CODE_INK ? 'ink' : 'face'}`);
    }
  }
  assert.ok(found.has(`${roleNumber('roof1')}:face`));
  assert.ok(found.has(`${roleNumber('roof1', 'ink')}:ink`));
  assert.equal(json.casts.length, 13);
});

test('seats, rims and the outline are written down', () => {
  const { json } = bake(post(0.6, [seat(0.1, 0.5, 0.2, 0.25, 'straddle'), rim([[0, 1, 0], [0.5, 1, 0]]), footPoint(0.1, 0.1)]));
  assert.deepEqual(json.seats.e, [[0.1, 0.2, 0.5, 0.25, 'straddle']]);
  assert.equal(json.hang.rim[0].length, 2);
  assert.deepEqual(json.hang.foot, [[0.1, 0.1, 0, 0]]);
  assert.ok(json.outline.length > 10);
  assert.ok(json.outline.every(([x, y]) => Math.abs(x) < 0.45 && Math.abs(y) < 0.45));
});

test('a point on the ground outside the outline is refused', () => {
  assert.throws(() => bake(post(0.6, [footPoint(2, 2)])), /outside its outline/);
});

// Also finds a bake that depends on what was baked before it, which `--check` cannot see.
test('the pictures in the repository are what a bake makes now', async () => {
  const models = await loadModels();
  // The rabbit alone takes ten seconds: `npm run quick` leaves it to verify.
  for (const name of partOnly(import.meta.url) ? ['bench', 'teacups'] : ['rabbit', 'bench', 'teacups']) {
    const model = models.get(name);
    const committed = decode(readFileSync(`${folder(model)}/${name}.png`));
    assert.deepEqual(decode(bake(model).png).data, committed.data, name);
  }
});
