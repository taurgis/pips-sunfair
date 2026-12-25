/** @file Another way to look: the frame of who has pictures for every way, the number of a picture, and which way is which. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { derive } from '../../../src/render/gl/layers.js';
import { createShapes } from '../../../src/render/gl/shapes.js';
import { HOW } from '../../../src/render/gl/sprite-shaders.js';
import { createTurned, frameOfFace, turnsByShape } from '../../../src/render/gl/turned.js';
import { AHEAD, turnDir } from '../../../src/shared/catalog/facing.js';
import { toPixel } from '../../../src/shared/iso.js';

test('a friend at a turned stall stands and walks the way the stall looks', () => {
  // A friend's ways are 0 east, 1 south, 2 west, 3 north; a stall turned once looks east.
  assert.equal(frameOfFace('friend-rabbit', 'stand.1', 1), 'stand.0');
  assert.equal(frameOfFace('friend-rabbit', 'walk.1.2', 1), 'walk.0.2');
  assert.equal(frameOfFace('friend-mole', 'walk.0.3', 2), 'walk.2.3');
  assert.equal(frameOfFace('friend-duck', 'serve.l.1', 2), 'stand.3');
  assert.equal(frameOfFace('friend-duck', 'wave.2', 3), 'stand.2');
  assert.equal(frameOfFace('booth-friend', 'd7', 1), 'd1');
  assert.equal(frameOfFace('rabbit', '0.stand.1', 1), '0.stand.1');
});

test('what is built is made from its shape; what has no shape yet is left away', () => {
  assert.ok(['chips', 'toilet', 'carousel', 'sun-clock', 'moonflower-booth'].every(turnsByShape));
  assert.ok(!['coaster', 'elephant', 'bench', 'friend-rabbit'].some(turnsByShape));
  const sheets = { id: (model, frame) => `${model} ${frame}`, printed: (model, face) => ({ id: 100 + face }) };
  const { id } = createTurned({ sheets, live: {}, prints: {}, casts: {} });
  assert.equal(id('chips', 'e'), 'chips e');
  assert.equal(id('chips', 'e', 2), 102);
  assert.equal(id('giraffe-slide', 'bare', 1), 101);
  assert.equal(id('chips', 'gate1', 2), 0, 'a little picture over a stall');
  assert.equal(id('friend-rabbit', 'stand.1', 1), 'friend-rabbit stand.0');
});

/** One point of a shape, half a tile to the south of its middle. */
function southOfMiddle() {
  const data = new Uint8Array(12);
  new DataView(data.buffer).setInt16(4, 1000, true);
  return { lods: [[0, 1, 0, 0]], data };
}

test('a shape turned once reaches east where it reached south, as the lots and the doors do', () => {
  const shapes = createShapes(/** @type {any} */ ({ createTexture: () => ({}), bindTexture: () => {}, activeTexture: () => {},
    texStorage2D: () => {}, texParameteri: () => {} }), { file: async () => null });
  for (let face = 0; face < 4; face++) {
    const [dx, dy] = turnDir(AHEAD[0], face);
    const [x, y] = toPixel(dx / 2, dy / 2);
    const [left, top] = shapes.reach(southOfMiddle(), face);
    assert.ok(Math.abs(left - x) < 1e-9 && Math.abs(top - y) < 1e-9, `face ${face}: ${left}, ${top} is not ${x}, ${y}`);
  }
});

test('a turned ride brings no baked shadow, and its picture is not leaned over either', () => {
  const got = { main: [], floor: [], cast: [], glow: [] };
  const into = Object.fromEntries(Object.entries(got).map(([kind, list]) => [kind, { add: (...args) => list.push(args) }]));
  const info = { cast: -2, floor: 8, lantern: false, lamps: [], face: 1 };
  derive(into, { of: () => info }, new Float32Array([7, 4, 0, 5, 0, 0, 0]), 0);
  assert.equal(got.main[0][5], HOW.casts);
  assert.equal(got.floor[0][4], 8);
  assert.equal(got.cast.length, 0);
});
