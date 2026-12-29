/** This game's judge of a slow device in the loop. The loop itself is pips-engine's test. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createLoop } from '../../src/app/loop.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';

test('a slow device gets 30 even pictures a second, a fast one every frame', () => {
  const run = (frameMs) => {
    const browser = installBrowser();
    const drawn = [];
    const loop = createLoop({
      motion: () => ({ lively: true }),
      board: () => drawn.push(browser.window.performance.now()),
      always: () => {},
      onHidden: () => {},
      onVisible: () => {},
    });
    loop.start();
    // Twelve seconds: enough for the judge to have seen its fill.
    for (let t = 0; t < 12_000; t += frameMs) browser.frame(frameMs);
    drawn.length = 0;
    for (let t = 0; t < 1000; t += frameMs) browser.frame(frameMs);
    loop.hold(true);
    return drawn.length;
  };
  assert.ok(run(1000 / 60) >= 59, 'every frame of a fast screen');
  const slow = run(25); // 40 frames a second
  assert.ok(slow <= 31 && slow >= 19, `${slow} pictures in a second`);
});
