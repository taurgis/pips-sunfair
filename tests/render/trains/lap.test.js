/** The lap of honour of a train that was just laid: where it goes, where it stops short, and when it is on a crossing. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { LENGTH, SAMPLES, readTrain } from '../../../src/core/train/index.js';
import { lapOf, secondsFor, share } from '../../../src/render/trains/lap.js';

const read = ({ train, paths }) => readTrain(train, new Set(paths));
const nobody = () => false;
/** Every sixtieth of a second of a lap. */
const frames = (lap) => Array.from({ length: Math.floor(lap.seconds * 60) + 1 }, (_, i) => lap.offset(i / 60));
const mod = (a, b) => ((a % b) + b) % b;

test('it pulls away, runs and brakes, and never goes back on the way', () => {
  let last = 0;
  for (let u = 0; u <= 9; u += 1 / 60) {
    const done = share(u, 9);
    assert.ok(done >= last && done - last < 0.003, `${u}`);
    last = done;
  }
  assert.equal(share(9, 9), 1);
});

test('a loop is driven once round, to the very place where the timetable has the train', () => {
  const rails = read(SAMPLES.loop);
  const lap = lapOf(rails, rails.stops[0].s, nobody);
  const way = frames(lap);
  assert.ok(way.every((at, i) => !i || (at >= way[i - 1] && at - way[i - 1] < 0.12)), 'smooth and forward');
  assert.ok(Math.abs(lap.offset(lap.seconds) - rails.line.length) < 1e-9);
  assert.equal(lap.seconds, secondsFor(rails.line.length));
});

test('a line with two ends is driven there and back, and the train stays on it', () => {
  const rails = read(SAMPLES.line);
  for (const stop of rails.stops) {
    const lap = lapOf(rails, stop.s, nobody);
    for (const by of frames(lap)) {
      assert.ok(stop.s + by >= LENGTH - 1e-6 && stop.s + by <= rails.line.length + 1e-6, `${stop.s + by}`);
    }
    assert.ok(Math.abs(lap.offset(lap.seconds)) < 1e-9, 'back where it was');
  }
});

test('it never runs into somebody who stands on a crossing', () => {
  const rails = read(SAMPLES.crossing);
  assert.ok(rails.crossings.length, 'the sample has a crossing');
  const free = lapOf(rails, rails.stops[0].s, nobody);
  assert.ok(free.times[0].length, 'and the lap goes over it');
  for (const stop of rails.stops) {
    const lap = lapOf(rails, stop.s, () => true);
    if (!lap) continue;
    assert.deepEqual(lap.times, rails.crossings.map(() => []), 'never on it');
    for (const by of frames(lap)) {
      for (const { from, to } of rails.crossings) {
        const head = stop.s + by;
        const on = rails.closed ? mod(head - from, rails.line.length) < to - from + LENGTH : head > from && head - LENGTH < to;
        assert.equal(on, false, `stop ${stop.s}, head ${head}`);
      }
    }
  }
});
