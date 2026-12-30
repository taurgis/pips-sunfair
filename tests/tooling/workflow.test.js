/** @file GitHub runs `npm run verify` in parts, over more than one job. No part may get lost, and the page waits for all. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { root } from '../helpers/files.mjs';

const read = (file) => readFileSync(join(root, file), 'utf8');
const { scripts } = JSON.parse(read('package.json'));
const workflow = read('.github/workflows/deploy.yml');
const runs = workflow.split('\n').flatMap((line) => /^\s*(?:- )?run: (.+)$/.exec(line)?.[1] ?? []);

/** The unit tests are not run through npm there: the share of a runner has to stand before the files. */
const SHARE = / --test-shard=\$\{\{ matrix\.shard \}\}\/(\d+)/;

test('every step of `npm run verify` runs on GitHub', () => {
  for (const step of scripts.verify.split(' && ')) {
    const found = step === 'npm run test' ? runs.some((run) => run.replace(SHARE, '') === scripts.test) : runs.includes(step);
    assert.ok(found, `no job of the workflow runs "${step}"`);
  }
});

test('the runners of the unit tests share out all of them', () => {
  const [, count] = runs.map((run) => SHARE.exec(run)).find(Boolean);
  const shards = Array.from({ length: Number(count) }, (_, i) => i + 1).join(', ');
  assert.ok(workflow.includes(`shard: [${shards}]`), `there are not ${count} runners`);
});

test('the page waits for every job', () => {
  const jobs = [...workflow.slice(workflow.indexOf('\njobs:')).matchAll(/^ {2}(\w[\w-]*):$/gm)].map((match) => match[1]);
  const [, needs] = /needs: \[([^\]]+)\]/.exec(workflow);
  assert.deepEqual(needs.split(', ').sort(), jobs.filter((job) => job !== 'deploy').sort());
});
