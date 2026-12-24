import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { glowing, group, mesh, nub } from '../../../art/kit/index.js';
import { loadModels } from '../../../tools/bake/models.mjs';
import { bake } from '../../../tools/bake/one.mjs';
import { decode } from '../../../tools/bake/png.mjs';
import { readShape } from '../../../tools/bake/shapes.mjs';
import { LAMP, takeApart } from '../../../tools/bake/triangles.mjs';
import { folder } from '../../../tools/bake/write.mjs';
import { CODE_LAMP } from '../../../src/shared/palette.js';

/** How many pixels of the pictures glow. A shadow has its own numbers. */
function lit({ json, png }) {
  if (!png) return 0; // a live model has no pictures
  const { data, width } = decode(png);
  let n = 0;
  for (const { x, y, w, h } of [...Object.values(json.frames).flat(), ...(json.floor ?? [])]) {
    for (let v = y; v < y + h; v++) {
      for (let i = (v * width + x) * 3; i < (v * width + x + w) * 3; i += 3) n += data[i] > 0 && data[i + 1] === CODE_LAMP;
    }
  }
  return n;
}
/** How many points of a shape glow. */
function litPoints(bytes) {
  const { head, data } = readShape(bytes);
  let n = 0;
  for (const { lods } of Object.values(head.shapes)) {
    for (const [from, count] of lods) for (let i = 0; i < count; i++) n += data[from + i * 12 + 11];
  }
  return n;
}

const ball = (colour) => ({
  name: 'ball',
  set: 'common',
  sketch: true,
  frames: { e: () => group(mesh([nub([0, 0.5, 0], [0.4, 0.4, 0.4], colour)])) },
});

test('no colour glows by itself, and what is named a lamp does', () => {
  for (const colour of ['#ffd23e', '#ffe08a', '#ffd27a', '#ffe06b']) {
    const plain = bake(ball(colour));
    assert.equal(lit(plain), 0, colour);
    assert.equal(litPoints(plain.shape), 0, colour);
    const lamp = bake(ball(glowing(colour)));
    assert.ok(lit(lamp) > 100, colour);
    assert.ok(litPoints(lamp.shape) > 0, colour);
  }
});

/** Whether any frame or shape of a model has a part that is named a lamp. */
const names = (model) =>
  [...Object.values(model.frames), ...Object.values(model.shapes ?? {})].some((make) => takeApart(make()).flags.some((f) => f & LAMP));

test('every baked model that glows has a part that is named a lamp', async () => {
  for (const model of (await loadModels()).values()) {
    if (model.flat) continue;
    const file = `${folder(model)}/${model.name}`;
    const baked = { json: JSON.parse(readFileSync(`${file}.json`, 'utf8')), png: model.live ? null : readFileSync(`${file}.png`) };
    if (!lit(baked) && !litPoints(readFileSync(`${file}.shape.bin`))) continue;
    assert.ok(names(model), `${model.name} glows, and no part of it is named a lamp (glowing)`);
  }
});
