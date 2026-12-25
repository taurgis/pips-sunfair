/**
 * @file What Pip does in the car: he comes up into the wind once, nothing calm comes twice, his paws stay on the bar
 * and his head stays out of the car. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readTrack, trackOf } from '../../../src/core/coaster/index.js';
import { CALMS, DROPS, poseOfAct } from '../../../src/render/along/acts.js';
import { boxesOf, createFigure, PIECES } from '../../../src/render/along/figure.js';
import { createPipMoves, moment } from '../../../src/render/along/pip.js';
import { createSeat, inCar, SEATS } from '../../../src/render/along/seat.js';
import { makePark, openTiles } from '../../../tools/coaster/parks.mjs';
import { KINDS, stroke } from '../../../tools/coaster/strokes.mjs';
import { shapes, trianglesOf } from '../../../tools/ride-room/park.mjs';

function seats(count) {
  const park = makePark(1, 3, 6);
  const found = [];
  for (let i = 0; i < 80 && found.length < count; i++) {
    const drawn = trackOf(stroke(i, openTiles(park), KINDS[i % KINDS.length]), park);
    if (drawn.ok) found.push(createSeat(readTrack(drawn.points)));
  }
  return found;
}

test('he comes up into the wind at one drop only, he greets once, and no calm thing comes twice', () => {
  const some = seats(12);
  assert.equal(some.length, 12);
  for (const seat of some) {
    const { acts, drops } = createPipMoves(seat, [], false);
    const names = acts.map((act) => act.name);
    assert.equal(names.filter((name) => name === 'wind').length, drops.length ? 1 : 0, names.join());
    const calm = names.filter((name) => name in CALMS);
    assert.equal(new Set(calm).size, calm.length, names.join());
    assert.equal(calm.filter((name) => name === 'greet').length, 1, names.join());
    assert.ok(new Set(names).size >= 4, names.join());
    for (const act of acts.filter((one) => one.name in CALMS)) {
      assert.ok(act.from >= Math.max(0.8, seat.open) && act.to <= seat.shut, `${act.name} in the station`);
      for (const other of acts) assert.ok(other === act || other.to <= act.from || other.from >= act.to, `${act.name} and ${other.name}`);
    }
  }
});

test('in calm motion he does none of it', () => {
  for (const seat of seats(3)) assert.deepEqual(createPipMoves(seat, [], true).acts, []);
});

const EVERY = [...Object.keys(DROPS).map((n) => [n, 3]), ...Object.entries(CALMS).map(([n, [s]]) => [n, s])];

/** What he does at `share` of an act, as his figure asks for it. */
function momentOf(name, seconds, share) {
  const pose = poseOfAct({ name, from: 0 }, seconds * share);
  return Object.assign(moment(), {
    turn: -(pose.child ?? 0), body: -(pose.side ?? 0), nod: pose.nod ?? 0, tilt: pose.tilt ?? 0, lean: pose.low ?? 0,
    up: pose.up ?? 0, pat: pose.pat ?? 0, out: pose.out ?? 0, ears: pose.back ?? 0, mouth: pose.mouth ?? 0, lids: Boolean(pose.shut),
  });
}

test('his front paws stay on the bar whatever his body does, and only the near one comes off it, to pat', () => {
  const entry = shapes.find('pip', 'friend');
  const boxes = boxesOf(entry);
  const figure = createFigure(boxes);
  const still = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]);
  const end = (poses, part) => {
    const p = [(boxes[part].min[0] + boxes[part].max[0]) / 2, boxes[part].min[1], boxes[part].max[2]];
    return [0, 1, 2].map((r) => dot(poses.subarray(part * 12 + r * 4, part * 12 + r * 4 + 3), p) + poses[part * 12 + r * 4 + 3]);
  };
  const at = (now) => figure.pose(now, still, 0, new Float32Array(PIECES * 12));
  const rest = at(moment());
  let highest = 0;
  for (const [name, seconds] of EVERY) {
    for (let share = 0.05; share < 1; share += 0.05) {
      const now = momentOf(name, seconds, share);
      const poses = at(now);
      for (const part of [4, 5]) {
        const off = end(poses, part).map((v, k) => v - end(rest, part)[k]);
        highest = Math.max(highest, off[1]);
        if (now.pat > 0) off[1] = Math.min(off[1], 0);
        assert.ok(Math.hypot(...off) < 0.02, `${name}: paw ${part} slides ${Math.hypot(...off).toFixed(3)}`);
      }
    }
  }
  assert.ok(highest > 0.05, 'he never pats');
});

