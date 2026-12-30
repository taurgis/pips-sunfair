import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ball, group, look, mesh, nub, rod } from '../../../art/kit/index.js';
import { loadModels } from '../../../tools/bake/models.mjs';
import { bake, sourceOf } from '../../../tools/bake/one.mjs';
import { readShape } from '../../../tools/bake/shapes.mjs';
import { endsOf, folder } from '../../../tools/bake/write.mjs';
import { sheetsOf } from '../../../tools/pack/sheets.mjs';
import { partOnly } from '../../helpers/part.mjs';

/** A small horse on a pole, as a ride would move it. */
const horse = () =>
  group(
    mesh([
      nub([0, 0.3, 0], [0.11, 0.1, 0.2], '#fff8ea'),
      ...[-1, 1].flatMap((x) => [-1, 1].map((z) => rod([[x * 0.06, 0.28, z * 0.12], [x * 0.07, 0, z * 0.15]], 0.025, '#e9d3a4', 5))),
      rod([[0, 0, 0.19], [0, 0.8, 0.19]], 0.012, '#2f7de0', 4),
    ]),
  );
const live = (make) => ({ name: 'test-horse', set: 'common', live: true, frames: {}, shapes: { e: make } });

/** For each size the triangles and the points of one shape. */
function sizes(model, key = 'e') {
  const { head, data } = readShape(bake(model).shape);
  return head.shapes[key].lods.map(([from, count, , used]) => ({
    triangles: used / 3,
    points: Array.from({ length: count }, (_, i) => ({
      x: data.readInt16LE(from + i * 12) / 2000,
      height: data.readInt16LE(from + i * 12 + 2) / 2000,
      z: data.readInt16LE(from + i * 12 + 4) / 2000,
      colour: data.readUInt8(from + i * 12 + 7),
    })),
  }));
}

test('a live model is shapes and no pictures', () => {
  const { json, png, shape } = bake(live(horse));
  assert.equal(png, undefined);
  assert.ok(shape);
  assert.deepEqual(json.frames, {});
  assert.equal(json.live, true);
  assert.equal(json.tall, 0.8);
  assert.equal(json.source, sourceOf(live(horse)));
  assert.deepEqual(endsOf(live(horse)), ['json', 'shape.bin']);
  const { sheet, files } = sheetsOf('common', [{ json, shape }]);
  assert.deepEqual(sheet.pages, []);
  assert.deepEqual(files.map(([file]) => file), ['common.shapes2.bin']);
  assert.deepEqual(sheet.packed.at['test-horse'], [0, files[0][1].length]);
});

test('a live model with pictures, or without a shape, is refused', () => {
  assert.throws(() => bake({ ...live(horse), frames: { e: horse } }), /shapes and no frames/);
  assert.throws(() => bake({ ...live(horse), shapes: {} }), /shapes and no frames/);
});

test('a small live part keeps its legs and its pole at the size of the park', () => {
  const [, middle] = sizes(live(horse));
  assert.ok(middle.triangles >= 180, `${middle.triangles}`);
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) assert.ok(middle.points.some((p) => p.height < 0.05 && p.x * x > 0.03 && p.z * z > 0.08), `leg ${x} ${z}`);
  }
  assert.ok(middle.points.some((p) => p.height > 0.75), 'the pole');
});

test('eyes are still there at every size', () => {
  const face = () => group(mesh([ball([0, 0.3, 0], [0.2, 0.2, 0.2], '#fff8ea'), ...look(0.34, 0.19, 0.08, 0.025)]));
  const plain = () => group(mesh([ball([0, 0.3, 0], [0.2, 0.2, 0.2], '#fff8ea')]));
  const skin = sizes(live(plain))[0].points[0].colour;
  for (const [i, { points }] of sizes(live(face)).entries()) {
    const eyes = points.filter((p) => p.colour !== skin);
    for (const s of [-1, 1]) assert.ok(eyes.some((p) => p.x * s > 0.05), `size ${i}: the eye at ${s}`);
  }
});

test('a body says where its hat goes, and keeps enough triangles for its ears and paws', async () => {
  const rabbit = (await loadModels()).get('rabbit');
  // Baking it takes ten seconds: `npm run quick` reads the committed file, which shapes.test.js holds equal to a bake.
  const { head } = readShape(partOnly(import.meta.url) ? readFileSync(`${folder(rabbit)}/rabbit.shape.bin`) : bake(rabbit).shape);
  for (const [key, shape] of Object.entries(head.shapes)) {
    assert.equal(shape.head.length, 4, key);
    assert.ok(shape.lods[1][3] / 3 >= 290, `${key}: ${shape.lods[1][3] / 3}`);
  }
});

test('every visitor has a shape to stand and to sit with', async () => {
  for (const model of (await loadModels()).values()) {
    if (model.set !== 'visitors') continue;
    const keys = Object.keys(model.shapes);
    for (const way of ['stand', 'sit']) assert.ok(keys.some((k) => k.endsWith(`.${way}`)), `${model.name} ${way}`);
  }
});
