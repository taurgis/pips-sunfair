import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { Euler, Quaternion } from 'three';

import { createNoises } from '../../../src/app/noises.js';
import { movingOf } from '../../../src/render/rides/form.js';
import { HOURS, OUT, hourAt, outFrom } from '../../../src/render/rides/sun-clock-hours.js';
import { floors, handAt } from '../../../src/render/rides/sun-clock.js';
import { BALCONY, BOB, CABIN, CABINS, DOOR, DOORS, EXIT, HIGH, HOUSE, LOW, PENDULUM, PIECE, WHEEL } from '../../../src/render/rides/sun-clock-shape.js';
import { readShape } from '../../../src/render/gl/shapes.js';
import { cubes, gap, surfaceOf } from '../../../tools/ride-sheet/measure.mjs';
import { put, shapeOf, shapesOf } from '../../../tools/ride-sheet/scene.mjs';
import { partOnly } from '../../helpers/part.mjs';

const TAU = Math.PI * 2;
const PART = partOnly(import.meta.url);
/** Ticks from one look at whoever walks to the next. */
const LOOK = PART ? 2.5 : 0.5;
const ride = await shapesOf('sun-clock');
const { show, round, spec } = ride;
const [start, end] = movingOf(round);
/** A tick of the day with nobody on the balcony, for what follows the round alone. */
const QUIET = 40;

const copy = (parts) => parts.map((p) => ({ ...p }));
const partsAt = (k, t, calm = false) => copy(show.parts(k, 0, calm, t)).filter((p) => p.live);
const partAt = (p) => put(shapeOf(ride.models, p), p.x, p.height, p.y, p.turn, p.pitch, p.roll);
const still = surfaceOf(ride.models.get('sun-clock').frames.e()).filter(Number.isFinite);
const stillNear = cubes(still);

/** How far from its own place each shape reaches. */
const reaches = new Map();
function reach(p) {
  const key = `${p.model} ${p.frame}`;
  if (!reaches.has(key)) {
    const points = surfaceOf(shapeOf(ride.models, p));
    let far = 0;
    for (let i = 0; i < points.length; i += 3) far = Math.max(far, Math.hypot(points[i], points[i + 1], points[i + 2]));
    reaches.set(key, far);
  }
  return reaches.get(key);
}

const turned = (p) => new Quaternion().setFromEuler(new Euler(p.pitch * TAU, p.turn * TAU, p.roll * TAU, 'YXZ'));

/** The parts by model, shape and which of them it is, so that one that comes or goes does not shift the others. */
function named(parts) {
  const seen = new Map();
  return new Map(parts.map((p) => {
    const name = `${p.model} ${p.frame}`;
    seen.set(name, (seen.get(name) ?? -1) + 1);
    return [`${name} ${seen.get(name)}`, p];
  }));
}

/** The furthest any point of a part moves from one picture to the next, over `from` to `to`, 60 pictures a second. */
function steps(from, to, calm, kOf) {
  const step = 1 / (60 * 0.6);
  let before = null;
  let most = { far: 0 };
  let least = Infinity;
  for (let t = from; t <= to; t += step) {
    const now = named(partsAt(kOf(t), t, calm));
    if (before) {
      let moved = 0;
      for (const [name, p] of now) {
        const q = before.get(name);
        if (!q) continue;
        const far = Math.hypot(p.x - q.x, p.y - q.y, p.height - q.height) + reach(p) * turned(p).angleTo(turned(q));
        moved = Math.max(moved, far);
        if (far > most.far) most = { far, name, t };
      }
      least = Math.min(least, moved);
    }
    before = now;
  }
  return { most, least };
}

test('at 60 pictures a second nothing jumps: no point moves 2 pixels of normal zoom, through the whole day', () => {
  for (const calm of [false, true]) {
    const { most } = steps(0, 1200, calm, (t) => show.time(round, t % (round.to + 30)));
    // 32 pixels a tile
    assert.ok(most.far < 0.0625, `${most.name} moves ${most.far.toFixed(3)} at tick ${most.t?.toFixed(2)}`);
  }
});

