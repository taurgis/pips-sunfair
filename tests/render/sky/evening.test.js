/**
 * The fireworks and the rainbow: from the tick alone, clear of the arc and the buttons on a tablet and a phone,
 * over before the day is, and without a flash.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PROGRAMME, SHAPES } from '../../../src/render/sky/fireworks-look.js';
import { burstAt, burstsBetween, fireworks, FIRST, LAST_TICK, ROCKETS } from '../../../src/render/sky/fireworks.js';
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

test('a build-up: one rocket, then single ones, then pairs, then a bouquet; a sound for each', () => {
  const groups = [];
  for (const rocket of PROGRAMME) {
    const last = groups.at(-1);
    if (last && rocket.at - last.at(-1).at < 3) last.push(rocket);
    else groups.push([rocket]);
  }
  const sizes = groups.map((group) => group.length);
  assert.deepEqual(sizes.slice(0, -1), [...sizes.slice(0, -1)].sort(), `${sizes}`);
  assert.equal(sizes[0], 1);
  assert.ok(sizes.includes(2));
  assert.ok(sizes.at(-1) >= 6 && sizes.at(-1) <= 7, `${sizes}`);
  assert.equal(Object.keys(SHAPES).length, 4);
  const special = PROGRAMME.filter((rocket) => rocket.shape === 'heart' || rocket.shape === 'star');
  assert.ok(special.length >= 3 && special.length < PROGRAMME.length / 3);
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

test('no flash: the squares cover little of the screen, the light under them stays faint; calm blooms come softly', () => {
  for (const seen of SCREENS) {
    for (const calm of [false, true]) {
      const before = [];
      for (let t = FIRST; t <= LAST_TICK + 1; t += 1 / 1.8 / 6) {
        const dots = drawn(sky(t, seen, calm), seen);
        const covered = dots.reduce((sum, dot) => sum + (dot.size > 0 ? dot.size * dot.size * dot.much : 0), 0);
        const part = covered / (seen.width * seen.height);
        assert.ok(part < 0.2, `${part} at ${t}`);
        // A third of a second is two steps back: what came since covers far less than a quarter of the picture.
        if (before.length >= 2) assert.ok(part - before.at(-2) < 0.1, `${part - before.at(-2)} in a third of a second at ${t}`);
        before.push(part);
        // The big soft lights under the bursts: all together no stronger than one.
        const light = dots.filter((dot) => -dot.size > 100).reduce((sum, dot) => sum + dot.much, 0);
        assert.ok(light <= 0.2, `${light} at ${t}`);
      }
    }
  }
});

test('a feast gives its colours, and its shape to the special rockets only', () => {
  const seen = SCREENS[0];
  const colours = (t, feast) => {
    const specks = createSpecks();
    fireworks(specks, t, seen, false, feast);
    const all = specks.with(undefined);
    return { count: specks.count, seen: new Set(Array.from({ length: specks.count }, (_, i) => all[i * 8 + 4].toFixed(2))) };
  };
  const green = { colours: [[0.2, 1, 0.3]] };
  // The feast's green, and the white heart while it lasts: no gold, rose or orange.
  assert.ok([...colours(1117, green).seen].every((red) => red === '0.20' || red === '1.00'));
  assert.ok(colours(1117, green).seen.has('0.20') && !colours(1117, undefined).seen.has('0.20'));
  // At 1117 a ball is open and no special one; at 1131 the heart is.
  assert.equal(colours(1117, { shape: 'star' }).count, colours(1117, undefined).count);
  assert.notEqual(colours(1131, { shape: 'star' }).count, colours(1131, undefined).count);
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

test('a turned view: what is placed as it is seen on the screen goes the screen\'s way, not the park\'s', () => {
  const specks = createSpecks();
  // Turned once: the park's x is the screen's y.
  specks.facing({ back: (x, y) => [y, -x] });
  assert.deepEqual(specks.right, [-1, -1]);
  specks.at(10, 0, 10, 64, 0, 1, [1, 1, 1], 1);
  assert.deepEqual([...specks.with()].slice(0, 3), [9, 0, 9]);
});