const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Whether the line from p to q goes through the triangle of nine numbers. */
function through(p, q, t) {
  const a = [t[0], t[1], t[2]];
  const one = minus([t[3], t[4], t[5]], a);
  const two = minus([t[6], t[7], t[8]], a);
  const way = minus(q, p);
  const h = cross(way, two);
  const det = dot(one, h);
  if (Math.abs(det) < 1e-12) return false;
  const from = minus(p, a);
  const u = dot(from, h) / det;
  const side = cross(from, one);
  const v = dot(way, side) / det;
  const w = dot(two, side) / det;
  return u >= 0 && u <= 1 && v >= 0 && u + v <= 1 && w > 0 && w < 1;
}

test('his head, ears and mouth go through no part of the car, whatever he does', () => {
  const entry = shapes.find('pip', 'friend');
  const [at, count, cornersAt, used] = entry.lods[0];
  const view = new DataView(entry.data.buffer, entry.data.byteOffset);
  const points = Array.from({ length: count }, (_, i) => ({
    p: [0, 1, 2].map((k) => view.getInt16(at + i * 12 + k * 2, true) / 2000),
    part: view.getUint8(at + i * 12 + 6),
  }));
  const corners = Array.from({ length: used }, (_, i) => view.getUint16(cornersAt + i * 2, true));
  const car = [];
  trianglesOf({ entry: shapes.find('coaster-car', '0'), x: 0, h: 0, y: 0, turn: 0, pitch: 0, roll: 0, low: 1 }, 0, (t) => car.push([...t]));
  const figure = createFigure(boxesOf(entry));
  // The car at rest and level, where the shape's own places are the car's.
  const seat = inCar([0, 0, 0, 0, 0, 0], SEATS.pip, SEATS.up, SEATS.ahead, {});
  const origin = inCar([0, 0, 0, 0, 0, 0], 0, 0, 0, {});
  const pipCar = new Float32Array([1, 0, 0, seat.x, 0, 1, 0, seat.h, 0, 0, 1, seat.y]);
  const axes = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(([a, b, c]) => {
    const p = inCar([0, 0, 0, 0, 0, 0], a, b, c, {});
    return [p.x - origin.x, p.h - origin.h, p.y - origin.y];
  });
  const boxes = car.map((t) => [0, 1, 2].map((k) => [Math.min(t[k], t[k + 3], t[k + 6]), Math.max(t[k], t[k + 3], t[k + 6])]));
  const overlap = (n, low, high) => boxes[n].every(([a, b], k) => low[k] <= b && high[k] >= a);

  for (const [name, seconds] of EVERY) {
    for (const share of [0.2, 0.35, 0.5, 0.65, 0.8]) {
      const now = momentOf(name, seconds, share);
      const poses = figure.pose(now, pipCar, 0, new Float32Array(PIECES * 12));
      const placed = points.map(({ p, part }) => {
        const park = [0, 1, 2].map((r) => dot(poses.subarray(part * 12 + r * 4, part * 12 + r * 4 + 3), p) + poses[part * 12 + r * 4 + 3]);
        return axes.map((a) => dot(a, minus(park, [origin.x, origin.h, origin.y])));
      });
      const seen = (part) => [1, 2, 3].includes(part) || (part === 6 && now.mouth > 0);
      const head = placed.filter((_, i) => seen(points[i].part));
      const [low, high] = [Math.min, Math.max].map((end) => [0, 1, 2].map((k) => head.reduce((most, p) => end(most, p[k]), head[0][k])));
      // Only what of the car lies where his head is now.
      const near = car.filter((_, n) => overlap(n, low, high));
      for (let i = 0; i < corners.length; i += 3) {
        const { part } = points[corners[i]];
        if (!seen(part)) continue;
        for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) {
          const [p, q] = [placed[corners[i + a]], placed[corners[i + b]]];
          assert.ok(!near.some((one) => through(p, q, one)), `${name}: part ${part} in the car`);
        }
      }
    }
  }
});
