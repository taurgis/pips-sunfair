/** @file The rods of the park on the ride: round, in the same place and colour, and without the park's ink. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { roundRods } from '../../../src/render/along/rods.js';
import { createTris } from '../../../src/render/gl/tris.js';
import { createBrush } from '../../../src/render/track/ribbon.js';

const corners = (data) => Array.from({ length: data.length / 12 }, (_, i) => ({
  p: [...data.subarray(i * 12, i * 12 + 3)], off: [...data.subarray(i * 12 + 3, i * 12 + 6)], colour: [...data.subarray(i * 12 + 6, i * 12 + 9)],
}));

function laid(draw) {
  const tris = createTris();
  draw(createBrush(tris));
  return { flat: tris.data(), round: corners(roundRods(tris.data())) };
}

test('a rod with ink becomes one rod in its colour, round its own middle line', () => {
  const bend = [[1, 2, 3], [1.5, 2.2, 3], [2, 2.2, 3.4]];
  const { round } = laid((brush) => brush.rod(bend, 0.02, '#ff0000', '#000000'));
  // two pieces of four sides, and a lid at each end
  assert.equal(round.length, (2 * 4 + 2) * 6);
  for (const { p, off, colour } of round) {
    assert.deepEqual(colour, [1, 0, 0]);
    assert.ok(Math.hypot(...off) > 0.02 && Math.hypot(...off) < 0.025);
    assert.ok(bend.some((one) => Math.hypot(one[0] - p[0], one[1] - p[1], one[2] - p[2]) < 1e-4), `off the line: ${p}`);
  }
});

test('a post, which the park lays for each side it is seen from, is one rod on the ride', () => {
  const { flat, round } = laid((brush) => brush.rod([[1, 0, 2], [1.1, 1.5, 2]], 0.034, '#ff0000', '#000000'));
  assert.equal(flat.length, 6 * 6 * 12);
  assert.equal(round.length, (4 + 2) * 6);
});

test('rails that the park lays crosswise are one rod on the ride', () => {
  const bend = [[1, 2, 3], [1.5, 2.2, 3], [2, 2.2, 3.4]];
  const { round } = laid((brush) => brush.rod(bend, 0.02, '#ff0000', '#000000', undefined, true));
  assert.equal(round.length, (2 * 4 + 2) * 6);
});

test('a rod along the height, one without ink and a flat face are all there', () => {
  const { round } = laid((brush) => {
    brush.rod([[0, 0, 0], [0, 1, 0]], 0.02, '#ff0000', '#000000');
    brush.rod([[2, 0, 0], [3, 0, 0]], 0.01, '#00ff00');
    brush.face([0, 0, 1], [1, 0, 1], [1, 0, 2], [0, 0, 2], '#0000ff');
  });
  assert.equal(round.length, 2 * (4 + 2) * 6 + 6);
  assert.equal(round.filter((one) => Math.hypot(...one.off) === 0).length, 6);
  assert.ok(round.every((one) => [...one.p, ...one.off].every(Number.isFinite)));
});
