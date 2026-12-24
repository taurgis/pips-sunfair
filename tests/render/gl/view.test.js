/** @file Where the child looks: sizes of picture, and from a tile to the screen and back. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createView, levelOf, QUALITIES } from '../../../src/render/gl/view.js';

test('the sizes of picture follow the zoom, and a weaker quality takes the small ones sooner', () => {
  assert.equal(levelOf(1, 'high'), 0);
  assert.equal(levelOf(0.5, 'high'), 1);
  assert.equal(levelOf(0.25, 'high'), 2);
  assert.equal(levelOf(1, 'low'), 1);
});

test('from a tile to the screen and back', () => {
  const view = createView();
  Object.assign(view.size, { width: 1024, height: 768 });
  Object.assign(view.camera, { x: 30, y: 50, zoom: 0.5 });
  assert.deepEqual(view.toScreen(30, 50), [512, 384]);
  const [x, y] = view.toTile(...view.toScreen(12.5, 40.25));
  assert.ok(Math.abs(x - 12.5) < 1e-9 && Math.abs(y - 40.25) < 1e-9);
});

test('the drawn picture covers the screen in every quality', () => {
  const view = createView();
  for (const [width, height] of [[375, 667], [1024, 768]]) {
    for (const quality of Object.keys(QUALITIES)) {
      for (const zoom of [0.25, 0.4, 0.75, 1, 1.6]) {
        Object.assign(view.size, { width, height });
        view.camera.zoom = zoom;
        const out = view.aim(/** @type {'high'} */ (quality));
        assert.ok((out.width - out.x) * out.enlarge >= width, `${quality} ${zoom}`);
        assert.ok((out.height - out.y) * out.enlarge >= height, `${quality} ${zoom}`);
      }
    }
  }
});
