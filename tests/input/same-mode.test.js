/** A mode that is set again as it was, when what was just put down lets go of its buttons: the finger goes on. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createFingers } from '../../src/input/index.js';
import { fakeGlass } from './fake-glass.js';

globalThis.document ??= /** @type {any} */ ({ querySelector: () => null });

/** Fingers as the building uses them: each push lets go of the buttons, and that sets the mode once more. */
function setup(mode) {
  const glass = fakeGlass();
  const said = [];
  const names = ['onTap', 'onHover', 'onPlace', 'onPan', 'onZoom', 'onGlide', 'onLine', 'onCancel', 'onHold', 'onKey'];
  const callbacks = Object.fromEntries(names.map((name) => [name, (...args) => said.push([name, ...args])]));
  const fingers = createFingers(/** @type {any} */ (glass.canvas), /** @type {any} */ ({
    ...callbacks,
    onPan(dx, dy) {
      said.push(['onPan', dx, dy]);
      fingers.mode(mode);
    },
    onGrab: () => false,
  }), { clock: glass.clock, over: () => true, calm: () => true, page: /** @type {any} */ (glass.page) });
  fingers.mode(mode);
  const of = (name) => said.filter((call) => call[0] === name).map((call) => call.slice(1));
  return { glass, fingers, of };
}

test('a push goes on as far as the finger goes', () => {
  const { glass, of } = setup('look');
  glass.finger(1).down(100, 100).move(100, 140).move(100, 200).move(100, 260).up();
  assert.equal(of('onPan').reduce((sum, [, dy]) => sum + dy, 0), 160);
});

test('a line that is being drawn goes on, and is laid', () => {
  const { glass, fingers, of } = setup('draw');
  const finger = glass.finger(1).down(100, 100).move(140, 100);
  fingers.mode('draw');
  finger.move(200, 100).up();
  assert.deepEqual(of('onLine').at(-1), [[[100, 100], [140, 100], [200, 100]], true]);
});

test('a tap that had begun still counts', () => {
  const { glass, fingers, of } = setup('look');
  const finger = glass.finger(1).down(100, 100);
  fingers.mode('look');
  finger.up();
  assert.deepEqual(of('onTap'), [[100, 100]]);
});

test('with something in the hand the finger rests all the same: what it holds may be another thing', () => {
  const { glass, fingers, of } = setup('place');
  const finger = glass.finger(1).down(100, 100);
  fingers.mode('place');
  finger.up();
  assert.deepEqual(of('onPlace'), []);
});
