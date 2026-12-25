/** @file Another way to look: the frame of who has pictures for every way, the number of a picture, and which way is which. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { piecesOf, posePiece } from '../../../src/render/gl/fence.js';
import { derive, glowOf } from '../../../src/render/gl/layers.js';
import { createShapes } from '../../../src/render/gl/shapes.js';
import { HOW } from '../../../src/render/gl/sprite-shaders.js';
import { createTurned, frameOfFace, turnsByShape } from '../../../src/render/gl/turned.js';
import { AHEAD, turnDir } from '../../../src/shared/catalog/facing.js';
import { toPixel } from '../../../src/shared/iso.js';
import { MODELS } from '../park/fake.js';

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
  assert.ok(['chips', 'toilet', 'carousel', 'sun-clock', 'moonflower-booth', 'moonflower-fence'].every(turnsByShape));
  assert.ok(!['coaster', 'elephant', 'bench', 'friend-rabbit'].some(turnsByShape));
  // `bare` asks for the picture without what moves, which from another side is the whole one.
  const printed = (model, face, asked) => {
    const frame = asked === 'bare' ? undefined : asked;
    return frame && frame !== 'gate1' ? null : { id: (frame ? 300 : 100) + face, lit: { id: 200 + face } };
  };
  const sheets = { id: (model, frame) => `${model} ${frame}`, printed };
  const { id } = createTurned({ sheets, live: {}, prints: {}, light: {} });
  assert.equal(id('chips', 'e'), 'chips e');
  assert.equal(id('chips', 'e', 2), 102);
  assert.equal(id('giraffe-slide', 'bare', 1), 101);
  assert.equal(id('chips', 'lit', 3), 203, 'the string of lamps is a picture of its own');
  assert.equal(id('chips', 'gate1', 2), 302, 'a little picture over a stall has a shape of its own');
  assert.equal(id('chips', 'steam', 2), 0, 'and there is none for what has no shape');
  assert.equal(id('friend-rabbit', 'stand.1', 1), 'friend-rabbit stand.0');
  assert.equal(id('elephant', 'stand', 2), 102, 'the park draws the giant\'s ride without her: that is her shape');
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

test('the fence of a turned ride: posts along each run, its rails as long as the run, turned with the ride', () => {
  // One tile long, from the middle towards +x.
  const [rail, ...posts] = piecesOf([[0, 0, 0.25, 1]], 0);
  assert.deepEqual([rail.name, rail.stretch, rail.turn], ['rail', 1, 0.25]);
  assert.equal(posts.length, 4);
  assert.ok(posts.every((p) => p.name === 'post' && Math.abs(p.y) < 1e-9));
  assert.ok(Math.abs(posts[3].x - 1) < 1e-9);
  // Turned once, what ran east runs north, as `turnDir` says.
  const turned = piecesOf([[0, 0, 0.25, 1]], 1);
  assert.equal(turned[0].turn, 0.5);
  assert.ok(Math.abs(turned[4].x) < 1e-9 && Math.abs(turned[4].y + 1) < 1e-9);
});

test('a lamp behind a wall gives no light from that side, and its own lantern does not hide it', () => {
  // One wall, south east of the middle of the shape: three points and a triangle.
  const data = new Uint8Array(3 * 12 + 6);
  const view = new DataView(data.buffer);
  [[1.3, 0.3, 0.7], [0.7, 0.3, 1.3], [1, 1.6, 1]].forEach((point, i) => point.forEach((v, k) => view.setInt16(i * 12 + k * 2, v * 2000, true)));
  [0, 1, 2].forEach((n, i) => view.setUint16(36 + i * 2, n, true));
  const entry = { lods: [null, [0, 3, 36, 3]], data };
  const shapes = createShapes(/** @type {any} */ ({ createTexture: () => ({}), bindTexture: () => {}, activeTexture: () => {},
    texStorage2D: () => {}, texParameteri: () => {} }), { file: async () => null });
  assert.equal(shapes.hides(entry, 0, [0, 0.2, 0]), true);
  assert.equal(shapes.hides(entry, 2, [0, 0.2, 0]), false);
  assert.equal(shapes.hides(entry, 0, [0.9, 0.9, 0.9]), false, 'the wall is closer to it than a lantern is wide');
});

test('a lamp lights flat and upright, and only flat through glass', () => {
  const got = [];
  const rows = /** @type {any} */ ({ add: (...args) => got.push(args) });
  glowOf(rows, [[0.5, 0, 1, 2]], 3, 0, 4, 0);
  assert.equal(got.length, 2);
  assert.deepEqual(got[0], [3.5, 1, 4, 2, 1, 0, 0]);
  glowOf(rows, [[0.5, 0, 1, 2]], 3, 0, 4, HOW.sheer);
  assert.equal(got.length, 3);
});

test('whatever is drawn of a ride or stall at the front is there on the other three sides too', () => {
  // Every frame of every model that turns, as the bake wrote it: what the painter would be asked for.
  const sheets = {
    id: (model, frame) => (MODELS.get(model).frames[frame] ? 1 : 0),
    printed: (model, face, frame) => {
      const about = MODELS.get(model);
      return frame && frame !== 'bare' && !about.turned?.includes(frame) ? null : { id: 1, lit: about.frames.lit ? { id: 1 } : null };
    },
  };
  const { id } = createTurned({ sheets, live: {}, prints: {}, light: {} });
  const turned = [...MODELS.values()].filter((model) => turnsByShape(model.name));
  assert.ok(turned.length >= 14, turned.map((model) => model.name).join(' '));
  for (const face of [1, 2, 3]) {
    const missing = turned.flatMap((model) => Object.keys(model.frames).filter((frame) => !id(model.name, frame, face))
      .map((frame) => `${model.name} ${frame}`));
    assert.deepEqual(missing, [], `face ${face}`);
    // Who has pictures for every way: the frame that stands for it is there.
    for (const model of MODELS.values()) {
      if (!model.name.startsWith('friend-') && model.name !== 'booth-friend') continue;
      for (const frame of Object.keys(model.frames)) {
        assert.ok(model.frames[frameOfFace(model.name, frame, face)], `${model.name} ${frame} face ${face}`);
      }
    }
  }
});

test('what is no piece of fence is posed on the ground, and a run above it as high as it is', () => {
  const poses = new Float32Array(40);
  posePiece(poses, 0, { x: 0, y: 0, turn: 0.25, stretch: 1 });
  assert.ok([...poses].every(Number.isFinite), 'a shape has no height of its own');
  const [rail] = piecesOf([[0, 0, 0.25, 1, 1.5]], 0);
  posePiece(poses, 0, rail);
  assert.ok([...poses].includes(1.5));
});
