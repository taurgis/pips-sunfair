/** A tap on water: when the rings are asked for, and when the splash is heard. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSplash } from '../../src/app/splash.js';
import { openGame } from './fake-game.js';

function desk(over = {}) {
  const heard = [];
  const asked = [];
  let now = 0;
  const it = {
    building: { holds: false, drawing: false },
    view: { splash: (sx, sy) => { asked.push([sx, sy]); return sx > 0; } },
    audio: { sfx: (name) => heard.push(name) },
    ...over,
  };
  const splash = createSplash(/** @type {any} */ (it), () => now);
  return { splash, heard, asked, wait: (ms) => { now += ms; } };
}

test('a tap on water splashes, one on land is silent', () => {
  const it = desk();
  it.splash(-1, 0);
  assert.deepEqual(it.heard, []);
  it.splash(1, 0);
  assert.deepEqual(it.heard, ['water']);
});

test('quick taps all make rings, but are not all heard', () => {
  const it = desk();
  it.splash(1, 0);
  it.wait(100);
  it.splash(1, 0);
  assert.equal(it.asked.length, 2);
  assert.equal(it.heard.length, 1);
  it.wait(500);
  it.splash(1, 0);
  assert.equal(it.heard.length, 2);
});

test('with something in hand, or while a line is drawn, a tap makes no rings', () => {
  for (const building of [{ holds: true, drawing: false }, { holds: false, drawing: true }]) {
    const it = desk({ building });
    it.splash(1, 0);
    assert.deepEqual(it.asked, []);
  }
});

test('a tap on the park asks for rings, but not when it chose somebody', async () => {
  const park = openGame();
  await park.open();
  const splashes = () => park.calls.view.filter(([name]) => name === 'splash').length;
  park.hooks.fingers.onTap(-1, 0);
  assert.equal(splashes(), 0);
  park.hooks.fingers.onTap(5, 5);
  park.hooks.fingers.onTap(5, 5);
  assert.equal(splashes(), 2);
});
