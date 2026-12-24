import test from 'node:test';
import assert from 'node:assert/strict';
import { gridOf } from '../../../src/core/park/grid.js';
import { newState } from '../../../src/core/park/state.js';
import { AREAS } from '../../../src/shared/catalog/index.js';
import { N } from '../../../src/shared/iso.js';
import { worldOf } from '../../../src/core/world/index.js';
import {
  LENGTH, PULL, SAMPLES, SPEED, STOP, haltOf, passes, readTrain, tilesOf, timetable, trainAt,
} from '../../../src/core/train/index.js';

const world = worldOf('home');
const state = newState('home');
state.open = AREAS.map((area) => area.name);
const grid = gridOf(state, world);

/** Sea at most three tiles from land, where the rails lie on a bridge. */
function shallow(tile) {
  if (world.ground[tile]) return false;
  const [x, y] = [tile % N, Math.floor(tile / N)];
  for (let b = -3; b <= 3; b++) {
    for (let a = -3; a <= 3; a++) if (a * a + b * b <= 9 && world.ground[(y + b) * N + x + a]) return true;
  }
  return false;
}

const read = (name) => readTrain(SAMPLES[name].train, new Set(SAMPLES[name].paths));

test('the three sample railways lie on the land of the home island, straight at every stop and crossing', () => {
  for (const [name, { train, paths }] of Object.entries(SAMPLES)) {
    const { rails, corners, platforms } = tilesOf(train);
    for (const tile of rails) assert.ok(grid.free(tile) || shallow(tile), `${name}: rails at ${tile % N},${Math.floor(tile / N)}`);
    for (const tile of [...corners, ...platforms, ...paths]) assert.ok(grid.free(tile), `${name}: tile ${tile % N},${Math.floor(tile / N)}`);
    assert.equal(new Set([...rails, ...platforms]).size, rails.length + platforms.length, `${name}: nothing twice`);
    assert.ok(corners.every((tile) => !paths.includes(tile)), `${name}: no path where a bend cuts`);
    assert.ok(platforms.every((tile) => !paths.includes(tile)), `${name}: no path on a platform`);
    for (const stop of train.stops) {
      const { dir, rails: six } = haltOf(train, stop);
      assert.equal(dir % 2, 0);
      const from = train.way.findIndex((value) => Math.floor(value / 8) === six[0]);
      // The six tiles and the way out of the last: nothing turns at a stop. A line may end there.
      for (let k = 0; k <= six.length; k++) {
        const value = train.closed ? train.way[(from + k) % train.way.length] : train.way[from + k];
        if (value !== undefined) assert.equal(value % 8, dir, `${name}: straight`);
      }
      assert.ok(!six.some((tile) => paths.includes(tile)), `${name}: no crossing at a stop`);
    }
  }
  assert.equal(read('loop').crossings.length, 0);
  assert.equal(read('crossing').crossings.length, 2);
  assert.ok(SAMPLES.crossing.train.way.some((value) => !world.ground[Math.floor(value / 8)]), 'a bridge');
});

test('the train stands with its front at each stop, never faster than it may, without a jump', () => {
  for (const name of Object.keys(SAMPLES)) {
    const rails = read(name);
    const day = timetable(rails, 100, 1200, 130);
    assert.equal(day.visits[0].to, 130 + STOP);
    const out = {};
    assert.equal(trainAt(rails, day, 99, out), null);
    assert.equal(trainAt(rails, day, 1201, out), null);
    let before = null;
    let was = 0;
    for (let tick = 100; tick <= 500; tick += 0.05) {
      const at = trainAt(rails, day, tick, out);
      if (at.stop >= 0) assert.ok(Math.abs(at.head - rails.stops[at.stop].s) < 1e-9, `${name}: at its stop`);
      assert.ok(at.speed <= SPEED + 1e-9 && Math.abs(at.speed - was) <= PULL * 0.05 + 1e-9, `${name}: speed at ${tick}`);
      was = at.speed;
      for (const [p, part] of at.parts.entries()) {
        const long = Math.sqrt(part.dx * part.dx + part.dy * part.dy);
        assert.ok(Math.abs(long - 1) < 1e-9);
        if (before) assert.ok(Math.sqrt((part.x - before[p][0]) ** 2 + (part.y - before[p][1]) ** 2) <= SPEED * 0.05 + 0.002, `${name}: jump`);
      }
      before = at.parts.map((part) => [part.x, part.y]);
    }
  }
});

test('a loop goes round, a line goes to and fro and its wheels turn back', () => {
  const loop = timetable(read('loop'), 0, 1200);
  assert.deepEqual(loop.visits.slice(0, 4).map((visit) => visit.stop), [0, 1, 0, 1]);
  const line = read('line');
  const day = timetable(line, 0, 1200);
  const out = {};
  let far = 0;
  let turned = 0;
  for (let tick = 0; tick < 200; tick++) {
    const at = trainAt(line, day, tick, out);
    if (at.far < far) turned++;
    far = at.far;
  }
  assert.ok(turned > 10);
});

test('a crossing is taken just when some part of the train is over it', () => {
  for (const name of Object.keys(SAMPLES)) {
    const sample = SAMPLES[name];
    // A path under one tile of each straight piece, so that loops and lines have crossings too.
    const straight = sample.train.way.filter((value, k, way) => k && value % 2 === 0 && way[k + 1] % 8 === value % 8);
    const rails = readTrain(sample.train, new Set([...sample.paths, ...straight.map((value) => Math.floor(value / 8))]));
    const day = timetable(rails, 50, 700);
    const out = {};
    for (const crossing of rails.crossings) {
      const times = passes(rails, day, crossing);
      for (let tick = 50; tick <= 700; tick += 0.37) {
        const { head } = trainAt(rails, day, tick, out);
        const shifts = rails.closed ? [-1, 0, 1] : [0];
        const over = shifts.some((m) => {
          const s = head + m * rails.line.length;
          return s > crossing.from + 0.01 && s - LENGTH < crossing.to - 0.01;
        });
        const clear = shifts.every((m) => {
          const s = head + m * rails.line.length;
          return s < crossing.from - 0.01 || s - LENGTH > crossing.to + 0.01;
        });
        const said = times.some(([a, b]) => tick >= a && tick <= b);
        if (over) assert.ok(said, `${name}: over at ${tick}, not said`);
        if (clear) assert.ok(!said, `${name}: clear at ${tick}, said taken`);
      }
    }
  }
});
