/** Small fingers slide while they tap the park, also with empty hands. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createFingers } from '../../src/input/index.js';
import { fakeGlass } from './fake-glass.js';

globalThis.document ??= /** @type {any} */ ({ querySelector: () => null });

/** Fingers with empty hands, calm so that nothing glides, that write down what they were told. */
function setup({ grabs = false } = {}) {
  const glass = fakeGlass();
  const said = [];
  const names = ['onTap', 'onPan', 'onCancel', 'onHold'];
  const callbacks = Object.fromEntries(names.map((name) => [name, (...args) => said.push([name, ...args])]));
  createFingers(/** @type {any} */ (glass.canvas), /** @type {any} */ ({ ...callbacks, onGrab: () => grabs }), {
    clock: glass.clock, over: () => true, calm: () => true, page: /** @type {any} */ (glass.page),
  });
  return { glass, said };
}

test('a tap that slid a little is a tap; further and it pushes the park from where the finger landed', () => {
  const small = setup();
  small.glass.finger(1).down(100, 100).move(118, 100).up();
  assert.deepEqual(small.said, [['onTap', 100, 100]]);

  const far = setup();
  far.glass.finger(1).down(100, 100).move(118, 100).move(130, 100).up();
  assert.deepEqual(far.said, [['onCancel'], ['onPan', 30, 0]]);
});

test('the mouse, and a finger that takes something along, go at once', () => {
  const mouse = setup();
  mouse.glass.send('pointerdown', { pointerId: 1, pointerType: 'mouse', button: 0, clientX: 100, clientY: 100, timeStamp: 0, isPrimary: true });
  mouse.glass.send('pointermove', { pointerId: 1, pointerType: 'mouse', clientX: 118, clientY: 100, timeStamp: 16, isPrimary: true });
  assert.deepEqual(mouse.said, [['onCancel'], ['onPan', 18, 0]]);

  const taken = setup({ grabs: true });
  taken.glass.finger(1).down(100, 100).move(118, 100).up();
  assert.ok(!taken.said.some(([name]) => name === 'onTap'), JSON.stringify(taken.said));
});
