/** @file What one item brings with it: its floor, its shadow and the glow of its lamps. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { derive } from '../../../src/render/gl/layers.js';
import { HOW } from '../../../src/render/gl/sprite-shaders.js';

const MODEL = { cast: 3, floor: 9, lantern: true, lamps: [[0.5, 0.25, 1, 2]] };

function added(how, info = MODEL) {
  const got = { main: [], floor: [], cast: [], glow: [] };
  const into = Object.fromEntries(Object.entries(got).map(([kind, list]) => [kind, { add: (...args) => list.push(args) }]));
  derive(into, { of: () => info }, new Float32Array([1, 4, 0, 5, 0.5, how, 2]), 0);
  return got;
}

test('a model with a baked shadow, a floor and a lamp brings all of them', () => {
  const got = added(0);
  assert.equal(got.main.length, 1);
  assert.equal(got.main[0][5], HOW.casts | HOW.lantern);
  assert.deepEqual(got.floor[0].slice(0, 5), [4, 0, 5, 0.5, 9]);
  assert.equal(got.cast.length, 1);
  assert.deepEqual(got.glow[0].slice(0, 4), [4.5, 1, 5.25, 2]);
});

test('a lamp glows on the ground and lights what stands near it, upright, but not through a ghost', () => {
  const [ground, upright] = added(0).glow;
  assert.equal(ground[5], 0, 'the glow on the ground lies flat');
  assert.deepEqual(upright.slice(0, 4), [4.5, 0.5, 5.25, 2]);
  assert.equal(upright[5], 2, 'as high as it is wide');
  assert.equal(added(HOW.sheer).glow.length, 1);
});

test('without a shadow and seen through there is no baked shadow', () => {
  assert.equal(added(HOW.noShadow).cast.length, 0);
  assert.equal(added(HOW.sheer).cast.length, 0);
});

test('a model that is not loaded is left out', () => {
  assert.equal(added(0, null).main.length, 0);
});
