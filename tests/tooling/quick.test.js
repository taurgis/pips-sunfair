import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { partsOf } from 'pips-engine/check/quick.mjs';
import { LONG } from '../../tools/quick.mjs';
import { root } from '../helpers/files.mjs';

test('a long test file runs a part, unless what it measures, the file or a helper beside it changed', () => {
  const all = LONG.map(([file]) => file);
  assert.deepEqual(partsOf(['src/shared/iso.js', 'docs/plan.md'], LONG), all);
  const whole = (changed) => all.filter((file) => !partsOf([changed], LONG).includes(file));
  const park = ['tests/core/park/random.test.js', 'tests/core/park/gifts.test.js', 'tests/core/park/water.test.js'];
  for (const dir of ['park', 'coaster']) assert.deepEqual(whole(`src/core/${dir}/index.js`), [...park, 'tests/core/train/park.test.js'], dir);
  const rails = 'tests/core/train/park.test.js';
  const day = 'tests/core/train/day.test.js';
  assert.deepEqual(whole('src/core/day/index.js'), [day]);
  assert.deepEqual(whole('src/core/train/index.js'), [...park, day, rails, 'tests/render/trains/train.test.js']);
  assert.deepEqual(whole('tests/core/park/parks.js'), park);
  assert.deepEqual(whole('tests/core/park/random.test.js'), ['tests/core/park/random.test.js']);
  assert.deepEqual(whole('tests/core/park/park.test.js'), []);
});

test('every long test file is there and asks whether it runs a part', () => {
  for (const [file] of LONG) assert.ok(readFileSync(join(root, file), 'utf8').includes('partOnly(import.meta.url)'), file);
});
