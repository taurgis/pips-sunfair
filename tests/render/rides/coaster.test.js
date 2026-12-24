/**
 * The coaster on the screen: every wheel stands on its rail, over the top of the lift and through every dip and
 * bend, and nobody goes through the station, through a car or through somebody else.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readTrack, trackOf } from '../../../src/core/coaster/index.js';
import { GAUGE, RAIL_HALF, CAR, STATION, rowAt } from '../../../src/core/coaster/shape.js';
import { CARS, carAt, frontOf } from '../../../src/render/rides/coaster-cars.js';
import coaster from '../../../src/render/rides/coaster.js';
import { movingOf } from '../../../src/render/rides/form.js';
import { CAR_GAP } from '../../../src/core/coaster/rules.js';
import { frameAt } from '../../../src/render/track/frame.js';
import spec from '../../../src/shared/catalog/rides/coaster.js';
import { poseOf } from '../../../src/render/gl/live-poses.js';
import { loadModels } from '../../../tools/bake/models.mjs';
import { takeApart, FLOOR } from '../../../tools/bake/triangles.mjs';
import { makePark } from '../../../tools/coaster/parks.mjs';
import { SHAPES } from '../../core/coaster/shapes.mjs';

const park = makePark(1);
const trackAt = (name, x, y) => {
  const answer = trackOf(SHAPES[name](x, y), park);
  assert.ok(answer.ok, name);
  return [name, answer];
};
const tracks = ['circle', 'oval', 'eight', 'heart'].map((name) => trackAt(name, 32, 40));
/* and one whose trains leave the station the other way */
tracks.push(trackAt('heart', 24, 54));
const rideOf = (answer) => ({ id: 7, kind: 'coaster', x: answer.station.x, y: answer.station.y, track: answer });

const models = await loadModels();
const car = models.get('coaster-car');
const station = models.get('coaster');
const gate = models.get('coaster-gate');

/** Points over every triangle of a mesh, none farther than 0.04 from the next; one for every small cube. */
function points(mesh, wanted = () => true) {
  const out = new Map();
  for (let t = 0; t < mesh.flags.length; t++) {
    if (!wanted(mesh.flags[t])) continue;
    const p = mesh.position.subarray(t * 9, t * 9 + 9);
    const long = Math.max(...[[0, 3], [3, 6], [6, 0]].map(([a, b]) => Math.hypot(p[a] - p[b], p[a + 1] - p[b + 1], p[a + 2] - p[b + 2])));
    const n = Math.max(1, Math.ceil(long / 0.03));
    for (let i = 0; i <= n; i++) {
      for (let j = 0; i + j <= n; j++) {
        const [a, b] = [i / n, j / n];
        const q = [0, 1, 2].map((k) => a * p[k] + b * p[3 + k] + (1 - a - b) * p[6 + k]);
        out.set(q.map((v) => Math.round(v / 0.015)).join(), q);
      }
    }
  }
  return [...out.values()];
}

const visitors = [...models.values()].filter((m) => m.set === 'visitors');
const shapesOf = (way) => visitors.flatMap((m) => Object.entries(m.shapes).filter(([name]) => name.endsWith(`.${way}`))
  .flatMap(([, shape]) => points(takeApart(shape()))));
const sitting = shapesOf('sit');
const cheering = shapesOf('up');
const standing = shapesOf('stand');

/** A point of a part, posed as the screen poses it: from the middle of the ride, [x, height, y]. */
function placed(part, [x, h, z]) {
  const m = new Float32Array(12);
  poseOf(m, 0, part);
  return [m[0] * x + m[1] * h + m[2] * z + m[3], m[4] * x + m[5] * h + m[6] * z + m[7], m[8] * x + m[9] * h + m[10] * z + m[11]];
}

test('the wheels of every car stand on their rails, all the way round', () => {
  for (const [name, answer] of tracks) {
    const track = readTrack(answer.points);
    let worst = 0;
    for (let step = 0; step <= 600; step++) {
      const k = step / 600;
      const front = frontOf(track, k);
      for (let i = 0; i < CARS; i++) {
        const [x, y, height, turn, pitch, roll] = carAt(track, i, k, [], front);
        const part = { x, y, height, turn, pitch, roll };
        for (const end of [1, -1]) {
          for (const side of [1, -1]) {
            const wheel = placed(part, [GAUGE * side, RAIL_HALF, CAR.axle * end]);
            // the nearest place of that rail: a distance along the track is one over the ground, so a car on a slope
            // reaches less of it than on the level
            let near = Infinity;
            for (let ds = -0.08; ds <= 0.08; ds += 0.004) {
              const f = frameAt(track, front - i * CAR_GAP + CAR.axle * end + ds - 0.02 * end);
              const rail = [0, 1, 2].map((n) => f.p[n] + f.right[n] * GAUGE * side + f.up[n] * RAIL_HALF);
              near = Math.min(near, Math.hypot(wheel[0] - rail[0], wheel[1] - rail[1], wheel[2] - rail[2]));
            }
            worst = Math.max(worst, near);
          }
        }
      }
    }
    // a tile is 64 pixels wide at the nearest: a wheel never leaves its rail by two of them
    assert.ok(worst < 0.02, `${name}: a wheel is ${worst.toFixed(3)} tiles off its rail`);
  }
});

