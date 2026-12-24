/** A stroke over the ground becomes tiles that somebody can walk along. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { thinned, tilesAlong } from '../../src/input/line.js';
import { xyOf } from '../../src/shared/iso.js';

test('tiles that follow each other share an edge, also across a fast or slanted stroke', () => {
  const tiles = tilesAlong([[10.5, 10.5], [14.2, 13.8], [14.9, 9.1]]).map(xyOf);
  assert.deepEqual(tiles[0], [10, 10]);
  assert.deepEqual(tiles.at(-1), [14, 9]);
  for (let i = 1; i < tiles.length; i++) {
    const near = tiles.slice(0, i).some(([x, y]) => Math.abs(x - tiles[i][0]) + Math.abs(y - tiles[i][1]) === 1);
    assert.ok(near, `${tiles[i]} touches what was drawn before`);
  }
  assert.equal(new Set(tiles.map(String)).size, tiles.length);
});

test('a stroke off the island is left out, and a coaster line loses the points that hardly go further', () => {
  assert.deepEqual(tilesAlong([[-3, 2.5], [1.5, 2.5]]).map(xyOf), [[0, 2], [1, 2]]);
  assert.deepEqual(thinned([[1, 1], [1.1, 1], [1.3, 1], [1.31, 1], [2, 1]]), [[1, 1], [1.3, 1], [2, 1]]);
});