test('while the cabins go, no two pictures are the same', () => {
  const { least } = steps(start + 4, end - 4, false, (t) => show.time(round, t));
  assert.ok(least > 0.0005, `${least}`);
});

test('the hand, the pendulum, the doors, the bird and the animals follow the tick of the day alone', () => {
  const clock = (parts) => JSON.stringify(parts.filter((p) => !/cabin|rope|flap/.test(p.model)));
  for (const t of [0.5, 73, 290.4, 300.2, 1175]) {
    const first = clock(partsAt(-1, t));
    partsAt(0.3, 644);
    assert.equal(clock(partsAt(0.5, t)), first, `at tick ${t}`);
  }
  for (const [t, turn] of [[0, 8 / 12], [400, 0], [700, 3 / 12], [1200, 8 / 12]]) assert.ok(Math.abs(handAt(t) - turn) < 1e-9, `${t}`);
});

test('thirteen animals, one at a time, each on its own hour', () => {
  const who = new Map();
  for (let t = 0; t <= 1200; t += 0.5) {
    const names = new Set(partsAt(-1, t).filter((p) => p.model.startsWith('hour-')).map((p) => p.model));
    assert.ok(names.size <= 1, `two at once at tick ${t}`);
    for (const name of names) who.set(name, [...(who.get(name) ?? []), t]);
  }
  assert.deepEqual([...who.keys()], HOURS.map((name) => `hour-${name}`));
  [...who.values()].forEach((ticks, h) => {
    assert.ok(ticks[0] >= outFrom(h) && ticks.at(-1) <= outFrom(h) + OUT, `hour ${h + 8}`);
    assert.equal(hourAt(ticks[0]).hour, h);
  });
});

test('a cabin keeps clear of the tree, the house, the roof and the wheels at every height', () => {
  const cabin = surfaceOf(shapeOf(ride.models, partsAt(-1, QUIET).find((p) => p.model === 'sun-clock-cabin')));
  for (const [x, y] of CABINS) {
    for (let height = LOW; height <= HIGH + BOB + 1e-9; height += (HIGH + BOB - LOW) / (PART ? 16 : 80)) {
      const moved = cabin.map((v, i) => v + [x, height, y][i % 3]);
      const near = gap(moved, stillNear);
      assert.ok(near > 0.012, `${near.toFixed(3)} from what stands, at height ${height.toFixed(2)} of the cabin at ${x.toFixed(1)}`);
      for (let i = 0; i < moved.length; i += 3) {
        assert.ok(moved[i] >= -spec.cx && moved[i] <= spec.w - spec.cx && moved[i + 2] >= -spec.cy, `outside the lot at ${height}`);
        assert.ok(moved[i + 1] > 0, 'a cabin goes into the ground');
      }
    }
  }
});

test('a cable ends at its wheel: nothing of it sticks up through the roof, and it reaches the cabin', () => {
  for (const calm of [false, true]) {
    for (let k = 0; k <= 1; k += 0.01) {
      const ropes = partsAt(k, 300, calm).filter((p) => p.model === 'sun-clock-rope');
      for (const [c, height] of floors(k, calm).entries()) {
        const own = ropes.filter((p) => p.x === CABINS[c][0]).map((p) => p.height);
        assert.ok(Math.max(...own) + PIECE <= WHEEL + 1e-9, `above the wheel at ${k}`);
        assert.ok(Math.min(...own) <= height + CABIN.top, `short of the cabin at ${k}`);
      }
    }
  }
});

test('the roof and the tree keep inside the lot, and the pendulum swings past the trunk and its braces', () => {
  for (let i = 0; i < still.length; i += 3) {
    if (still[i + 1] < 1.2) continue;
    assert.ok(still[i] >= -spec.cx && still[i] <= spec.w - spec.cx && still[i + 2] >= -spec.cy && still[i + 2] <= spec.h - spec.cy,
      `outside the lot at ${[still[i], still[i + 1], still[i + 2]].map((n) => n.toFixed(2))}`);
  }
  const swinging = partsAt(-1, QUIET).find((p) => p.model === 'sun-clock-pendulum');
  for (const side of PART ? [-1, 1] : [-1, -0.5, 0, 0.5, 1]) {
    const points = surfaceOf(partAt({ ...swinging, roll: side * PENDULUM.swing }));
    // its hinge is in the floor of the house
    const hanging = [];
    for (let i = 0; i < points.length; i += 3) if (points[i + 1] < PENDULUM.height - 0.25) hanging.push(...points.slice(i, i + 3));
    assert.ok(gap(hanging, stillNear) > 0.012, `the pendulum touches at ${side}`);
  }
});

