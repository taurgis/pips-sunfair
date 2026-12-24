import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as model from '../../../art/models/pip/poses.js';
import { planDay } from '../../../src/core/day/index.js';
import { createPip } from '../../../src/render/pip/index.js';
import { COUNTS, SPOT, STEPS, STRIDE, namesOf, pose } from '../../../src/render/pip/frames.js';
import { makePark } from '../../../tools/clip/parks.mjs';

const baked = JSON.parse(readFileSync(new URL('../../../art/baked/pip/pip.json', import.meta.url), 'utf8'));
const plan = planDay(makePark({ rides: 4, things: { bin: 3 }, day: 1 })).result();
const spot = () => /** @type {any} */ ({});

/** A painter that knows the pictures of the baked set, and remembers what is put. */
function painter(loaded = true, zoom = 1) {
  const names = ['', ...Object.keys(baked.frames)];
  const put = [];
  return {
    put: (id, x, height, y, front, how) => put.push({ name: names[id], x, height, y, how }),
    toScreen: (x, y) => [(x - y) * 32 * zoom, (x + y) * 16 * zoom],
    has: () => loaded,
    id: (_model, frame) => Math.max(0, names.indexOf(frame)),
    seen: put,
  };
}

test('his feet follow the ground: the drawing and the model agree about a step', () => {
  assert.equal(STRIDE, model.STRIDE);
  assert.equal(STEPS, model.STEPS);
});

test('every picture that can be asked for is baked', () => {
  for (const [kind, count] of /** @type {[keyof typeof COUNTS, number][]} */ (Object.entries(COUNTS))) {
    for (let way = 0; way < 4; way++) {
      if (kind === 'blink' && way > 1) continue;
      for (let n = 0; n < count; n++) for (const name of namesOf(kind, way, n)) assert.ok(name in baked.frames, name);
    }
  }
});

test('through a whole day there is one picture of him and one of his flag, where the plan has him', () => {
  const screen = painter();
  const pip = createPip(/** @type {any} */ (screen));
  const at = spot();
  const kinds = new Set();
  for (let t = 0; t <= 1200; t += 0.25) {
    screen.seen.length = 0;
    pip.put(plan, t, { calm: false });
    assert.equal(screen.seen.length, 2);
    const [body, flag] = screen.seen;
    assert.ok(body.name && flag.name.startsWith('flag.'), `${t}: ${body.name} ${flag.name}`);
    const where = plan.pip?.(t, at);
    assert.deepEqual([body.x, body.y, flag.x, flag.y], [where?.x, where?.y, where?.x, where?.y]);
    kinds.add(body.name.split('.')[0]);
  }
  for (const kind of ['walk', 'sit', 'wave', 'bin']) assert.ok(kinds.has(kind), kind);
});

test('before his pictures are there nothing is put, and without a day of his own he sits beside the gate', () => {
  const none = painter(false);
  createPip(/** @type {any} */ (none)).put(plan, 0, { calm: false });
  assert.equal(none.seen.length, 0);
  const screen = painter();
  createPip(/** @type {any} */ (screen)).put(/** @type {any} */ ({}), 100, { calm: false });
  assert.deepEqual([screen.seen[0].x, screen.seen[0].y], [SPOT.x, SPOT.y]);
});

test('he points at what is being put down, and waves at the gate', () => {
  const at = { x: 30, y: 50, turn: 0, doing: 'wait', far: 0 };
  const now = { t: 400, seconds: 1, calm: false, moving: false, ghost: { x: 30, y: 40 } };
  const out = /** @type {any} */ ({});
  assert.deepEqual({ ...pose(at, now, out) }, { kind: 'point', way: 3, n: 0 });
  assert.equal(pose({ ...at, doing: 'wave' }, { ...now, ghost: null }, out).kind, 'wave');
});

test('far out the large flag stands in for the small one', () => {
  for (const [zoom, far] of /** @type {const} */ ([[0.2, true], [0.5, false], [1.6, false]])) {
    const screen = painter(true, zoom);
    createPip(/** @type {any} */ (screen)).put(plan, 100, { calm: false });
    assert.equal(screen.seen[1].name === 'flag.far', far, `zoom ${zoom}: ${screen.seen[1].name}`);
  }
});

test('a paw that goes to and fro never jumps a picture', () => {
  const out = /** @type {any} */ ({});
  for (const calm of [false, true]) {
    let last = null;
    for (let seconds = 0; seconds < 3; seconds += 1 / 60) {
      const n = pose({ x: 30, y: 60, turn: 0, doing: 'wave', far: 0 }, { t: 400, seconds, calm, moving: false, ghost: null }, out).n;
      if (last !== null) assert.ok(Math.abs(n - last) <= 1, `${last} to ${n}`);
      last = n;
    }
  }
});
