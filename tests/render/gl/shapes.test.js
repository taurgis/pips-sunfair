import test from 'node:test';
import assert from 'node:assert/strict';
import { createShapes } from '../../../src/render/gl/shapes.js';

/** A graphics context that only takes what it is given. */
const gl = new Proxy({}, { get: () => () => ({}) });

/** A `.shape.bin` of one triangle, in bytes, as tools/bake writes it. */
function shapeFile() {
  const size = [0, 3, 36, 3];
  const head = JSON.stringify({ name: 'kite', shapes: { e: { centre: [0, 0.5, 0], radius: 0.5, lods: [size, size, size] } } });
  const text = new TextEncoder().encode(head.padEnd(Math.ceil(head.length / 4) * 4));
  const out = new Uint8Array(8 + text.length + 44);
  const view = new DataView(out.buffer);
  view.setUint32(0, 0x50534831, false);
  view.setUint32(4, text.length, true);
  out.set(text, 8);
  [0, 1, 2].forEach((i) => view.setUint16(8 + text.length + 36 + i * 2, i, true));
  return out.buffer;
}

test('the shapes of a set that keeps them in one file are cut out of it, and the file is brought once', async () => {
  const one = shapeFile();
  const all = new Uint8Array(one.byteLength * 2);
  all.set(new Uint8Array(one), one.byteLength);
  const asked = [];
  const shapes = createShapes(gl, {
    shape: async (model) => (asked.push(model), null),
    file: async (name) => (asked.push(name), all.buffer),
  });
  await shapes.request('kite');
  assert.equal(shapes.find('kite', 'e'), null, 'nothing is known before the set is loaded');
  shapes.register({ file: 'sky.shapes.bin', at: { kite: [one.byteLength, one.byteLength] } });
  await shapes.request('kite');
  const found = shapes.find('kite', 'e');
  assert.equal(found.radius, 0.5);
  assert.deepEqual(shapes.size(found, 0), { from: 0, blocks: 1, triangles: 1 });
  assert.deepEqual(asked, ['kite', 'sky.shapes.bin']);
});