/** The points of a figure higher than `over` above the floor of the cabin at `height`. */
const above = (points, height) => {
  const out = [];
  for (let i = 0; i < points.length; i += 3) if (points[i + 1] > height) out.push(...points.slice(i, i + 3));
  return out;
};

test('riders sit side by side without touching each other, a post or the cap, ears and all', () => {
  const parts = partsAt(show.time(round, start), start);
  const cabins = parts.filter((p) => p.model === 'sun-clock-cabin');
  const bodies = Array.from({ length: spec.seats }, (_, n) => surfaceOf(ride.body(n, start).figure));
  bodies.forEach((points, n) => {
    const own = cabins[show.on(n)];
    for (let i = 0; i < points.length; i += 3) {
      assert.ok(points[i + 1] - own.height < CABIN.posts - 0.04, `seat ${n} has its head in the cap`);
      assert.ok(Math.hypot(points[i] - own.x, points[i + 2] - own.y) < CABIN.rim, `seat ${n} leans out of its cabin`);
    }
    const near = cubes(points);
    for (let m = n + 1; m < spec.seats; m++) assert.ok(gap(bodies[m], near) > 0.008, `seats ${n} and ${m} touch`);
    const cabin = above(surfaceOf(partAt(own)), own.height + 0.2);
    assert.ok(gap(cabin, near) > 0.012, `seat ${n} touches its cabin`);
  });
});

/** Every half tick of getting on or off: who walks goes through nobody and nothing. */
function walking(from, to) {
  const parts = partsAt(-1, QUIET).filter((p) => /cabin|flap/.test(p.model));
  // what stands or waits there, but for the floors and benches that they walk on
  const things = above(still, 0.3).concat(...parts.map((p) => above(surfaceOf(partAt(p)), p.height + 0.2)));
  const near = cubes(things);
  for (let t = from; t <= to; t += LOOK) {
    const bodies = Array.from({ length: spec.seats }, (_, n) => ride.body(n, t)).map((b) => b && { ...b, points: surfaceOf(b.figure) });
    bodies.forEach((one, n) => {
      if (!one?.walking) return;
      const [x, y, height] = one.at;
      // at the gates it is the way through them, which every ride has the same
      if ([DOOR, EXIT].some(([gx, gy]) => Math.hypot(x - gx, y - gy) < 0.45)) return;
      const upper = above(one.points, height + 0.16);
      assert.ok(gap(upper, near) > 0.008, `${n} walks into the ride at tick ${t}, at ${x.toFixed(2)}, ${y.toFixed(2)}`);
      const close = cubes(one.points);
      bodies.forEach((other, m) => {
        // two on one step of the way at the gates are the business of the day, not of the ride
        const atGate = other?.walking && other.at[1] > 1.7;
        if (other && m !== n && !atGate && !(other.walking && m < n)) assert.ok(gap(other.points, close) > 0.008, `${n} walks into ${m} at tick ${t}`);
      });
    });
  }
}

test('nobody walks into anybody or anything while getting on', () => walking(round.from + 1, start));
test('nobody walks into anybody or anything while getting off', () => walking(end, round.to + 8));

/** A point of the ride as [across, to the front] of the house. */
const onHouse = (x, y) => [x * Math.cos(HOUSE * TAU) - y * Math.sin(HOUSE * TAU), x * Math.sin(HOUSE * TAU) + y * Math.cos(HOUSE * TAU)];

