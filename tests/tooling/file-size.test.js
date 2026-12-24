import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { filesIn, root } from '../helpers/files.mjs';

const LINES = 400;
const WIDTH = 160;

const files = ['src', 'art/models', 'tools', 'tests', 'measure']
  .flatMap((dir) => filesIn(dir, ['.js', '.mjs', '.css', '.html']))
  .concat('index.html', 'vite.config.js');
const linesOf = (file) => readFileSync(join(root, file), 'utf8').replace(/\n$/, '').split('\n');

test(`no file is longer than ${LINES} lines`, () => {
  assert.deepEqual(files.filter((file) => linesOf(file).length > LINES), []);
});

test(`no line is longer than ${WIDTH} characters`, () => {
  const wide = files.flatMap((file) => linesOf(file)
    .map((line, i) => (line.length > WIDTH ? `${file}:${i + 1} (${line.length})` : null))
    .filter(Boolean));
  assert.deepEqual(wide, []);
});
