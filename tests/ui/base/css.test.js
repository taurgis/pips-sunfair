/** Two things that only an older Safari or Korean words show, so a browser test never does (docs/lessons.md). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = (name) => readFileSync(new URL(`../../../src/ui/base/${name}`, import.meta.url), 'utf8');
/** A style sheet that `ui/base/index.css` takes from pips-engine. */
const shared = (name) => readFileSync(new URL(import.meta.resolve(`pips-engine/ui/base/${name}`)), 'utf8');

test('a button stretches what is in it, also before Safari 26', () => {
  assert.match(shared('buttons.css'), /^button \{ align-items: stretch; \}$/m);
});

test('Korean words stay whole where a component lets a word break', () => {
  assert.match(css('variables.css'), /^@import 'pips-engine\/ui\/base\/variables\.css';$/m);
  assert.match(shared('variables.css'), /:root:lang\(ko\) \* \{ word-break: keep-all !important;/);
});
