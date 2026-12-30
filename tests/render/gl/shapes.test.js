import test from 'node:test';
import assert from 'node:assert/strict';
import { cornersOf, createShapes, pointsOf } from '../../../src/render/gl/shapes.js';
import { createStrip } from '../../../src/render/gl/strip.js';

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
  const shapes = createShapes(gl, { file: async (name) => (asked.push(name), all.buffer) });
  await shapes.request('kite');
  assert.equal(shapes.find('kite', 'e'), null, 'nothing is known before the set is loaded');
  shapes.register({ file: 'sky.shapes.bin', at: { kite: [one.byteLength, one.byteLength] } });
  await shapes.request('kite');
  const found = shapes.find('kite', 'e');
  assert.equal(found.radius, 0.5);
  assert.deepEqual(shapes.size(found, 0), { points: 0, from: 0, blocks: 1, triangles: 1 });
  assert.deepEqual(shapes.size(found, 1), { points: 3, from: 1, blocks: 1, triangles: 1 }, 'each size behind the one before');
  assert.deepEqual(asked, ['sky.shapes.bin']);
});

/** The same triangle as it is sent ('PSH2'): three points at x, height and y, and the corners 0, 1, 2. */
function sentFile() {
  const size = [0, 3, 36, 3];
  const head = JSON.stringify({ name: 'kite', shapes: { e: { centre: [0, 0.5, 0], radius: 0.5, lods: [size, size, size] } } });
  const text = new TextEncoder().encode(head.padEnd(Math.ceil(head.length / 4) * 4));
  const out = new Uint8Array(8 + text.length + 44);
  const view = new DataView(out.buffer);
  view.setUint32(0, 0x50534832, false);
  view.setUint32(4, text.length, true);
  out.set(text, 8);
  const data = 8 + text.length;
  // x: 5, -2, -2, so steps of 5, -7, 0: zigzag 10, 13, 0. Height and y stay 0. Then the part of each point.
  out.set([10, 13, 0], data);
  out.set([1, 2, 3], data + 6 * 3);
  // Each corner is the next new point, so none lies under it.
  return out.buffer;
}

test('a file as it is sent is put back where it lies before it is read, one model after the other', async () => {
  const one = sentFile();
  const all = new Uint8Array(one.byteLength * 2);
  all.set(new Uint8Array(one), 0);
  all.set(new Uint8Array(one), one.byteLength);
  const shapes = createShapes(gl, { file: async () => all.buffer });
  shapes.register({ file: 'sky.shapes2.bin', at: { kite: [0, one.byteLength], lark: [one.byteLength, one.byteLength] } });
  await Promise.all([shapes.request('kite'), shapes.request('lark')]);
  for (const model of ['kite', 'lark']) {
    const found = shapes.find(model, 'e');
    const list = pointsOf(found.data, 0, 3);
    assert.deepEqual([0, 4, 8].map((i) => (list[i] << 16) >> 16), [5, -2, -2], model);
    assert.deepEqual([1, 5, 9].map((i) => list[i] & 255), [0, 0, 0]);
    assert.deepEqual([1, 5, 9].map((i) => (list[i] >>> 16) & 255), [1, 2, 3], model);
    assert.deepEqual([...cornersOf(found.data, 36, 3).subarray(0, 3)], [0, 1, 2]);
  }
});

test('many models are read with few pauses: each pause waits for a picture of the park', async (t) => {
  const one = sentFile();
  const names = Array.from({ length: 60 }, (_, i) => `kite${i}`);
  const all = new Uint8Array(one.byteLength * names.length);
  names.forEach((_, i) => all.set(new Uint8Array(sentFile()), i * one.byteLength));
  // Each model takes a millisecond to read.
  let now = 0;
  t.mock.method(performance, 'now', () => now++);
  const pauses = t.mock.method(globalThis, 'setTimeout');
  const shapes = createShapes(gl, { file: async () => all.buffer });
  shapes.register({ file: 'sky.shapes2.bin', at: Object.fromEntries(names.map((name, i) => [name, [i * one.byteLength, one.byteLength]])) });
  await Promise.all(names.map((name) => shapes.request(name)));
  assert.ok(names.every((name) => shapes.find(name, 'e')), 'all are there');
  const count = pauses.mock.callCount();
  assert.ok(count >= 1 && count <= 3, `${count} pauses for 60 ms of reading`);
});

