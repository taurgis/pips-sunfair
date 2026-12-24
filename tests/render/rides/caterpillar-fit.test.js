import { test } from 'node:test';
import assert from 'node:assert/strict';

import show from '../../../src/render/rides/caterpillar-train.js';
import { HALF_WAGON, HALF_WIDTH, HINGE, SEAT, WAGONS } from '../../../src/render/rides/caterpillar-shape.js';
import { movingOf } from '../../../src/render/rides/form.js';
import spec from '../../../src/shared/catalog/rides/caterpillar-train.js';
import { BESIDE } from '../../../src/shared/seats.js';
import { wallOf, BENCH, INSIDE, WALL } from '../../../art/models/rides/caterpillar-parts.js';
import { loadModels } from '../../../tools/bake/models.mjs';
import { takeApart } from '../../../tools/bake/triangles.mjs';

const TAU = Math.PI * 2;
const models = await loadModels();
/** Every visitor that can sit, in every look, as points from the place where it sits. */
const seated = [...models.values()]
  .filter((m) => m.set === 'visitors' && m.shapes?.['0.sit'])
  .flatMap((m) => [0, 1, 2].filter((look) => m.shapes[`${look}.sit`]) // a regular guest has one look
    .map((look) => ({ name: `${m.name} ${look}`, points: takeApart(m.shapes[`${look}.sit`]()).position })));
/** Those that keep to the room that src/shared/seats.js gives each of two side by side. */
const narrow = seated.filter(({ points }) => points.every((v, i) => i % 3 || Math.abs(v) <= BESIDE / 2));

/**
 * The points of a seated rider, in the wagon.
 * @yields {number[]} aside, height, along
 */
function* inWagon({ points }, side) {
  for (let i = 0; i < points.length; i += 3) yield [points[i] + side * SEAT.aside, points[i + 1] + SEAT.height, points[i + 2] - SEAT.back];
}

/** Where a point of the wagon lies, seen from above: `out` is over 1 past the inside of the wall, `a` the angle round. */
function round(aside, along) {
  const l = along / (HALF_WAGON - WALL);
  const w = aside / (HALF_WIDTH - WALL);
  const cut = (v) => Math.sign(v) * Math.abs(v) ** 1.1;
  return { out: Math.abs(l) ** 2.2 + Math.abs(w) ** 2.2, a: Math.atan2(cut(w), cut(l)) };
}

test('somebody who sits goes through no wall, floor or bench of the wagon', () => {
  assert.ok(seated.length >= 6, 'no visitors to measure');
  for (const rider of seated) {
    for (const side of [-1, 1]) {
      for (const [aside, height, along] of inWagon(rider, side)) {
        assert.ok(height > INSIDE - 0.005, `${rider.name} goes through the floor at ${height.toFixed(3)}`);
        const { out, a } = round(aside, along);
        assert.ok(out <= 1 || height > wallOf(a), `${rider.name} goes through the wall at ${aside}, ${height}, ${along}`);
        const onBench = Math.abs(aside - side * SEAT.aside) < 0.11 && Math.abs(along + SEAT.back + 0.02) < 0.09;
        assert.ok(!onBench || height > BENCH - 0.002, `${rider.name} sinks into the bench to ${height.toFixed(3)}`);
      }
    }
  }
});

test('the two in a wagon do not touch, and the bar comes down in front of them', () => {
  const bar = [HINGE.height + 0.015, HINGE.along - 0.165];
  assert.ok(narrow.length >= 15, `only ${narrow.length} of ${seated.length} keep to the seats`);
  for (const rider of narrow) {
    for (const [aside, height, along] of inWagon(rider, 1)) {
      assert.ok(aside > -0.005, `${rider.name} reaches into the other seat: ${aside.toFixed(3)}`);
      const gap = Math.hypot(height - bar[0], along - bar[1]);
      assert.ok(gap > 0.012 || Math.abs(aside) > HALF_WIDTH - 0.04, `${rider.name} is cut by the bar by ${(0.018 - gap).toFixed(3)}`);
    }
  }
});

test('over the side of a wagon the feet clear the wall', () => {
  const seats = Int16Array.from({ length: spec.seats }, (_, i) => i);
  const round_ = { from: 0, to: 2 * spec.seats + spec.round, seats };
  const [start, end] = movingOf(round_);
  const cars = show.parts(0, 0, false, 0).filter((p) => p.model.startsWith('caterpillar-car')).map((p) => ({ ...p }));
  for (let n = 0; n < spec.seats; n++) {
    const car = cars[3 - (n >> 1)];
    const [fx, fy] = [Math.sin(car.turn * TAU), Math.cos(car.turn * TAU)];
    for (let t = 0; t < round_.to + n; t += 0.02) {
      if (t > start && t <= end) continue;
      const [x, y, height, , walking] = show.rider(n, round_, t);
      if (!walking) continue;
      const along = (x - car.x) * fx + (y - car.y) * fy;
      const aside = (y - car.y) * fx - (x - car.x) * fy;
      const { out, a } = round(aside, along);
      const rim = out > 1 && Math.abs(along) < HALF_WAGON && Math.abs(aside) < HALF_WIDTH;
      assert.ok(!rim || height > wallOf(a) - 0.02, `rider ${n} goes through the side at ${height.toFixed(2)}, tick ${t.toFixed(2)}`);
    }
  }
  assert.equal(WAGONS.length, cars.length);
});
