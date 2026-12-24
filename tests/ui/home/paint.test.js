/** The painted island behind the start screen: the same every time, whole, and never a long piece of work. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { artScale } from '../../../src/ui/home/backdrop.js';
import { ISLAND, paintScene } from '../../../src/ui/home/paint.js';

const SCENE = { width: 300, height: 260, origin: { x: 150, y: 80 }, sun: { x: 150, y: 40, r: 26 } };

function paint(mood) {
  const steps = paintScene({ ...SCENE, mood });
  let count = 0;
  let longest = 0;
  let step = { done: false, value: undefined };
  while (!step.done) {
    const before = process.cpuUsage();
    step = steps.next();
    const used = process.cpuUsage(before);
    longest = Math.max(longest, (used.user + used.system) / 1000);
    count += 1;
  }
  return { ...step.value, count, longest };
}

test('both pictures are whole, differ, and come out the same every time', () => {
  const sunrise = paint('sunrise');
  const evening = paint('evening');
  for (const picture of [sunrise, evening]) {
    assert.equal(picture.rgba.length, SCENE.width * SCENE.height * 4);
    for (let i = 3; i < picture.rgba.length; i += 4) assert.equal(picture.rgba[i], 255);
  }
  assert.notDeepEqual(sunrise.rgba, evening.rgba);
  assert.deepEqual(paint('evening').rgba, evening.rgba);
});

test('only the built island of the evening is full of lamps', () => {
  assert.ok(paint('evening').lamps.length > paint('sunrise').lamps.length + 5);
});

test('the painting stops often enough to answer a tap', (t) => {
  const picture = paint('evening');
  assert.ok(picture.count > 40, `${picture.count} parts`);
  // Processor time, and only on a machine that is not shared with a hundred others.
  if (process.env.CI) return t.skip('no time limit on a shared runner');
  assert.ok(picture.longest < 30, `a part of ${picture.longest} ms`);
});

test('one art pixel is a whole number of screen pixels, and the island fits its room', () => {
  for (const ratio of [1, 2, 3]) {
    for (const room of [{ width: 288, height: 96 }, { width: 343, height: 210 }, { width: 560, height: 520 }, { width: 736, height: 420 }]) {
      const scale = artScale(room, ratio);
      assert.ok(Math.abs((scale * ratio) - Math.round(scale * ratio)) < 1e-9);
      if (ratio >= 2) assert.ok(scale * ratio >= 2);
      // A step larger than the smallest still fits the width, with a little to spare at the sides.
      if (scale * ratio > 2) assert.ok(ISLAND.width * scale <= room.width + 28);
    }
  }
});
