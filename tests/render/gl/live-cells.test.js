/** Where the rides lie in the small picture: it grows with the park, and no ride is ever drawn in part. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { packCells } from '../../../src/render/gl/live-cells.js';

const cell = (w, h, far = 0) => ({ w, h, x: -1, y: -1, far });
const apart = (a, b) => a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;

function sound(cells, { width, height }, side) {
  assert.ok(width <= side && height <= side, `${width} x ${height} in ${side}`);
  for (const one of cells) assert.ok(one.x >= 0 && one.y >= 0 && one.x + one.w <= width && one.y + one.h <= height, 'a cell is whole');
  for (let i = 0; i < cells.length; i++) for (let j = i + 1; j < cells.length; j++) assert.ok(apart(cells[i], cells[j]), `${i} and ${j}`);
}

test('a few small rides keep the narrow picture, a wide one takes a wider picture', () => {
  const small = [cell(200, 180), cell(300, 200), cell(250, 100)];
  const narrow = packCells(small, 2048);
  assert.equal(narrow.width, 512);
  sound(small, narrow, 2048);
  const wide = [cell(700, 300), cell(200, 180)];
  const made = packCells(wide, 2048);
  assert.equal(made.width, 1024);
  sound(wide, made, 2048);
});

test('a large park gets a higher picture than any before, and loses no ride', () => {
  // More rows than a picture of 1024 has: twenty rides and more, at full size.
  const cells = Array.from({ length: 24 }, (_, i) => cell(520 + (i % 3) * 40, 180 + (i % 5) * 20, i));
  const made = packCells(cells, 2048);
  assert.equal(cells.length, 24);
  assert.ok(made.height > 1024);
  sound(cells, made, 2048);
});

test('a high picture is made wider, so that it fits and takes no more room than it must', () => {
  // One in each narrow row would be 7200 high; four beside each other fill their rows.
  const cells = Array.from({ length: 24 }, (_, i) => cell(500, 300, i));
  const made = packCells(cells, 2048);
  assert.ok(made.width >= 1024);
  assert.equal(cells.length, 24);
  assert.ok(made.width * made.height <= 24 * 500 * 300 * 1.1, `${made.width} x ${made.height}`);
  sound(cells, made, 2048);
});

test('what a small device cannot hold stays out whole, the farthest from the middle first', () => {
  const cells = Array.from({ length: 40 }, (_, i) => cell(400, 300, (i * 17) % 40));
  const made = packCells(cells, 1024);
  sound(cells, made, 1024);
  assert.equal(cells.length, 6);
  assert.deepEqual(cells.map((one) => one.far), [0, 1, 2, 3, 4, 5]);
});

test('a ride with no room does not keep a lower one behind it out', () => {
  const cells = [cell(900, 300, 2), cell(900, 600, 1), cell(900, 600, 0)];
  const made = packCells(cells, 1024);
  sound(cells, made, 1024);
  assert.deepEqual(cells.map((one) => one.far), [0, 2]);
});
