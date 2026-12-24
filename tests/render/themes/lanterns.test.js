/**
 * A lantern of a theme goes through nobody: every picture in which a visitor can hold one. It also stays close to
 * whoever holds it, so that it stays clear of who stands beside them.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import pip from '../../../art/models/pip.js';
import pieces from '../../../art/models/themes/lunar.js';
import { visitor } from '../../../art/models/animals/visitor.js';
import { headOf } from '../../../tools/bake/points.mjs';
import { takeApart } from '../../../tools/bake/triangles.mjs';
import { carries, HANDS, heldAt, poleAt } from '../../../src/render/themes/hats.js';
import { bounds, winding } from './solid.js';

const shapeOf = (name) => takeApart(pieces.find((piece) => piece.name === name).frames.e()).position;

/** The cylinder round a lantern, from its own place: how far out it reaches, and from how low to how high. */
function round(t) {
  const { low, high } = bounds(t);
  return { radius: Math.max(-low[0], high[0], -low[2], high[2]), low: low[1], high: high[1] };
}

/** How many corners of `body` lie in the cylinder `c` at [x, height, y], and 1 if the lantern is inside the body. */
function cut(body, c, x, height, y) {
  let count = 0;
  for (let i = 0; i < body.length; i += 3) {
    const up = body[i + 1] - height;
    if (up > c.low && up < c.high && Math.hypot(body[i] - x, body[i + 2] - y) < c.radius) count++;
  }
  return count + (Math.abs(winding(body, [x, height + (c.low + c.high) / 2, y])) > 0.5 ? 1 : 0);
}

const held = round(shapeOf('lunar-hat'));

for (const animal of Object.keys(HANDS)) {
  test(`${animal}: a lantern at the paw goes through nothing`, async () => {
    const whole = visitor((await import(`../../../art/models/animals/${animal}.js`))[animal]);
    const [forward, side] = HANDS[animal];
    // a neighbour stands 0.34 away (core/day, GAP) and is about 0.15 thick at this height
    assert.ok(Math.hypot(forward, side) + held.radius < 0.265, `reaches ${Math.hypot(forward, side) + held.radius}`);
    assert.ok(HANDS[animal][2] + held.low > 0, 'clear of the ground');
    const bad = [];
    let holding = 0;
    for (const [name, make] of Object.entries(whole.frames)) {
      const paint = [0, 1].find((p) => carries(animal, name, p));
      if (paint === undefined) continue;
      holding++;
      const model = takeApart(make());
      const [x, y, height] = heldAt(0, 0, headOf(model.markers)[3], HANDS[animal], []);
      const count = cut(model.position, held, x, height, y);
      if (count) bad.push(`${name}: ${count}`);
    }
    assert.ok(holding > 0, 'somebody holds one');
    assert.deepEqual(bad, []);
  });
}

test('Pip: the lantern stands on the knob of the pole of his flag, however he holds it', () => {
  for (const [name, make] of Object.entries(pip.frames)) {
    if (!name.startsWith('flag')) continue;
    const flag = takeApart(make()).position;
    const top = bounds(flag).high[1];
    const knob = [0, 0];
    let corners = 0;
    for (let i = 0; i < flag.length; i += 3) {
      if (flag[i + 1] < top - 0.02) continue;
      knob[0] += flag[i];
      knob[1] += flag[i + 2];
      corners++;
    }
    const [x, y, height] = poleAt(0, 0, name, []);
    assert.ok(Math.hypot(knob[0] / corners - x, knob[1] / corners - y) < 0.03, `${name}: beside the pole`);
    assert.ok(height < top && height > top - 0.09, `${name}: ${height} under a top of ${top.toFixed(3)}`);
  }
});
