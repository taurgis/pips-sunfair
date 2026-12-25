/** @file A coaster that was moved or pulled today stays until its riders are off, on posts of its own. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { trackOf } from '../../../src/core/coaster/index.js';
import { createTrack } from '../../../src/render/track/index.js';
import { makePark, openTiles } from '../../../tools/coaster/parks.mjs';
import { KINDS, stroke } from '../../../tools/coaster/strokes.mjs';

test('the coaster that was there keeps its posts beside the one that comes in its place', () => {
  const park = makePark(1, 3, 6);
  let drawn = null;
  for (let i = 0; i < 40 && !drawn?.ok; i++) drawn = trackOf(stroke(i, openTiles(park), KINDS[i % KINDS.length]), park);
  assert.ok(drawn.ok);
  const { points, low } = drawn;
  const old = { id: 90, kind: 'coaster', x: drawn.station.x, y: drawn.station.y, paint: 0, opens: 0, track: { points, low } };
  const plan = /** @type {any} */ ({ input: { rides: [] } });
  /** How many numbers the old track is drawn with, beside `others`. */
  const sizeBeside = (...others) => {
    let size = 0;
    const layer = createTrack(/** @type {any} */ ({ lines: (name, data) => { if (name === 'coaster-90') size = data?.length ?? 0; } }));
    layer.setPark(/** @type {any} */ ({ state: { ...park.state, rides: [...park.state.rides, ...others] }, world: park.world }));
    layer.put(plan, 100, { calm: true, seconds: 0 });
    return size;
  };
  const alone = sizeBeside({ ...old, until: 300 });
  assert.ok(alone > 0);
  assert.equal(sizeBeside({ ...old, until: 300 }, { ...old, id: 91, opens: 300 }), alone);
  assert.ok(sizeBeside({ ...old, until: 300 }, { ...old, id: 91, opens: 100 }) < alone, 'one that did stand beside it is kept clear of');
});

test('a track that goes is drawn faded while its riders finish, and is gone with them', () => {
  const park = makePark(1, 3, 6);
  let drawn = null;
  for (let i = 0; i < 40 && !drawn?.ok; i++) drawn = trackOf(stroke(i, openTiles(park), KINDS[i % KINDS.length]), park);
  const { points, low } = drawn;
  const old = { id: 90, kind: 'coaster', x: drawn.station.x, y: drawn.station.y, paint: 0, opens: 0, until: 300, track: { points, low } };
  const plan = /** @type {any} */ ({ input: { rides: [{ id: 90 }] }, stands: () => [0, 340] });
  const shown = new Map();
  const layer = createTrack(/** @type {any} */ ({ lines: (name, data) => (data ? shown.set(name, data.length) : shown.delete(name)) }));
  layer.setPark(/** @type {any} */ ({ state: { ...park.state, rides: [...park.state.rides, old] }, world: park.world }));
  const at = (t) => {
    layer.put(plan, t, { calm: true, seconds: 0 });
    return [...shown.keys()].filter((name) => name.endsWith('coaster-90'));
  };
  assert.deepEqual(at(299), ['coaster-90']);
  assert.deepEqual(at(300), ['ghost-coaster-90']);
  assert.deepEqual(at(340), []);
  assert.deepEqual(at(200), ['coaster-90'], 'the sun turned back');
});
