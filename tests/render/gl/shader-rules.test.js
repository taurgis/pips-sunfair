/**
 * What a shader of the game may not use (docs/architecture.md section 5). A chip's own compiler can refuse what the
 * browser on the build machine takes, and then nothing of the park is drawn.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { filesIn, root } from '../../helpers/files.mjs';

/** `vec4[4](…)`, also with a length that is filled into the template. */
const ARRAY_CONSTRUCTOR = /\b(?:float|int|uint|bool|[iub]?vec[234]|mat[234](?:x[234])?)\s*\[(?:\d*|\$\{[^}]*\})\]\s*\(/;

test('no shader builds an array with a constructor: a Mali chip refuses that', () => {
  const found = [];
  for (const file of [...filesIn('src', ['.js']), ...filesIn('measure', ['.js'])]) {
    readFileSync(join(root, file), 'utf8').split('\n').forEach((line, n) => {
      if (ARRAY_CONSTRUCTOR.test(line)) found.push(`${file}:${n + 1}`);
    });
  }
  assert.deepEqual(found, [], 'declare the array on its own and set each element');
});
