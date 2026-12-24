/** @file The table that a pixel looks its light up in. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CODES, fillLight } from '../../../src/render/gl/light-table.js';
import { lightAt } from '../../../src/render/sky/index.js';
import { DIRECTIONS } from '../../../src/shared/palette.js';

const table = (t) => {
  const bytes = new Uint8Array(CODES * 2 * 4);
  fillLight(bytes, lightAt(t));
  return bytes;
};
const colour = (bytes, row, code) => [...bytes.subarray((row * CODES + code) * 4, (row * CODES + code) * 4 + 3)];

test('nothing is brighter in the shadow than in the sun', () => {
  for (const t of [0, 500, 1180]) {
    const bytes = table(t);
    for (let code = 0; code < CODES; code++) {
      colour(bytes, 1, code).forEach((v, k) => assert.ok(v <= colour(bytes, 0, code)[k], `tick ${t}, code ${code}`));
    }
  }
});

// As the sketch had it, whose pictures only held directions that look up: else the bottom of every tree goes dark.
test('a face that looks down gets the light of one that looks as much up', () => {
  const { sky } = lightAt(500);
  const bytes = table(500);
  let checked = 0;
  DIRECTIONS.forEach(([, up], i) => {
    if (up >= -0.05) return;
    checked++;
    colour(bytes, 1, i + 2).forEach((v, k) => assert.equal(v, Math.round(sky[k] * (0.86 - 0.14 * up) * 127.5)));
  });
  assert.ok(checked > 0);
});

test('a lamp and an ink line are lit as something that faces up', () => {
  const bytes = table(500);
  assert.deepEqual(colour(bytes, 0, 0), colour(bytes, 0, 1));
  assert.deepEqual(colour(bytes, 0, 1), colour(bytes, 0, 2));
});