test('every animal comes through its door, along the balcony and in again without going into anything', () => {
  for (let h = 0; h < HOURS.length; h++) {
    for (let since = 0; since <= OUT; since += LOOK) {
      const parts = partsAt(-1, outFrom(h) + since);
      const doors = cubes([].concat(...parts.filter((p) => p.model === 'sun-clock-door').map((p) => surfaceOf(partAt(p)))));
      for (const part of parts.filter((p) => p.model === `hour-${HOURS[h]}`)) {
        const points = surfaceOf(partAt(part));
        const outside = [];
        for (let i = 0; i < points.length; i += 3) {
          const [across, front] = onHouse(points[i], points[i + 2]);
          const up = points[i + 1] - BALCONY;
          // the wall of the house is at 0.5, the dark of a doorway just before it
          if (front > 0.4 && front < 0.505) {
            assert.ok(Math.abs(Math.abs(across) - DOORS.across) < DOORS.width / 2 + 0.02 && up < DOORS.height,
              `the ${HOURS[h]} goes through the wall ${since} ticks out: ${across.toFixed(2)} across, ${up.toFixed(2)} up`);
          }
          assert.ok(up > -0.015, `the ${HOURS[h]} sinks ${(-up).toFixed(3)} into the balcony ${since} ticks out`);
          // in an open doorway there is nothing to go into
          const inDoorway = front < 0.56 && Math.abs(Math.abs(across) - DOORS.across) < DOORS.width / 2 && up < DOORS.height;
          if (front >= 0.505 && up > 0.05 && !inDoorway) outside.push(...points.slice(i, i + 3));
        }
        assert.ok(gap(outside, stillNear) > 0.006, `the ${HOURS[h]} goes into the house ${since} ticks out`);
        assert.ok(gap(outside, doors) > 0.004, `the ${HOURS[h]} goes into a door ${since} ticks out`);
      }
    }
  }
});

test('the floors come down again softly, and one rocks up while the other goes down', () => {
  assert.deepEqual(floors(0, false), [LOW, LOW]);
  assert.deepEqual(floors(1, false), [LOW, LOW]);
  const [left, right] = floors(0.45, false, [0, 0]);
  assert.ok(Math.abs(left + right - 2 * HIGH) < 1e-9);
  assert.deepEqual(floors(0.45, true), [HIGH, HIGH]);
});

/** The most triangles at the middle size of any shape of any visitor that rides. */
function visitor() {
  const dir = 'art/baked/visitors';
  let most = 0;
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.shape.bin'))) {
    const bytes = readFileSync(`${dir}/${file}`);
    const { head } = readShape(bytes);
    for (const shape of Object.values(head.shapes)) most = Math.max(most, shape.lods[1][3] / 3);
  }
  return most;
}

/** The triangles at the middle size of one part. */
function triangles(p) {
  const bytes = readFileSync(`art/baked/meadow/${p.model}.shape.bin`);
  const { head } = readShape(bytes);
  return head.shapes[p.frame].lods[1][3] / 3;
}

test('a running clock with all its riders has at most 4,500 triangles at normal zoom', () => {
  let most = 0;
  for (let h = 0; h < HOURS.length; h++) {
    const total = partsAt(0.4, outFrom(h) + OUT / 2).reduce((sum, p) => sum + triangles(p), spec.seats * visitor());
    most = Math.max(most, total);
  }
  assert.ok(most <= 4500, `${most}`);
});

test('it strikes on the hour and calls on the half hour, while the sun runs and it stands near', () => {
  const heard = [];
  const desk = {
    plan: { input: { rides: [{ id: 1, kind: 'sun-clock', x: 0, y: 0 }] }, rounds: () => [] },
    t: 0, sun: { running: true }, camera: { value: { x: 2, y: 2 } }, audio: { sfx: (name, how) => heard.push([name, how?.half]) },
  };
  const noises = createNoises(desk);
  const run = (from, to) => {
    for (desk.t = from, noises.step(); desk.t < to; noises.step()) desk.t += 0.5;
  };
  run(1, 49);
  assert.deepEqual(heard, []);
  run(49, 101);
  assert.deepEqual(heard, [['chime', true], ['chime', false]]);
  heard.length = 0;
  desk.sun.running = false;
  run(140, 210);
  desk.sun.running = true;
  desk.camera.value = { x: 40, y: 40 };
  run(240, 310);
  assert.deepEqual(heard, []);
});