test('shapes that did not come are asked for again by who asks once more, and no frame does that', async (t) => {
  t.mock.method(console, 'warn', () => {});
  const good = shapeFile();
  // No answer, a file that is gone, one that broke off, and then the file.
  const answers = [() => { throw new TypeError('Failed to fetch'); }, () => null, () => good.slice(0, 20), () => good];
  const asked = [];
  const shapes = createShapes(gl, { file: async (name, fresh) => (asked.push([name, fresh]), answers[asked.length - 1]()) });
  shapes.register({ file: 'sky.shapes2.bin', at: { kite: [0, good.byteLength] } });
  for (let i = 1; i <= 3; i++) {
    await shapes.request('kite', i > 1);
    assert.equal(shapes.has('kite'), false);
    assert.equal(shapes.find('kite', 'e'), null);
    await new Promise((done) => { setTimeout(done); });
    assert.equal(asked.length, i, 'drawing asks for nothing');
  }
  await shapes.request('kite');
  assert.equal(shapes.has('kite'), true);
  assert.equal(shapes.find('kite', 'e').radius, 0.5);
  await shapes.request('kite', true);
  assert.deepEqual(asked.map(([, fresh]) => fresh), [false, true, true, false], 'what is here is not asked for again');
});

test('who waits for a set finds its shapes there, also when somebody else asks for the same set meanwhile', async () => {
  const good = shapeFile();
  let asked = 0;
  let come = (_bytes) => {};
  const shapes = createShapes(gl, { file: () => (asked++, new Promise((done) => { come = done; })) });
  const where = { file: 'sky.shapes2.bin', at: { kite: [0, good.byteLength] } };
  const load = async () => {
    shapes.register(where);
    await shapes.request('kite');
    return shapes.has('kite');
  };
  const first = load();
  const second = load();
  come(good);
  assert.deepEqual(await Promise.all([first, second]), [true, true]);
  assert.equal(asked, 1);
});

test('a point is its 12 bytes in one texel, and corners fill whole blocks with triangles that are nothing', () => {
  const bytes = new Uint8Array(3 + 12 + 6);
  const view = new DataView(bytes.buffer, 3);
  [-2000, 1000, 500].forEach((value, i) => view.setInt16(i * 2, value, true));
  bytes.set([2, 37, 127, 0, 0x81, 1], 3 + 6);
  [0, 0, 0].forEach((n, i) => view.setUint16(12 + i * 2, n, true));
  const [x, y, z, rest] = pointsOf(bytes, 3, 1);
  assert.deepEqual([(x << 16) >> 16, x >> 16, (y << 16) >> 16, y >>> 24, rest], [-2000, 1000, 500, 37, 0]);
  assert.equal(z, 0x0181007f, 'the normal and whether it is a lamp');
  assert.equal(cornersOf(bytes, 15, 3).length, 96);
});

test('a strip sends a piece row by row, and everything again when it grows', () => {
  const sent = [];
  const record = new Proxy({ texSubImage2D: (...a) => sent.push([a[2], a[3], a[4], a[5], a[9]]) }, { get: (own, name) => own[name] ?? (() => ({})) });
  const strip = createStrip(record, { width: 8, rows: 2, format: 1, layout: 2, type: 3, numbers: 1, bytes: 2 });
  assert.equal(strip.add(5, () => new Uint16Array(5)), 0);
  assert.equal(strip.bytes, 8 * 2 * 2);
  sent.length = 0;
  assert.equal(strip.add(10, () => new Uint16Array(10)), 5);
  assert.deepEqual(sent, [[5, 0, 3, 1, 0], [0, 1, 7, 1, 3]], 'the rest of the row, then the next');
  sent.length = 0;
  assert.equal(strip.add(16, () => new Uint16Array(16)), 15);
  assert.equal(strip.bytes, 8 * 4 * 2);
  assert.equal(sent.reduce((sum, [, , wide, high]) => sum + wide * high, 0), 31, 'all three pieces');
});
