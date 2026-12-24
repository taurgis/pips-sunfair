import test from 'node:test';
import assert from 'node:assert/strict';
import { JOBS, run } from '../../../tools/clip/jobs.mjs';

/** A small part of `npm run clip`: one fair, and a thrown park in which something once went wrong. */
for (const name of ['fair 8', 'thrown 33']) {
  test(`nobody through anybody or anything, and nothing changes before a change: ${name}`, () => {
    const found = run(JOBS.find((job) => job.name === name));
    assert.deepEqual([found.near, found.inside, found.step, found.line, found.changed], [0, 0, 0, 0, 0], found.examples.join('\n'));
  });
}
