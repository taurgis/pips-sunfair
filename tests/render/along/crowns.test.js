// Riding along in the train: no crown of a tree comes into the basket, anywhere on the way round.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { planDay } from '../../../src/core/day/index.js';
import { createPark, newState } from '../../../src/core/park/index.js';
import { readTrain } from '../../../src/core/train/index.js';
import { trainRide } from '../../../src/render/along/train-ride.js';
import { TRAIN } from '../../../src/render/trains/numbers.js';
import { RAIL, unitAt } from '../../../src/render/trains/way.js';
import { AREAS, RIDES } from '../../../src/shared/catalog/index.js';
import { createScenery, shapes, trianglesOf } from '../../../tools/ride-room/park.mjs';
import { meets } from '../../../tools/ride-room/space.mjs';
import { strokeOf } from '../../core/train/strokes.js';

const TREES = ['tree', 'tree2', 'pink', 'spruce', 'stonepine', 'willow'];

/** A railway with every kind of tree planted as close beside it as the park lets one. */
function planted() {
  const state = newState('home');
  state.open = AREAS.map((area) => area.name).filter((name) => name === 'meadow' || name === 'garden');
  state.cart = 40;
  state.known = Object.values(RIDES).filter((spec) => !spec.giant).map((spec) => spec.kind);
  state.day = 9;
  const park = createPark(state);
  for (let k = 0; k < 60 && !park.state.trains?.length; k++) park.ask({ do: 'train', line: strokeOf(k) }, 0);
  const { line } = readTrain(park.state.trains[0], park.state.paths);
  let trees = 0;
  for (let i = 0; i < line.n; i += 6) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const kind = TREES[trees % TREES.length];
      if (park.ask({ do: 'thing', kind, x: Math.floor(line.x[i]) + dx, y: Math.floor(line.y[i]) + dy }, 0).ok) trees++;
    }
  }
  assert.ok(trees > 20, `${trees} trees beside the rails`);
  return park;
}

test('no crown of a tree comes into the basket, anywhere along the track', async () => {
  const park = planted();
  const plan = planDay(park.dayInput()).result();
  const scenery = await createScenery(park, plan);
  Object.assign(globalThis.window, { innerWidth: 4000, innerHeight: 4000 });
  const ride = trainRide({ park, plan, world: /** @type {any} */ ({ recorder: scenery.recorder, shapes }) }, park.state.trains[0].id);
  ride.enter(300, false);
  const { still, moving } = await scenery.at(300, 0);
  const trees = [...still, ...moving].filter((thing) => /^(tree2?|pink|(snow|stone)?pine|spruce|willow|palm)$/.test(thing.model)
    && !ride.hidden(thing.model, thing.x, thing.h, thing.y));
  // The basket as the eyes know it: from its rim to the top of its cloth, and as wide as the cloth.
  const half = [TRAIN.basket.roof.side, (TRAIN.basket.roof.top - TRAIN.basket.rim) / 2, TRAIN.basket.half];
  const mid = RAIL + TRAIN.basket.rim + half[1];
  const { line } = readTrain(park.state.trains[0], park.state.paths);
  const unit = { x: 0, y: 0, dx: 1, dy: 0, s: 0 };
  const found = new Map();
  for (const tree of trees) {
    trianglesOf(tree, 0, (tri) => {
      for (let s = 0; s < line.n * 0.125; s += 0.25) {
        unitAt(line, s, 1, unit);
        if (Math.hypot(tri[0] - unit.x, tri[2] - unit.y) > 2) continue;
        const corners = [0, 3, 6].map((i) => {
          const [dx, dy] = [tri[i] - unit.x, tri[i + 2] - unit.y];
          return [dx * unit.dy - dy * unit.dx, tri[i + 1] - mid, dx * unit.dx + dy * unit.dy];
        });
        if (meets(corners, half)) found.set(tree.model, (found.get(tree.model) ?? 0) + 1);
      }
    });
  }
  scenery.dispose();
  assert.deepEqual([...found.keys()], [], `crowns in the basket: ${JSON.stringify([...found])}, of ${trees.length} trees drawn`);
});
