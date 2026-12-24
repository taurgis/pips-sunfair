/** Nothing of the game this one was copied from is left in what is shipped. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { filesIn, root } from '../helpers/files.mjs';

const OLD = /\bburrows?\b|pips?-burrow|pip[’']s (burrow|penguins|starfish)|pips-(penguins|starfish)|molshoop/i;
/** The credit for the code, and the comment in a contract that says where types come from. */
const CREDIT = /Pip[’']s (Burrow|Penguins|Starfish)|pips-(burrow|penguins|starfish)/;

const credited = (file) => file.startsWith('src/contracts') || file.endsWith('THIRD_PARTY_NOTICES.txt');
const found = (file, line) => OLD.test(line) && !(CREDIT.test(line) && credited(file));

test('no name or thing of the other game in src/, public/ or index.html', () => {
  const files = ['index.html', ...filesIn('src', ['.js', '.css', '.html']), ...filesIn('public', ['.js', '.txt', '.svg', '.html'])];
  const left = files.flatMap((file) => readFileSync(join(root, file), 'utf8').split('\n')
    .filter((line) => found(file, line))
    .map((line) => `${file}: ${line.trim()}`));
  assert.deepEqual(left, []);
});

test('the check itself notices a left-over, and not the words of this game', () => {
  for (const line of ['Pip’s Burrow', 'pips-burrow', 'the key pip-burrow.v1', 'a burrow']) assert.ok(found('src/a.js', line), line);
  for (const line of ['a mole and a hill', 'a tunnel on the coaster', 'a penguin']) assert.ok(!found('src/a.js', line), line);
});