/** The frame of a station, without what one walks on. */
const frameOf = (dir) => points(takeApart(station.frames[dir > 0 ? 'e' : 'w']()), (flags) => !(flags & FLOOR));

test('the train and everybody in it pass the station without touching a post, a rail or a gate', () => {
  for (const dir of [1, -1]) {
    // the widest that the train is at each height, seen along it: cars, and riders in both seats
    const wide = [];
    const add = (across, height) => {
      const band = Math.floor(height / 0.02);
      wide[band] = Math.max(wide[band] ?? 0, Math.abs(across));
    };
    const rail = 23 / 16;
    for (const shape of Object.values(car.shapes)) for (const [x, h] of points(takeApart(shape()))) add(x, rail + h);
    for (const [x, h] of [...sitting, ...cheering]) {
      for (const aside of [-CAR.seat.aside, CAR.seat.aside]) add(aside + x, rail + CAR.seat.up + h);
    }
    const still = frameOf(dir);
    const open = points(takeApart(gate.shapes.e()));
    const bars = [...Array(CARS).keys()].flatMap((i) => open.map(([x, h, z]) => {
      const hinge = rowAt(i, dir) - STATION.gate.long / 2 - 0.035;
      return [hinge - h, STATION.platform + STATION.gate.height + x, STATION.gate.at + z];
    }));
    for (const [x, h, z] of [...still, ...bars]) {
      const half = wide[Math.floor(h / 0.02)];
      assert.ok(half === undefined || Math.abs(z) > half + 0.005, `dir ${dir}: at ${[x, h, z].map((v) => v.toFixed(2))} the train is ${half} wide`);
    }
  }
});

test('on the way in and out nobody walks through the station, a car or somebody else', () => {
  const round = { from: 100, to: 141, seats: Array(spec.seats).fill(0) };
  assert.ok(new Set(tracks.map(([, answer]) => answer.station.dir)).size === 2, 'a station of either direction is measured');
  for (const [name, answer] of tracks) {
    const show = coaster.of(rideOf(answer));
    const [start, end] = movingOf(round);
    const solid = frameOf(answer.station.dir);
    /* How far a walker reaches to a side and ahead at `above` over the floor they walk on: the widest of all. */
    const side = [];
    const ahead = [];
    for (const [x, h, z] of standing) {
      const band = Math.floor(h / 0.05);
      if (band < 0) continue;
      side[band] = Math.max(side[band] ?? 0, Math.abs(x));
      ahead[band] = Math.max(ahead[band] ?? 0, Math.abs(z));
    }
    /* A head's height and more: below that over or under each other, two on their feet are in each other's way. */
    const tall = standing.reduce((most, [, h]) => Math.max(most, h), 0);
    /* When the day let the twelve of a full round go, ticks after its end: near before far, one behind the other. */
    const leaves = [3, 1, 8, 5, 14, 11, 23, 17, 26, 20, 32, 29].map((v) => round.to + v);
    for (let t = round.from; t < round.to + 33; t += 0.25) {
      if (t > start && t < end) continue;
      const all = [];
      for (let n = 0; n < spec.seats; n++) {
        const gone = t > end && t >= leaves[n];
        const waiting = t < round.from + 2 * n + 1;
        if (gone || waiting) continue;
        const [x, y, height, turn, walks] = show.rider(n, round, t, 0, false, t > end ? leaves[n] : undefined);
        all.push({ n, x, y, height, walks, turn: turn * Math.PI * 2 });
      }
      for (const a of all) {
        if (!a.walks) continue;
        for (const b of all) {
          if (b === a || Math.abs(a.height - b.height) > tall) continue;
          const apart = Math.hypot(a.x - b.x, a.y - b.y);
          assert.ok(apart > 0.26, `${name}: at tick ${t} riders ${a.n} and ${b.n} are ${apart.toFixed(2)} apart`);
        }
        const [sin, cos] = [Math.sin(a.turn), Math.cos(a.turn)];
        for (const [x, h, y] of solid) {
          const above = h - a.height;
          if (above < 0.17) continue;
          const band = Math.floor(above / 0.05);
          const [dx, dy] = [x - a.x, y - a.y];
          const clear = Math.abs(dx * cos - dy * sin) >= (side[band] ?? 0) - 0.02 || Math.abs(dx * sin + dy * cos) >= (ahead[band] ?? 0) - 0.02;
          assert.ok(clear, `${name}: tick ${t}, rider ${a.n} at ${[a.x, a.height, a.y].map((v) => v.toFixed(2))} meets ${[x, h, y].map((v) => v.toFixed(2))}`);
        }
      }
    }
  }
});
