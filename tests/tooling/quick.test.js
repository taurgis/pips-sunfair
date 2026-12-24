import test from 'node:test';
import assert from 'node:assert/strict';
import { pick, testsFor } from '../../tools/quick.mjs';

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
