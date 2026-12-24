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
import { createFlag, POLE, TOP } from '../../../src/render/pip/flag.js';
import { PIVOT } from '../../../src/render/pip/frames.js';
import { carries, DROP, FAR_KNOB, HANDS, heldAt, knobOf, onPart } from '../../../src/render/themes/hats.js';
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

const lantern = round(shapeOf('lunar-pip'));
const [body, lows] = pip;
/** The height of the pole's knob, and its radius on the large flag. */
const KNOB = 0.11;

test('Pip: the lantern hangs on his flag, never higher than its knob and through nothing of him, however low the flag goes', () => {
  const flag = createFlag();
  for (let way = 0; way < 4; way++) {
    for (const [name, kind] of [[`walk.${way}.0`, 'walk'], [`sit.${way}`, 'sit'], [`half.${way}.0`, 'half'], [`low.${way}.0`, 'low']]) {
      const whole = takeApart((body.frames[name] ?? lows.frames[name])()).position;
      // walking low the flag is never upright
      for (const top of kind === 'half' || kind === 'low' ? [1, 1.3, 1.6] : [1.6, 1.9, TOP]) {
        const [, upper, cloth] = flag.set(way, PIVOT[kind], top);
        const knob = onPart(upper, 0, POLE, 0, []);
        const found = knobOf(upper, cloth, []);
        assert.ok(Math.hypot(knob[0] - found[0], knob[1] - found[1], knob[2] - found[2]) < 0.02, `${name} ${top}: ${found} is not ${knob}`);
        assert.ok(found[2] - DROP + lantern.high < knob[2] + KNOB, `${name} ${top}: over the knob`);
        assert.equal(cut(whole, lantern, found[0], found[2] - DROP, found[1]), 0, `${name} ${top}: through Pip`);
      }
    }
  }
});

test('Pip: the lantern of the large flag seen from far hangs under its knob', () => {
  const top = bounds(takeApart(body.frames['flag.far']()).position).high[1];
  assert.ok(Math.abs(FAR_KNOB + KNOB * 1.9 - top) < 0.02, `${top}`);
  assert.ok(lantern.high < DROP + KNOB);
});
