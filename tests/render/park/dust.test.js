/** @file The line of a finger is whole, however long it is. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createDust } from '../../../src/render/park/dust.js';

/** Rows to and fro over the island, `rows` long sides of 40 tiles each. */
const toAndFro = (rows) => Array.from({ length: rows }, (_, k) => (k % 2 ? [[52, 10 + k], [12, 10 + k]] : [[12, 10 + k], [52, 10 + k]])).flat();

test('a long line has its white middle, and its gold, up to its end', () => {
  for (const rows of [2, 12, 40]) {
    const line = /** @type {[number, number][]} */ (toAndFro(rows));
    const [x, y] = line.at(-1);
    for (const busy of [false, true]) {
      const dust = createDust();
      dust.line(line, busy);
      const specks = dust.specks(0, true);
      // the last speck of all is a middle one, at the end of the line
      const [u, , v, size] = specks.subarray(specks.length - 8);
      assert.ok(size < 9, `${rows} rows: a middle speck comes last`);
      assert.ok(Math.hypot(u - x, v - y) < 1, `${rows} rows${busy ? ', busy' : ''}: it ends at ${u.toFixed(1)}, ${v.toFixed(1)}`);
    }
  }
});
