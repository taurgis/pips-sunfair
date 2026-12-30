/** The game's own views fill the screen with open land, and the place looked at stays well inside them. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCamera, firstView } from '../../src/app/camera.js';
import { framed, openLand, REACH } from '../../src/app/framing.js';
import { createPark, newState } from '../../src/core/park/index.js';
import { toPixel } from '../../src/shared/iso.js';

const park = createPark(newState('home'));
const land = openLand(() => park);

/** How much of a screen seen from here is open land. */
function share([x, y], width, height) {
  const [px, py] = toPixel(x, y);
  let seen = 0;
  for (let i = 0; i < 20; i++) {
    for (let j = 0; j < 20; j++) {
      const [sx, sy] = [px + ((i + 0.5) / 20 - 0.5) * width, py + ((j + 0.5) / 20 - 0.5) * height];
      const u = (sx / 32 + sy / 16) / 2;
      const v = (sy / 16 - sx / 32) / 2;
      if (land(u, v)) seen++;
    }
  }
  return seen / 400;
}

test('open land is neither sea nor under a cloud', () => {
  assert.ok(land(32.5, 50.5), 'the avenue in the meadow');
  assert.ok(!land(32.5, 20.5), 'the garden still lies under its cloud');
  assert.ok(!land(0.5, 0.5) && !land(-1, 50) && !land(32, 80), 'sea, and beyond the island');
});

test('the view moves away from cloud and sea, and the place stays in the free part of the screen', () => {
  for (const [spot, width, height] of [[[32, 41], 930, 700], [[32, 62], 930, 700], [[32, 41], 540, 950]]) {
    const at = framed(/** @type {[number, number]} */ (spot), { width, height }, land);
    assert.ok(share(at, width, height) > share(spot, width, height), `${spot}: more land`);
    const [px, py] = toPixel(...at);
    const [sx, sy] = toPixel(spot[0], spot[1]);
    const [dx, dy] = [(px - sx) / width, (py - sy) / height];
    assert.ok(dx >= REACH.x[0] - 1e-9 && dx <= REACH.x[1] + 1e-9, `${spot}: ${dx} across`);
    assert.ok(dy >= REACH.y[0] - 1e-9 && dy <= REACH.y[1] + 1e-9, `${spot}: ${dy} down`);
  }
});

test('a visit starts with most of the screen full of land, on a phone and on a tablet', () => {
  for (const [width, height] of [[375, 667], [1024, 768]]) {
    const camera = createCamera(land);
    camera.home(width, height);
    const { x, y, zoom } = camera.value;
    const full = share([x, y], width / zoom, height / zoom);
    assert.ok(full > 0.65, `${width}: ${full}`);
  }
});

test('without land to go by, a place is looked at where it is', () => {
  const camera = createCamera();
  camera.home(1024, 768);
  assert.deepEqual(camera.framed(20, 30), [20, 30]);
});

test('the first morning of an upright phone opens nearer to the gate and Pip, a tablet as every park does', () => {
  assert.equal(firstView(1024, 768), undefined);
  assert.equal(firstView(768, 1024), undefined);
  for (const [width, height] of [[320, 568], [430, 932]]) {
    const [gate, start] = [toPixel(32, 63), toPixel(32, 50)];
    const [x] = toPixel(firstView(width, height).x, firstView(width, height).y);
    assert.ok(Math.abs(gate[0] - x) < Math.abs(gate[0] - start[0]), `${width}: the gate is nearer`);
  }
  // A tall phone would see the head of the sleeping giraffe at its edge: it opens closer.
  const camera = createCamera();
  camera.home(430, 932, firstView(430, 932));
  assert.equal(camera.value.zoom, 0.85);
  camera.home(375, 667, firstView(375, 667));
  assert.equal(camera.value.zoom, 0.7);
});
