/** What the buttons leave free of the park, and the nearest point to a place where a thing covers no button. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { clearSpot, largestFree } from '../../../src/ui/play/free.js';

const SCREEN = { left: 0, top: 0, right: 375, bottom: 667 };
const ROUND = { left: 30, right: 30, up: 30, down: 30 };

const overlaps = ([x, y], reach, box) => x + reach.right > box.left && x - reach.left < box.right
  && y + reach.down > box.top && y - reach.up < box.bottom;

test('a thing in the open stays where it is wanted, and one past the edge stays on the screen', () => {
  assert.deepEqual(clearSpot([100, 100], ROUND, SCREEN, []), [100, 100]);
  assert.deepEqual(clearSpot([-50, 900], ROUND, SCREEN, []), [30, 637]);
});

test('never over a button, on 4,000 wishes among the buttons of a phone', () => {
  const taken = [
    { left: 6, right: 58, top: 10, bottom: 62 }, { left: 66, right: 309, top: 6, bottom: 66 }, { left: 317, right: 369, top: 10, bottom: 62 },
    { left: 317, right: 369, top: 78, bottom: 260 }, { left: 0, right: 375, top: 490, bottom: 586 },
    { left: 24, right: 351, top: 593, bottom: 659 },
  ];
  for (let x = -20; x <= 400; x += 7) {
    for (let y = -20; y <= 700; y += 11) {
      const spot = clearSpot([x, y], ROUND, SCREEN, taken);
      for (const box of taken) assert.ok(!overlaps(spot, ROUND, box), `wish ${x},${y} went to ${spot}, over a button`);
      assert.ok(spot[0] >= 30 && spot[0] <= 345 && spot[1] >= 30 && spot[1] <= 637);
    }
  }
});

test('it is the nearest free point: a hair under a button goes just above it', () => {
  const strip = { left: 0, right: 375, top: 500, bottom: 600 };
  assert.deepEqual(clearSpot([200, 505], ROUND, SCREEN, [strip]), [200, 466]);
});

test('the largest free box leaves out the bars at the top and the bottom and a column at the side', () => {
  const taken = [{ left: 0, right: 375, top: 0, bottom: 66 }, { left: 0, right: 375, top: 500, bottom: 667 },
    { left: 320, right: 375, top: 66, bottom: 260 }];
  assert.deepEqual(largestFree(SCREEN, taken), { left: 0, right: 320, top: 66, bottom: 500 });
  assert.deepEqual(largestFree(SCREEN, []), SCREEN);
});
