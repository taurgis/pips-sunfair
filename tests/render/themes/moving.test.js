/** What runs about in a dressed park keeps the colour of where it is at home: the cars of a coaster and the little train. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPark } from '../../../src/core/park/index.js';
import { createRideDrawing } from '../../../src/render/park/rides.js';
import { createTrains } from '../../../src/render/trains/index.js';
import { createThemes } from '../../../src/render/themes/index.js';
import { planDay } from '../../../src/core/day/index.js';
import { openTiles } from '../../../tools/coaster/parks.mjs';
import { KINDS, stroke } from '../../../tools/coaster/strokes.mjs';
import { richState } from '../../core/park/parks.js';
import { strokeOf } from '../../core/train/strokes.js';
import { fakePainter, MODELS } from '../park/fake.js';

const models = { of: (name) => MODELS.get(name) ?? null };

/** A dressed park with a coaster and a train, and what the themes of its view pass on to `painter`. */
function dressed(theme) {
  const state = richState();
  // The train comes on a later day.
  state.day = 9;
  const park = createPark(state);
  for (let k = 0; k < 60 && !park.state.trains?.length; k++) park.ask({ do: 'train', line: strokeOf(k) }, 0);
  const tiles = openTiles(park);
  for (let n = 0; n < 200; n++) if (park.ask({ do: 'track', line: stroke(n, tiles, KINDS[n % KINDS.length]) }, 0).ok) break;
  assert.equal(park.ask({ do: 'theme', theme }, 0).ok, true);
  const painter = fakePainter();
  const themes = createThemes(/** @type {any} */ (painter));
  themes.view(/** @type {any} */ ({ setPark() {} })).setPark(park);
  return { park, painter, themes };
}

/** The rows that each car of `name` has worn, one set for each car, over all of `painter.puts` of the frames. */
function note(painter, name, worn) {
  painter.puts.filter((put) => put.live && put.model === name).forEach((put, car) => (worn[car] ??= new Set()).add(put.paint));
  painter.clear();
}

for (const theme of ['christmas', 'lunar', 'halloween']) {
  test(`${theme}: each car of a coaster keeps one colour for a whole lap`, () => {
    const { park, painter, themes } = dressed(theme);
    const ride = park.state.rides.find((other) => other.kind === 'coaster');
    const rides = createRideDrawing(themes.painter, models);
    rides.show(park, null);
    const long = rides.lap(ride, 0);
    assert.ok(long > 5);
    const worn = [];
    for (let seconds = 0; seconds < long; seconds += 0.1) {
      rides.put(ride.opens + 1, false, undefined, null, undefined, seconds);
      rides.flush();
      note(painter, 'coaster-car', worn);
    }
    assert.ok(worn.length > 1, 'the cars were drawn');
    for (const rows of worn) assert.equal(rows.size, 1, `rows ${[...rows]}`);
  });

  test(`${theme}: each basket of the train keeps one colour all day`, () => {
    const { park, painter, themes } = dressed(theme);
    painter.lines = () => {};
    const trains = createTrains(themes.painter);
    trains.setPark(park);
    const plan = planDay(park.dayInput());
    const worn = [];
    for (let t = 100; t < 900; t += 2) {
      trains.put(plan, t, 0, false);
      trains.flush();
      note(painter, 'train-basket', worn);
    }
    assert.ok(worn.length > 1, 'the train was drawn');
    for (const rows of worn) assert.equal(rows.size, 1, `rows ${[...rows]}`);
  });
}
