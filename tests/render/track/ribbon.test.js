/** @file A post is seen whole from all four sides of the park; a rail is laid as it always was. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createTris } from '../../../src/render/gl/tris.js';
import { createBrush, cross, dot, EYES, sub, unit } from '../../../src/render/track/ribbon.js';

/** The quads of what was drawn: where its corners are and what colour it has. */
function quads(points, half = 0.04) {
  const tris = createTris();
  createBrush(tris).rod(points, half, '#ff0000', '#000000');
  const data = tris.data();
  return Array.from({ length: data.length / 72 }, (_, q) => {
    const corner = (i) => [0, 1, 2].map((k) => data[(q * 6 + i) * 12 + k] + data[(q * 6 + i) * 12 + 3 + k]);
    return { corners: [0, 1, 2, 5].map(corner), red: data[q * 72 + 6] === 1, middle: [...data.subarray(q * 72, q * 72 + 3)] };
  });
}

/** How wide a quad is seen from `eye`, across the post. */
function seen(quad, eye) {
  const across = unit(cross([0, 1, 0], eye));
  const at = quad.corners.map((c) => dot(c, across));
  return Math.max(...at) - Math.min(...at);
}

test('from each of the four sides a post has its colour as wide as it is, before its ink', () => {
  const drawn = quads([[2, 0, 3], [2, 1.5, 3]]);
  for (const eye of EYES) {
    const front = drawn.filter((quad) => quad.red && seen(quad, eye) > 0.079);
    const ink = drawn.filter((quad) => !quad.red && seen(quad, eye) > 0.079);
    assert.ok(front.length && ink.length, `nothing to see from ${eye}`);
    const nearest = (list) => Math.max(...list.map((quad) => dot(sub(quad.middle, [2, 0, 3]), eye)));
    assert.ok(nearest(front) > nearest(ink) + 0.01, `the ink is in front from ${eye}`);
  }
});

test('the rails of a looping are asked to be seen from all sides', () => {
  const tris = createTris();
  createBrush(tris).rod([[0, 0, 0], [0.5, 0.2, 0], [1, 0.8, 0]], 0.02, '#ff0000', '#000000', undefined, true);
  assert.equal(tris.data().length / 72, 2 * 6);
});

test('a rail and a level beam are one ribbon and its ink', () => {
  assert.equal(quads([[0, 1, 0], [1, 1, 0]]).length, 2);
  assert.equal(quads([[0, 0, 0], [0.1, 1, 0], [0.2, 2, 0]]).length, 4);
});
