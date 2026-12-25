/** @file A turned view: what stands for each picture of the front, and that it is there. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSides, frameSeen, isBuilt } from '../../../src/render/gl/sides.js';
import { MODELS } from '../park/fake.js';

test('who has pictures for every way takes the one that the view shows', () => {
  // A visitor's ways are 0 to +x, 1 to +y, 2 to -x, 3 to -y; one quarter turns +y to +x.
  assert.equal(frameSeen('rabbit', '0.walk.1.3', 1), '0.walk.0.3');
  assert.equal(frameSeen('rabbit', '2.stand.0', 1), '2.stand.3');
  assert.equal(frameSeen('rabbit', '1.sad.0', 2), '1.sad.0', 'who is sad looks at the child');
  assert.equal(frameSeen('rabbit', '0.sit.7', 1), '0.sit.1');
  assert.equal(frameSeen('rabbit', '0.straddle.14', 1), '0.straddle.2');
  assert.equal(frameSeen('pip', 'walk.1.4', 1), 'walk.0.4');
  assert.equal(frameSeen('pip', 'wave.2', 2), 'wave.2');
  assert.equal(frameSeen('fence', 'e', 1), 'n');
  assert.equal(frameSeen('fence', 'ne', 1), 'nw');
  assert.equal(frameSeen('hedge', 'sw', 3), 'nw');
  assert.equal(frameSeen('bench', 'e', 1), 'w1');
  assert.equal(frameSeen('bench', 'w3', 2), 'w1');
  assert.equal(frameSeen('tree', 'e1', 3), 'e1', 'what is round stays');
});

test('every picture of who has pictures for every way has one that stands for it in each view', () => {
  const missing = [...MODELS.values()].filter((model) => !isBuilt(model.name)).flatMap((model) => Object.keys(model.frames ?? {})
    .flatMap((frame) => [1, 2, 3].filter((v) => !model.frames[frameSeen(model.name, frame, v)])
      .map((v) => `${model.name} ${frame} view ${v}`)));
  assert.deepEqual(missing, []);
});

test('what is built is seen from another side: the view and the way it looks add up', () => {
  const info = { 1: { name: 'chips' }, 2: { name: 'chips', face: 3, frame: undefined, part: 0 } };
  const sheets = { of: (id) => info[id], frameOf: () => 'e', id: () => 99 };
  const asked = [];
  const sides = createSides(sheets, (model, frame, face) => (asked.push([model, frame, face]), 7));
  assert.equal(sides.picture(1, 0), 1);
  assert.equal(sides.picture(1, 1), 7);
  assert.equal(sides.picture(2, 2), 7);
  assert.deepEqual(asked, [['chips', 'e', 1], ['chips', 'e', 1]]);
});

test('a lamp stays where it is in the park, whichever side its picture is of', () => {
  const sides = createSides({}, () => 0);
  // In a view one quarter on, the picture has its lamp to the east of where the park has it to the south.
  assert.deepEqual(sides.lamps({ lamps: [[0.5, 0, 1, 2]] }, 1), [[-0, 0.5, 1, 2]]);
});

test('halfway the view is turning, and the floors are turned by what is left', () => {
  const sides = createSides({}, () => 0);
  assert.equal(sides.turn(0.25), true);
  assert.ok(sides.state.turning && sides.state.quarter === 0 && sides.state.rest[1] > 0);
  assert.equal(sides.turn(0.75), true, 'nearer to the next quarter');
  assert.ok(sides.state.quarter === 1 && sides.state.rest[1] < 0);
  assert.equal(sides.turn(0.8), false);
  assert.equal(sides.turn(1), true);
  assert.deepEqual([sides.state.turning, ...sides.state.rest], [false, 1, 0]);
});
