import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createGather } from '../../../src/render/along/gather.js';

const RADIUS = { body: 3, trunk3: 0.3, friend: 0.4 };

test('a thin piece of a large thing is judged by the large one', () => {
  const part = (model, frame) => ({ model, frame, x: 0, y: 0, height: 0, turn: 0 });
  const parts = [part('elephant-parts', 'body'), part('elephant-parts', 'trunk3'), part('hare', 'friend')];
  const live = { count: 1, calls: [{ x: 0, y: 0, how: 0, paint: 0, count: 3, parts }] };
  const recorder = { names: new Map(), blocks: [], puts: { count: 0, data: [] }, live };
  const gather = createGather(/** @type {any} */ (recorder), { find: (model, name) => ({ radius: RADIUS[name] }) });
  gather.take();
  assert.deepEqual(gather.moving.list.slice(0, gather.moving.count).map((one) => one.whole), [1.5, 1.5, 0]);
});
