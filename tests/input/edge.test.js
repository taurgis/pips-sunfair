/** A finger that draws or carries near the edge of the screen takes the park along; a push and a tap do not. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createFingers } from '../../src/input/index.js';
import { fakeGlass } from './fake-glass.js';

globalThis.document ??= /** @type {any} */ ({ querySelector: () => null });

/** Fingers on a park that says it went as far as asked, or not at all. */
function setup(mode, rim = false) {
  const glass = fakeGlass({ width: 375, height: 667 });
  const said = [];
  const callbacks = Object.fromEntries(['onTap', 'onHover', 'onPlace', 'onLine', 'onCancel'].map((name) => [name, (...args) => said.push([name, ...args])]));
  const fingers = createFingers(/** @type {any} */ (glass.canvas), /** @type {any} */ ({
    ...callbacks,
    onPan: (dx, dy) => {
      said.push(['onPan', dx, dy]);
      return rim ? [0, 0] : [dx, dy];
    },
  }), { clock: glass.clock, over: () => true, page: /** @type {any} */ (glass.page) });
  fingers.mode(/** @type {any} */ (mode));
  const of = (name) => said.filter((call) => call[0] === name).map((call) => call.slice(1));
  return { glass, of };
}

/** Frames go by while the finger lies still. */
const stay = (glass, frames) => {
  for (let i = 0; i < frames; i++) glass.wait(16);
};

test('near the edge the park slides, after a moment and slowly at first, and what is carried follows', () => {
  const { glass, of } = setup('place');
  const finger = glass.finger(1).down(200, 300);
  glass.wait(600);
  finger.move(360, 300);
  stay(glass, 5);
  assert.deepEqual(of('onPan'), [], 'a finger that only passes moves nothing');
  stay(glass, 80);
  const slid = of('onPan');
  assert.ok(slid.length > 20);
  assert.ok(slid.every(([dx, dy]) => dx < 0 && dy === 0), 'towards what lies beyond the right edge');
  assert.ok(Math.abs(slid[0][0]) < Math.abs(slid.at(-1)[0]), 'slowly at first');
  assert.deepEqual(of('onHover').at(-1), [360, 300, true]);
  finger.up();
  const count = of('onPan').length;
  stay(glass, 20);
  assert.equal(of('onPan').length, count, 'it stops with the finger');
});

test('a line that is drawn stays on the same ground while the park slides under it', () => {
  const { glass, of } = setup('draw');
  glass.finger(1).down(100, 300).move(100, 20);
  stay(glass, 80);
  const [line] = of('onLine').at(-1);
  const far = of('onPan').reduce((sum, [, dy]) => sum + dy, 0);
  assert.ok(far > 0);
  assert.ok(Math.abs(line[0][1] - (300 + far)) < 0.001, 'its start went with the park');
  assert.deepEqual(line.at(-1), [100, 20], 'and it goes on to the finger');
});

test('at the rim of the island the line stays where it is', () => {
  const { glass, of } = setup('draw', true);
  glass.finger(1).down(100, 300).move(100, 20);
  stay(glass, 80);
  assert.deepEqual(of('onLine').at(-1)[0][0], [100, 300]);
});

test('a push, a tap near the edge and a finger in the middle slide nothing', () => {
  const push = setup('look');
  push.glass.finger(1).down(200, 300).move(370, 300);
  const pushed = push.of('onPan').length;
  stay(push.glass, 40);
  assert.equal(push.of('onPan').length, pushed);

  const tap = setup('place');
  tap.glass.finger(1).down(370, 300);
  stay(tap.glass, 40);
  assert.deepEqual(tap.of('onPan'), []);

  const middle = setup('place');
  const carrying = middle.glass.finger(1).down(100, 300);
  middle.glass.wait(600);
  carrying.move(200, 300);
  stay(middle.glass, 40);
  assert.deepEqual(middle.of('onPan'), []);
});
