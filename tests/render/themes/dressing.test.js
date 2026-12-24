/**
 * A park in a theme (src/render/themes/): which tiles wear it, how it spreads, what the wrapper does with what the view
 * gives, that the day is the same with and without, and that paths stay darker than the snow.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lookPark } from '../../../src/app/look.js';
import { createThemes } from '../../../src/render/themes/index.js';
import { createSpread } from '../../../src/render/themes/spread.js';
import { fillTiles } from '../../../src/render/themes/tiles.js';
import { RIDES } from '../../../src/shared/catalog/index.js';
import { tileOf } from '../../../src/shared/iso.js';
import { THEMES } from '../../../src/shared/themes/index.js';

const N = 64;
const dress = (park, what) => assert.equal(park.ask({ do: 'theme', ...what }, 0).ok, true);
const worn = (park) => {
  const [themes, lots] = [new Uint8Array(N * N), new Uint8Array(N * N)];
  const whole = fillTiles(park, themes, lots);
  return { themes, lots, whole };
};

test('one ride, an area and the whole park', () => {
  const park = lookPark();
  const ride = park.state.rides.find((other) => other.kind === 'carousel');
  const on = tileOf(ride.x + 1, ride.y + 1);
  assert.equal(worn(park).themes.some((t) => t), false);

  dress(park, { id: ride.id, theme: 'christmas' });
  const one = worn(park);
  assert.equal(one.themes[on], 1);
  assert.equal(one.themes.filter((t) => t).length <= RIDES.carousel.w * RIDES.carousel.h, true);
  assert.equal(one.whole, false);

  dress(park, { theme: 'christmas' });
  assert.equal(worn(park).whole, true);
  assert.equal(worn(park).themes.every((t) => t === 1), true);

  dress(park, { id: ride.id, theme: 'plain' });
  assert.equal(worn(park).themes[on], 0, 'a ride that is told to stay plain does');
  dress(park, { area: 'meadow', theme: 'plain' });
  assert.equal(worn(park).themes[tileOf(30, 50)], 0, 'and so does an area of a dressed park');
});

test('the day is the same with and without', () => {
  const park = lookPark();
  const before = JSON.stringify(park.dayInput());
  dress(park, { theme: 'christmas' });
  dress(park, { id: park.state.rides[0].id, theme: 'plain' });
  assert.equal(JSON.stringify(park.dayInput()), before);
});

test('a whole park spreads from the middle of the screen, a few tiles and a calm park change at once', () => {
  const [shown, wanted] = [new Uint8Array(N * N), new Uint8Array(N * N)];
  const flips = [];
  const spread = createSpread(shown, wanted, (tile) => flips.push(tile));
  const count = () => shown.reduce((sum, t) => sum + t, 0);
  const camera = { x: 32, y: 32, zoom: 1 };

  wanted.fill(1);
  assert.equal(spread.start(camera), false);
  spread.step(10);
  assert.equal(count(), 0);
  spread.step(10.45);
  const half = count();
  assert.ok(half > 0 && half < N * N, `${half} tiles half way`);
  assert.equal(shown[tileOf(32, 32)], 1);
  assert.equal(shown[0], 0);
  spread.step(11);
  assert.equal(count(), N * N);
  assert.equal(flips.length, N * N);
  assert.equal(spread.step(12), false);

  wanted.fill(1);
  wanted.fill(0, 0, 25);
  assert.equal(spread.start(camera), true, 'a lot');
  assert.equal(count(), N * N - 25);

  wanted.fill(0);
  assert.equal(spread.start(null), true, 'calm');
  assert.equal(count(), 0);
});

/** A painter that only notes what it is told. */
function noting() {
  const ids = [];
  const told = { still: new Map(), put: [], rows: [], map: null, loaded: [] };
  return {
    told,
    ids,
    painter: /** @type {any} */ ({
      id: (model, frame = 'e') => {
        const name = `${model} ${frame}`;
        if (!ids.includes(name)) ids.push(name);
        return ids.indexOf(name) + 1;
      },
      has: () => true,
      load: () => Promise.resolve(),
      facts: () => ({ tall: 2, hang: { rim: [[[-0.4, 0.4, 1], [0.4, 0.4, 1]]], top: [], post: [], front: [], foot: [] } }),
      still: (block, items, count) => told.still.set(block, Array.from({ length: count }, (_, i) => Array.from(items.slice(i * 7, i * 7 + 7)))),
      put: (...item) => told.put.push(item),
      map: (ground, paint) => (told.map = paint),
      colours: (row, colours) => told.rows.push([row, colours.snow ?? 0]),
      frame: () => {},
    }),
  };
}

