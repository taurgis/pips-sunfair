/** @file The light of each moment of the day. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lightAt } from '../../../src/render/sky/index.js';

test('the day starts light and ends in the night', () => {
  assert.equal(lightAt(0).night, 0);
  assert.equal(lightAt(1200).night, 1);
  assert.ok(lightAt(1060).night > 0.3 && lightAt(1060).night < 0.6);
});

test('the sun is a direction above the ground that goes from right to left', () => {
  for (let t = 0; t <= 1200; t += 50) {
    const { dir } = lightAt(t);
    assert.ok(Math.abs(Math.hypot(...dir) - 1) < 1e-9, `${t}`);
    assert.ok(dir[1] > 0, `${t}`);
  }
  assert.ok(lightAt(0).dir[0] - lightAt(0).dir[2] > 0);
  assert.ok(lightAt(1100).dir[0] - lightAt(1100).dir[2] < 0);
});

test('a warm day is yellower, a rainy day is darker and wet', () => {
  const plain = lightAt(400);
  const warm = lightAt(400, 'warm');
  const rain = lightAt(400, 'rain');
  assert.ok(warm.sun[0] > plain.sun[0] && warm.sun[2] < plain.sun[2]);
  assert.ok(rain.sun.every((v, k) => v < plain.sun[k]));
  assert.equal(rain.wet, 1);
  assert.equal(lightAt(400, 'rain', { rain: 0, wet: 0.5 }).wet, 0.5);
});
