import assert from 'node:assert/strict';
import test from 'node:test';

import { createLiveList, findShapes, standIn } from '../../../src/render/gl/live-list.js';

test('a part says what stands in for it far out: another shape, itself, or nothing', () => {
  const list = createLiveList();
  const shapes = { find: (model, frame) => `${model}/${frame}` };
  const part = (model, far) => ({ model, frame: 'e', x: 0, y: 0, height: 0, turn: 0, live: true, far });
  list.add(0, 0, 0, 0, [part('kettle', 'kettle-far'), part('wheel', ''), part('puff', undefined)], 3);
  const [kettle, wheel, puff] = list.parts;
  for (const made of [kettle, wheel, puff]) findShapes(made, shapes);
  assert.equal(standIn(kettle), 'kettle-far/e');
  assert.equal(standIn(wheel), null);
  assert.equal(standIn(puff), 'puff/e');

  // The same place of the list in the next frame, with another stand-in: its shapes are looked for again.
  list.clear();
  list.add(0, 0, 0, 0, [part('kettle', '')], 1);
  findShapes(list.parts[0], shapes);
  assert.equal(standIn(list.parts[0]), null);
});

test('until the stand-in is here a part stands in for itself', () => {
  const list = createLiveList();
  list.add(0, 0, 0, 0, [{ model: 'kettle', frame: 'e', x: 0, y: 0, height: 0, turn: 0, live: true, far: 'kettle-far' }], 1);
  findShapes(list.parts[0], { find: (model) => (model === 'kettle' ? 'near' : null) });
  assert.equal(standIn(list.parts[0]), 'near');
});