test('what stands and moves is dressed, a ghost is not, and it all comes off again', () => {
  const { painter, told, ids } = noting();
  const themes = createThemes(painter);
  const park = lookPark();
  const view = themes.view(/** @type {any} */ ({ setPark: () => Promise.resolve(), changed: () => {}, draw: () => {} }));
  view.setPark(park);
  const stall = park.state.things.find((thing) => thing.kind === 'chips');
  const [x, y] = [(stall.tile % N) + 0.5, Math.floor(stall.tile / N) + 0.5];
  const block = Math.floor(y / 16) * 4 + Math.floor(x / 16);
  const chips = themes.painter.id('chips', 'e');
  const given = new Float32Array([chips, x, 0, y, 0, 0, 0]);
  themes.painter.map(new Uint8Array(N * N));
  themes.painter.still(block, given, 1);
  assert.deepEqual(told.still.get(block), [Array.from(given)]);

  dress(park, { theme: 'lunar' });
  view.changed();
  for (let frame = 0; frame < 4; frame++) themes.painter.frame(/** @type {any} */ ({ x, y, zoom: 1 }), /** @type {any} */ (null), frame / 10);
  assert.ok(told.still.get(block).slice(1).every((item) => ids[item[0] - 1].startsWith('lunar-')), 'each theme its own pieces');

  dress(park, { theme: 'christmas' });
  view.changed();
  for (let frame = 4; frame < 40; frame++) themes.painter.frame(/** @type {any} */ ({ x, y, zoom: 1 }), /** @type {any} */ (null), frame / 10);
  const dressed = told.still.get(block);
  assert.ok(dressed.length > 1, 'pieces hang on it');
  assert.ok(dressed[0][6] >= 200, 'in the colours of the theme');
  assert.ok(dressed.slice(1).every((item) => ids[item[0] - 1].startsWith('christmas-')));
  assert.ok(told.map.every((row) => row >= 200));

  themes.painter.put(chips, x, 0, y, 0, 16, 0);
  assert.equal(told.put.at(-1)[6], 0, 'a ghost keeps its own colours');

  dress(park, { theme: null });
  view.changed();
  for (let frame = 40; frame < 80; frame++) themes.painter.frame(/** @type {any} */ ({ x, y, zoom: 1 }), /** @type {any} */ (null), frame / 10);
  assert.deepEqual(told.still.get(block), [Array.from(given)]);
});

test('in every theme a path is told from the ground beside it, also in grey', () => {
  const light = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
  const mean = (list) => list.reduce((sum, v) => sum + v, 0) / list.length;
  for (const [name, { land, snow }] of Object.entries(THEMES)) {
    const ground = ['meadow', 'meadowMid', 'garden', 'gardenMid'].map((key) => light(land[key]));
    const stones = ['stone', 'stoneMid', 'stoneDark'].map((key) => light(land[key]));
    // paths are darker than snow and lighter than grass
    const apart = (mean(ground) - mean(stones)) * (snow ? 1 : -1);
    assert.ok(apart > 0.1, `${name}: ${mean(ground)} against ${mean(stones)}`);
    assert.ok(Math.min(...ground) - light(land.edge) > 0.25, `${name}: the line between them is dark`);
  }
});

test('something falls over every dressed park, and nothing falls or rises in calm motion', () => {
  for (const name of Object.keys(THEMES)) {
    const { painter } = noting();
    const falls = [];
    painter.frame = (camera, light, seconds, extra) => falls.push(extra?.fall);
    const themes = createThemes(painter);
    const park = lookPark();
    const view = themes.view(/** @type {any} */ ({ setPark: () => Promise.resolve(), changed: () => {}, draw: () => {} }));
    view.setPark(park);
    dress(park, { theme: name });
    view.changed();
    const light = /** @type {any} */ ({ sky: [1, 1, 1], sun: [1, 1, 1], dir: [0, 1, 0], night: 0, along: 0, wet: 0 });
    const frame = (calm) => {
      view.draw(0, /** @type {any} */ ({ x: 32, y: 52, zoom: 1 }), 0, calm);
      themes.painter.frame(/** @type {any} */ ({ x: 32, y: 52, zoom: 1 }), light, 1);
      return falls.at(-1);
    };
    assert.ok(frame(false), `${name}: something falls`);
    assert.equal(frame(true), undefined, `${name}, calm: nothing`);
  }
});
