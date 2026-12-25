/** Where the buttons of what is chosen go: close beside it wherever it stands, and over nothing of the screen. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { MOST, gap, placeTools } from '../../src/input/tools-place.js';

const box = (left, top, wide, high) => ({ left, top, right: left + wide, bottom: top + high });
/** A row of Turn, Move and Take away. */
const ROW = /** @type {[number, number]} */ ([260, 68]);
/** A stall, a tree, a carousel, a wheel and the Moonflower, as large as they are on a screen at the usual zoom. */
const THINGS = [[56, 70], [32, 80], [170, 150], [200, 170], [300, 260]];

/** A phone: the sun's arc, the buttons at the side, Pip, Undo and the tabs. */
const PHONE = {
  screen: /** @type {[number, number]} */ ([375, 667]),
  /* The park between the arc and the tabs, where something can be seen and tapped. */
  park: box(0, 76, 375, 521),
  avoid: [box(70, 8, 235, 64), box(8, 8, 56, 56), box(311, 8, 56, 56), box(311, 76, 56, 190), box(8, 531, 60, 60), box(311, 531, 56, 56), box(8, 601, 359, 66)],
};
/** A tablet with the row of rides open. */
const TABLET = {
  screen: /** @type {[number, number]} */ ([1024, 768]),
  park: box(0, 98, 1024, 448),
  avoid: [box(290, 10, 444, 84), box(10, 10, 64, 64), box(950, 10, 64, 64), box(950, 90, 64, 280), box(10, 660, 80, 80), box(934, 660, 76, 76),
    box(92, 550, 840, 124), box(92, 672, 840, 88)],
};

for (const [name, { screen, park, avoid }] of Object.entries({ phone: PHONE, tablet: TABLET })) {
  test(`on a ${name}, at 30 places for each size, the buttons cover nothing and stay within ${MOST} px`, () => {
    for (const [wide, high] of THINGS) {
      for (let i = 0; i < 5; i++) {
        for (let j = 0; j < 6; j++) {
          // All of it in the park, from corner to corner.
          const [cx, cy] = [park.left + wide / 2 + (i / 4) * (park.right - park.left - wide), park.top + high / 2 + (j / 5) * (park.bottom - park.top - high)];
          // What lies under a button cannot be tapped, so it is not chosen there.
          if (avoid.some((o) => cx > o.left && cx < o.right && cy > o.top && cy < o.bottom)) continue;
          const thing = box(cx - wide / 2, cy - high / 2, wide, high);
          const [x, y] = placeTools(thing, ROW, screen, avoid);
          const row = box(x, y, ...ROW);
          const where = `${wide}x${high} at ${Math.round(cx)}, ${Math.round(cy)}`;
          assert.ok(row.left >= 0 && row.right <= screen[0] && row.top >= 0 && row.bottom <= screen[1], `${where}: off the screen`);
          assert.ok(avoid.every((o) => !(row.left < o.right && o.left < row.right && row.top < o.bottom && o.top < row.bottom)), `${where}: covers`);
          assert.ok(gap(row, thing) <= MOST, `${where}: ${gap(row, thing).toFixed(0)} px away`);
        }
      }
    }
  });
}

test('under it when there is room, beside when not, then above, and over it before far away', () => {
  const thing = box(400, 200, 80, 90);
  const screen = /** @type {[number, number]} */ ([1024, 768]);
  assert.deepEqual(placeTools(thing, ROW, screen, []), [310, 300]);
  // Something right under it: beside it.
  assert.deepEqual(placeTools(thing, ROW, screen, [box(0, 295, 1024, 200)]), [490, 211]);
  // On a phone there is no room beside: above the roof.
  const narrow = box(150, 200, 80, 90);
  assert.deepEqual(placeTools(narrow, ROW, [375, 667], [box(0, 295, 375, 200)]), [60, 122]);
  // Nothing above or below: over it, not away from it.
  const [x, y] = placeTools(narrow, ROW, [375, 667], [box(0, 295, 375, 372), box(0, 0, 375, 195)]);
  assert.equal(gap(box(x, y, ...ROW), narrow), 0);
});
