/**
 * The fireworks and the rainbow: from the tick alone, clear of the arc and the buttons on a tablet and a phone,
 * over before the day is, and without a flash.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { burstAt, burstsBetween, fireworks, FIRST, LAST_TICK, ROCKETS, SHAPES } from '../../../src/render/sky/fireworks.js';
import { rainbow, rainbowAt } from '../../../src/render/sky/rainbow.js';
import { createSpecks } from '../../../src/render/sky/specks.js';

const SCREENS = [{ width: 1024, height: 768, zoom: 0.8 }, { width: 375, height: 667, zoom: 0.5 }, { width: 768, height: 1024, zoom: 1.4 }]
  .map((screen) => ({ ...screen, x: 33, y: 46 }));

/** Where each speck is on the screen, in pixels, with its size and how much it shows. */
function drawn(specks, seen) {
  const all = specks.with(undefined);
  return Array.from({ length: specks.count }, (_, i) => {
    const [x, height, y, size, , , , much] = all.subarray(i * 8, i * 8 + 8);
    return {
      x: seen.width / 2 + ((x - y - (seen.x - seen.y)) * 32) * seen.zoom,
      y: seen.height / 2 + ((x + y - seen.x - seen.y) * 16 - height * 39.19) * seen.zoom,
      size: size * seen.zoom, much,
    };
  });
}

function sky(t, seen, calm = false) {
  const specks = createSpecks();
  fireworks(specks, t, seen, calm);
  return specks;
}

test('it follows from the tick alone, starts in the evening and is over before the day ends', () => {
  assert.ok(FIRST > 1056 && LAST_TICK < 1200, `${LAST_TICK}`);
  for (const seen of SCREENS) {
    assert.equal(sky(FIRST - 1, seen).count, 0);
    assert.equal(sky(1200, seen).count, 0);
    const there = drawn(sky(1150.3, seen), seen);
    sky(1190, seen);
    assert.deepEqual(drawn(sky(1150.3, seen), seen), there);
    assert.ok(there.length > 100);
  }
});

test('four shapes one after the other, all four at the end, and a sound for each rocket', () => {
  assert.equal(new Set(SHAPES.map((shape) => shape.name)).size, 4);
  let bursts = 0;
  for (let t = FIRST - 1; t < 1200; t += 1) bursts += burstsBetween(t, t + 1);
  assert.equal(bursts, ROCKETS);
  assert.equal(burstsBetween(1150, 1100), 0);
  assert.equal(burstsBetween(0, 1200), 0);
});

test('every burst is under the arc and beside the buttons, on a tablet and on a phone', () => {
  for (const { width, height } of SCREENS) {
    for (let k = 0; k < ROCKETS; k++) {
      const at = burstAt(k, width, height);
      assert.ok(at.y - at.size >= 100, `${k}: the arc`);
      assert.ok(at.x - at.size >= 0 && at.x + at.size <= width - 90, `${k} on ${width}: ${at.x} of ${at.size}`);
      assert.ok(at.y < height / 2, `${k}: above the middle`);
    }
  }
});

test('no flash: the squares together cover little of the screen, also at the end; calm shapes come softly', () => {
  for (const seen of SCREENS) {
    for (const calm of [false, true]) {
      let before = 0;
      for (let t = FIRST; t <= LAST_TICK + 1; t += 1 / 1.8 / 3) {
        const covered = drawn(sky(t, seen, calm), seen).reduce((sum, dot) => sum + dot.size * dot.size * dot.much, 0);
        const part = covered / (seen.width * seen.height);
        assert.ok(part < 0.1, `${part} at ${t}`);
        assert.ok(part - before < 0.05, `${part - before} in a ninth of a second at ${t}`);
        before = part;
      }
    }
  }
});

test('the rainbow comes softly after the shower, stays clear of the arc and goes again', () => {
  assert.equal(rainbowAt(700, 690), 0);
  assert.equal(rainbowAt(700, 760), 1);
  assert.equal(rainbowAt(700, 900), 0);
  assert.ok(rainbowAt(700, 710) > 0 && rainbowAt(700, 710) < 0.5);
  for (const seen of SCREENS) {
    const specks = createSpecks();
    rainbow(specks, 1, seen);
    const dots = drawn(specks, seen);
    assert.ok(dots.length > 500);
    for (const dot of dots) {
      assert.ok(dot.y > 95 && dot.x > 0 && dot.x < seen.width, `${dot.x}, ${dot.y}`);
      assert.ok(dot.much < 0.5);
    }
  }
});
