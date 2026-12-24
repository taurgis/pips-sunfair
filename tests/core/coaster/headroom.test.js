/** Who walks under a coaster does not touch it: the heights of the rules against the real figures of the park. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { makeField, trackOf } from '../../../src/core/coaster/index.js';
import { BELOW, RAIL, WALK } from '../../../src/core/coaster/rules.js';
import { siteOf } from '../../../src/core/coaster/site.js';
import { loadModels } from '../../../tools/bake/models.mjs';
import { makePark, openTiles } from '../../../tools/coaster/parks.mjs';
import { SHAPES, placesOn } from './shapes.mjs';

/** The top of a figure in the postures in which it is tallest, in tiles. */
function highest(model) {
  let high = 0;
  for (const [name, make] of Object.entries(model.frames)) {
    if (model.set === 'visitors' && !/^\d+\.(stand|walk\.0|cheer)\./.test(name)) continue;
    const figure = make();
    figure.updateMatrixWorld(true);
    high = Math.max(high, new THREE.Box3().setFromObject(figure, true).max.y);
  }
  return high;
}

test('the tallest visitor, with ears, and an umbrella pass under the lowest rail over a path', async () => {
  const models = await loadModels();
  const walkers = [...models.values()].filter((model) => model.set === 'visitors' || model.name === 'umbrella');
  assert.ok(walkers.length > 5);
  const tallest = Math.max(...walkers.map(highest));
  assert.ok(tallest > 0.7, `${tallest}: the figures were measured`);
  assert.ok(WALK - BELOW >= tallest + 0.15, `${tallest} under a rail at ${WALK}`);
});

test('no track comes lower than that over a path or a yard, and brakes may cross at the height of the station', () => {
  const park = makePark(1, 6, 30);
  const field = makeField(siteOf(park));
  const places = placesOn(openTiles(makePark(1)));
  let over = 0;
  for (const draw of [SHAPES.circle, SHAPES.eight, SHAPES.heart, SHAPES.zigzag]) {
    for (const [x, y] of places.slice(1, 4)) {
      const answer = trackOf(draw(x, y), park);
      assert.ok(answer.ok);
      const { track } = answer;
      for (let i = 0; i < track.n; i++) {
        if (!field.walk(track.x[i], track.y[i])) continue;
        over++;
        assert.ok(track.h[i] >= RAIL - 0.02, `${track.h[i]} at ${track.x[i]}, ${track.y[i]}`);
      }
    }
  }
  assert.ok(over > 0);
});
