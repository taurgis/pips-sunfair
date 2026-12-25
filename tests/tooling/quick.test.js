import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { LONG, partsOf, pick, testsFor } from '../../tools/quick.mjs';
import { root } from '../helpers/files.mjs';

const TESTS = [
  'tests/app/game.test.js', 'tests/core/day/plan.test.js', 'tests/core/park/park.test.js',
  'tests/render/gl/painter.test.js', 'tests/tooling/imports.test.js',
];

test('the quick check runs the tests of the folder that changed, and those of the whole repository', () => {
  assert.deepEqual(pick(['src/core/day/plan.js'], TESTS), ['tests/core/day/plan.test.js', 'tests/tooling/imports.test.js']);
  assert.deepEqual(pick(['src/app/sun.js'], TESTS), ['tests/app/game.test.js', 'tests/tooling/imports.test.js']);
  assert.deepEqual(pick(['src/main.js'], TESTS), ['tests/app/game.test.js', 'tests/tooling/imports.test.js']);
  assert.deepEqual(pick(['docs/plan.md'], TESTS), ['tests/tooling/imports.test.js']);
});

test('a change of the contract, the shared facts or the settings runs every test', () => {
  for (const file of ['src/contracts.js', 'src/contracts/picture.js', 'src/shared/iso.js', 'package.json']) {
    assert.deepEqual(pick([file], TESTS), TESTS, file);
  }
});

test('a changed test runs itself, and a tool its own tests', () => {
  assert.equal(testsFor('tests/core/park/park.test.js'), 'tests/core/park/park.test.js');
  assert.equal(testsFor('tools/bake/raster.js'), 'tests/tools/bake/');
  assert.equal(testsFor('art/models/rides/carousel.js'), 'tests/art/models/');
});

test('a long test file runs a part, unless what it measures, the file or a helper beside it changed', () => {
  const all = LONG.map(([file]) => file);
  assert.deepEqual(partsOf(['src/shared/iso.js', 'docs/plan.md']), all);
  const whole = (changed) => all.filter((file) => !partsOf([changed]).includes(file));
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
