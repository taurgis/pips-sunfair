/** The game starts the guards of pips-engine that keep a finger from deciding by accident. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('the game starts both guards before anything else listens', () => {
  const main = readFileSync(new URL('../../../src/main.js', import.meta.url), 'utf8');
  const boot = main.slice(main.indexOf('function boot() {'));
  for (const call of ['guardGhostTaps();', 'countSlidTaps();']) {
    assert.ok(boot.indexOf(call) > 0 && boot.indexOf(call) < boot.indexOf('createMenus('), call);
  }
});
