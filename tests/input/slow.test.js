/** Two fingers on a slow device, or slow fingers: a pinch stays a pinch, and what is in the hand stays there. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createFingers } from '../../src/input/index.js';
import { fakeGlass } from './fake-glass.js';

globalThis.document ??= /** @type {any} */ ({ querySelector: () => null });

/** Something is in the hand. */
function placing({ grabs = false } = {}) {
  const glass = fakeGlass();
  const said = [];
  const names = ['onTap', 'onHover', 'onPlace', 'onPan', 'onZoom', 'onGlide', 'onLine', 'onCancel', 'onHold', 'onKey'];
  const callbacks = Object.fromEntries(names.map((name) => [name, (...args) => said.push([name, ...args])]));
  const fingers = createFingers(/** @type {any} */ (glass.canvas), /** @type {any} */ ({ ...callbacks, onGrab: () => grabs }), {
    clock: glass.clock, over: () => true, page: /** @type {any} */ (glass.page),
  });
  fingers.mode('place');
  const zoomed = () => said.filter(([name]) => name === 'onZoom').reduce((all, [, factor]) => all * factor, 1);
  return { glass, zoomed, of: (name) => said.filter((call) => call[0] === name) };
}

test('two fingers that land one after the other and wait before they spread zoom, and put nothing down', () => {
  // Also when the second one lands on what is in the hand, which a finger alone would take along.
  for (const grabs of [false, true]) {
    for (const first of [100, 700]) {
      const { glass, zoomed, of } = placing({ grabs });
      const one = glass.finger(1).down(170, 300);
      glass.wait(first);
      const two = glass.finger(2).down(230, 300);
      glass.wait(700);
      for (let i = 1; i <= 6; i++) {
        one.move(170 - i * 8, 300);
        two.move(230 + i * 8, 300);
      }
      two.up();
      one.up();
      const what = `${first} ms, ${grabs ? 'on it' : 'beside it'}`;
      assert.deepEqual(of('onPlace'), [], what);
      assert.ok(zoomed() > 1.8, `${what}: ${zoomed()}`);
    }
  }
});

test('on a busy page the time between two fingers counts, not when the page gets to them', () => {
  const { glass, of } = placing();
  const touch = (type, id, x, timeStamp) => glass.send(type, {
    pointerId: id, clientX: x, clientY: 300, timeStamp, isPrimary: id === 1,
  });
  touch('pointerdown', 1, 170, 0);
  // The second one landed 60 ms after the first, and left again; the page was drawing for most of a second.
  glass.busy(800);
  touch('pointerdown', 2, 230, 60);
  touch('pointerup', 2, 230, 140);
  touch('pointerup', 1, 170, 150);
  assert.deepEqual(of('onPlace'), [], 'two at once are no tap');
});

test('beside a thumb that lies there a slow tap still puts it down', () => {
  const { glass, of } = placing();
  glass.finger(1).down(40, 500);
  glass.wait(700);
  const two = glass.finger(2).down(200, 200);
  glass.wait(700);
  two.up();
  assert.deepEqual(of('onPlace'), [['onPlace', 200, 200, false]]);
});
