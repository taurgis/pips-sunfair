// Riding along on a coaster: no tree comes into the car, anywhere on the way. What would is left out of the ride.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readTrack } from '../../../src/core/coaster/index.js';
import { planDay } from '../../../src/core/day/index.js';
import { createPark } from '../../../src/core/park/index.js';
import { coasterRide } from '../../../src/render/along/coaster-ride.js';
import { createSeat, inCar } from '../../../src/render/along/seat.js';
import { CROWNS } from '../../../src/render/along/who.js';
import { FILLS, makePark, openTiles } from '../../../tools/coaster/parks.mjs';
import { KINDS, stroke } from '../../../tools/coaster/strokes.mjs';
import { createScenery, shapes, trianglesOf } from '../../../tools/ride-room/park.mjs';
import { meets } from '../../../tools/ride-room/space.mjs';

/** The car in its own space: its middle and half its size, aside, up and ahead. */
const MID = [0, 0.27, 0.045];
const HALF = [0.38, 0.19, 0.325];

/**
 * A full park whose coaster passes close under the crown of a stone pine. The park is filled at random from all the
 * rides there are, so a new ride moves its things about: then another stroke has to be looked up.
 */
function planted() {
  const full = FILLS.find((fill) => fill.name === 'full');
  const base = makePark(5, full.rides, full.things);
  const park = createPark(structuredClone(base.state));
  assert.ok(park.ask({ do: 'track', line: stroke(107, openTiles(park), KINDS[107 % KINDS.length]) }, 0).ok, 'the track is laid');
  return park;
}

/** The corners of a triangle of the park as the car sees them, from the middle of the car's room. */
function inside(tri, axes, from) {
  return [0, 3, 6].map((i) => {
    const d = [tri[i] - from.x, tri[i + 1] - from.h, tri[i + 2] - from.y];
    return axes.map((a, k) => a[0] * d[0] + a[1] * d[1] + a[2] * d[2] - MID[k]);
  });
}

test('no tree comes into the car, anywhere along the track', async () => {
  const park = planted();
  const plan = planDay(park.dayInput()).result();
  const scenery = await createScenery(park, plan);
  const id = park.state.rides.find((ride) => ride.track).id;
  const ride = coasterRide({ park, plan, world: /** @type {any} */ ({ recorder: scenery.recorder, shapes }) }, id);
  const { still, moving } = await scenery.at(300, 0);
  const trees = [...still, ...moving].filter((thing) => CROWNS.test(thing.model));
  ride.frame(0);
  const drawn = trees.filter((tree) => !ride.hidden(tree.model, tree.x, tree.h, tree.y));
  const seat = createSeat(readTrack(park.state.rides.find((one) => one.id === id).track));
  const places = [];
  for (let sec = 0; sec <= seat.seconds; sec += 0.1) {
    const car = seat.car(sec, [0, 0, 0, 0, 0, 0]);
    const from = inCar(car, 0, 0, 0, { x: 0, h: 0, y: 0 });
    const axes = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((unit) => {
      const p = inCar(car, unit[0], unit[1], unit[2], { x: 0, h: 0, y: 0 });
      return [p.x - from.x, p.h - from.h, p.y - from.y];
    });
    places.push({ from, axes });
  }
  const found = new Map();
  for (const tree of drawn) {
    trianglesOf(tree, 0, (tri) => {
      for (const { from, axes } of places) {
        if (Math.hypot(tri[0] - from.x, tri[2] - from.y) > 2) continue;
        if (meets(inside(tri, axes, from), HALF)) found.set(tree.model, (found.get(tree.model) ?? 0) + 1);
      }
    });
  }
  scenery.dispose();
  assert.deepEqual([...found.keys()], [], `trees in the car: ${JSON.stringify([...found])}, of ${drawn.length} trees drawn`);
  assert.ok(drawn.length < trees.length, 'a tree beside the rails is left out');
});
