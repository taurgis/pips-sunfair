import test from 'node:test';
import assert from 'node:assert/strict';
import { inkNumbers } from '../../../src/render/gl/ink.js';
import { INNER, OUTLINE } from '../../../tools/bake/colours.mjs';
import { PALETTE } from '../../../src/shared/palette.js';

test('the ink of what moves live is the ink of the baked pictures', () => {
  const made = inkNumbers();
  for (let n = 1; n < PALETTE.length; n++) {
    assert.equal(made[n * 4], OUTLINE[n], `outline of colour ${n}`);
    assert.equal(made[n * 4 + 1], INNER[n], `inner line of colour ${n}`);
  }
});
