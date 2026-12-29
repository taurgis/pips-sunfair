/** The frame loop: hidden and covered. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createLoop } from '../../src/app/loop.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';

function setUp() {
  const browser = installBrowser();
  const seen = { board: [], always: [], hidden: 0, visible: 0 };
  const loop = createLoop({
    board: (dt) => seen.board.push(dt),
    always: (dt) => seen.always.push(dt),
    onHidden: () => { seen.hidden += 1; },
    onVisible: () => { seen.visible += 1; },
  });
  return { browser, loop, seen };
}

test('a hidden page stops the loop, a visible one starts it again without a jump', () => {
  const { browser, loop, seen } = setUp();
  loop.start();
  loop.start();
  assert.equal(browser.frames(), 1, 'one loop, however often it is started');
  browser.frame();
  browser.hide(true);
  assert.equal(seen.hidden, 1);
  assert.equal(browser.frames(), 0);
  loop.start();
  assert.equal(browser.frames(), 0, 'not while hidden');
  browser.advance(60_000);
  browser.hide(false);
  assert.equal(seen.visible, 1);
  browser.frame();
  assert.equal(seen.always.length, 2);
  assert.ok(seen.always.at(-1) < 0.02, 'the time away does not count');
});

test('a cover stops drawing the board, not the clock', () => {
  const { browser, loop, seen } = setUp();
  loop.start();
  loop.cover('home', true);
  loop.cover('settings', true);
  browser.frame();
  assert.deepEqual([seen.board.length, seen.always.length], [0, 1]);
  loop.cover('settings', false);
  browser.frame();
  assert.equal(seen.board.length, 0, 'every cover has to go');
  loop.cover('home', false);
  browser.frame();
  assert.deepEqual([seen.board.length, seen.always.length], [1, 3]);
});

test('the board is drawn as often as what moves on it needs', () => {
  const browser = installBrowser();
  const motion = { lively: false, calm: false };
  const drawn = [];
  let always = 0;
  const loop = createLoop({
    motion: () => motion,
    board: (dt, lively) => drawn.push({ dt, lively }),
    always: () => { always += 1; },
    onHidden: () => {},
    onVisible: () => {},
  });
  const second = () => {
    drawn.length = 0;
    for (let i = 0; i < 60; i++) browser.frame(1000 / 60);
    return drawn.length;
  };
  loop.start();
  assert.ok(Math.abs(second() - 30) <= 1, 'at rest');
  assert.equal(always, 60, 'the clock runs on every frame');
  motion.lively = true;
  assert.equal(second(), 60);
  assert.ok(drawn.every((picture) => picture.lively));
  Object.assign(motion, { lively: false, calm: true });
  assert.equal(second(), 0, 'calm and nothing moves');

  loop.cover('settings', true);
  second();
  loop.cover('settings', false);
  assert.equal(second(), 1, 'what was covered is drawn once');
  browser.hide(true);
  browser.hide(false);
  assert.equal(second(), 1, 'and so is a page that comes back');
});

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
