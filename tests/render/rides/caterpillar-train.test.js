import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { readShape } from '../../../tools/bake/shapes.mjs';

import show, {
  CALM_LAPS, HALF_WAGON, HEAD, LAPS, NECK, SEAT, WAGONS, barUp, ring, travelled, wave,
} from '../../../src/render/rides/caterpillar-train.js';
import { LENGTH, MIDDLE_Y, RADIUS, RAIL, STATION_END, lift, trackAt } from '../../../src/render/rides/caterpillar-track.js';
import { GET_OFF, GET_ON, lotOf, movingOf } from '../../../src/render/rides/form.js';
import { HALF_HEAD, HALF_WIDTH, footprint, tunnel } from '../../../src/render/rides/caterpillar-shape.js';
import spec from '../../../src/shared/catalog/rides/caterpillar-train.js';

const TAU = Math.PI * 2;
/** Half the width of somebody who walks or sits (docs: a body is 0.30). */
const BODY = 0.15;
const lot = lotOf(spec);
const roundOf = (riders) => {
  const seats = new Int16Array(spec.seats).fill(-1);
  for (let i = 0; i < riders; i++) seats[i] = i;
  return { from: 0, to: 2 * riders + spec.round, seats };
};

const partsAt = (k, t = 0, calm = false) => show.parts(k, 0, calm, t).map((p) => ({ ...p }));
const rings = (travel) => [HEAD, NECK, ...[...WAGONS].reverse()].map((r) => [...ring(r, travel)]);

/** How far [x, y] is from the middle line of the track. */
function fromMiddle(x, y) {
  let best = Infinity;
  for (let s = 0; s < LENGTH; s += 0.004) {
    const p = trackAt(s);
    best = Math.min(best, Math.hypot(x - p[0], y - p[1]));
  }
  return best;
}

test('the middle line is 9.7 tiles round, with the whole station along the front', () => {
  assert.ok(Math.abs(LENGTH - 9.7) < 0.02, `${LENGTH}`);
  for (let s = 0; s <= STATION_END; s += 0.05) assert.ok(trackAt(s)[1] >= MIDDLE_Y - 1e-9 && lift(s) === 0, `station at ${s}`);
});

test('both rails are the same distance apart everywhere', () => {
  for (let s = 0; s < LENGTH; s += 0.05) {
    const a = trackAt(s, RAIL);
    const b = trackAt(s, -RAIL);
    assert.ok(Math.abs(Math.hypot(a[0] - b[0], a[1] - b[1]) - 2 * RAIL) < 1e-9, `at ${s}`);
  }
});

test('every wheel stays on a rail, round the whole lap and over the hump', () => {
  for (let i = 0; i <= 120; i++) {
    const bogies = partsAt(i / 120, i).filter((q) => q.model === 'caterpillar-bogie');
    assert.equal(bogies.length, 6);
    for (const p of bogies) {
      assert.ok(p.live, 'a bogie that is no live shape');
      const [fx, fy] = [Math.sin(p.turn * TAU), Math.cos(p.turn * TAU)];
      for (const [aside, along] of [[-RAIL, -NECK.half], [RAIL, -NECK.half], [-RAIL, NECK.half], [RAIL, NECK.half]]) {
        const x = p.x + fx * along - fy * aside;
        const y = p.y + fy * along + fx * aside;
        assert.ok(Math.abs(fromMiddle(x, y) - RAIL) < 0.006, `a wheel off the rail at k ${i / 120}: ${x}, ${y}`);
        // the height is that of the rail under this axle
        let s = 0;
        for (let q = 0, best = Infinity; q < LENGTH; q += 0.004) {
          const c = trackAt(q);
          const d = Math.hypot(c[0] - p.x - fx * along, c[1] - p.y - fy * along);
          if (d < best) [best, s] = [d, q];
        }
        const height = p.height - along * Math.sin(p.pitch * TAU);
        assert.ok(Math.abs(height - lift(s)) < 0.015, `a wheel above or below the rail at ${s}: ${height - lift(s)}`);
      }
    }
  }
});

/** Do two convex outlines overlap? By the separating axis theorem. */
function overlap(a, b) {
  for (const poly of [a, b]) {
    for (let i = 0; i < poly.length; i++) {
      const [x1, y1] = poly[i];
      const [x2, y2] = poly[(i + 1) % poly.length];
      const axis = [y2 - y1, x1 - x2];
      const span = (p) => p.map(([x, y]) => x * axis[0] + y * axis[1]);
      const [sa, sb] = [span(a), span(b)];
      if (Math.max(...sa) < Math.min(...sb) || Math.max(...sb) < Math.min(...sa)) return false;
    }
  }
  return true;
}

const bodyOf = (pose) => footprint(pose[0], pose[1], pose[2], HALF_WAGON, HALF_WIDTH);

test('no wagon runs into another, nor the head into the last wagon, also in the bends', () => {
  for (let travel = 0; travel < LENGTH; travel += 0.03) {
    const list = rings(travel);
    const shapes = list.map(bodyOf);
    // the neck is one with the head; all others are bodies of their own
    for (let i = 0; i < shapes.length; i++) {
      for (let j = i + 1; j < shapes.length; j++) {
        if (i === 0 && j === 1) continue;
        assert.ok(!overlap(shapes[i], shapes[j]), `rings ${i} and ${j} after ${travel.toFixed(2)}`);
      }
    }
  }
});

test('the train stays on its lot and clear of the fence, the booth and the legs of the tunnel', () => {
  const [bx, by] = lot.booth;
  const leaf = tunnel();
  for (let travel = 0; travel < LENGTH; travel += 0.03) {
    const list = rings(travel);
    for (const [i, pose] of list.entries()) {
      const points = i ? bodyOf(pose) : footprint(pose[0], pose[1], pose[2], HALF_HEAD, HALF_HEAD);
      for (const [x, y] of points) {
        const room = Math.min(x - lot.left, lot.right - x, y - lot.back, lot.front - 0.04 - y);
        assert.ok(room > 0.04, `ring ${i} at the fence: ${x}, ${y}`);
        assert.ok(Math.hypot(x - bx, y - by) > 0.27, `ring ${i} in the booth`);
        for (const [lx, ly] of leaf.legs) assert.ok(Math.hypot(x - lx, y - ly) > leaf.thick, `ring ${i} against the tunnel`);
      }
    }
  }
});

test('nothing that rides reaches the roof of the leaf', () => {
  const leaf = tunnel();
  /** How high a ring reaches and how far out: the head with its feelers, or a rider with the longest ears. */
  const reach = (i) => (i ? { tall: SEAT.height + 0.85, wide: SEAT.aside + 0.17 } : { tall: 1.33, wide: 0.22 });
  for (let i = 0; i <= 200; i++) {
    const k = i / 200;
    const travel = travelled(k, false);
    for (const [n, r] of [HEAD, NECK, ...WAGONS].entries()) {
      const pose = ring(r, travel);
      if (Math.abs(pose[0] - leaf.x) > leaf.halfLength + 0.45 || pose[1] > MIDDLE_Y - RADIUS + 0.3) continue;
      const top = pose[3] + wave(r.at, k, k * 36, false) + reach(n).tall;
      assert.ok(top < leaf.arch(reach(n).wide), `ring ${n} hits the leaf: ${top}`);
    }
  }
});

test('the ride goes whole laps and ends where it can be boarded', () => {
  for (const calm of [false, true]) {
    assert.ok(Math.abs(travelled(1, calm) - (calm ? CALM_LAPS : LAPS) * LENGTH) < 1e-9);
    const start = partsAt(0, 0, calm);
    const end = partsAt(1, 0, calm);
    for (let i = 0; i < start.length; i++) {
      assert.ok(Math.hypot(start[i].x - end[i].x, start[i].y - end[i].y) < 1e-6, `${start[i].model} moved`);
    }
  }
});

test('it goes no faster than the real ones, about 1.3 m a second', () => {
  const ticks = spec.round - GET_ON - GET_OFF;
  let fastest = 0;
  for (let i = 0; i < 300; i++) fastest = Math.max(fastest, (travelled((i + 1) / 300, false) - travelled(i / 300, false)) * 300 / ticks);
  // tiles a tick, at 1.2 m a tile and 0.6 s a tick
  assert.ok((fastest * 1.2) / 0.6 < 2.3, `${(fastest * 1.2) / 0.6} m a second`);
});

test('the wave runs from the tail to the head, and not in calm motion', () => {
  // the crest is where the lift is greatest; a little later it is further towards the head
  const crest = (t) => {
    let best = [0, 0];
    for (let x = 0.4; x < 4.4; x += 0.02) {
      const h = wave(x, 0.5, t, false);
      if (h > best[1]) best = [x, h];
    }
    return best[0];
  };
  const [a, b] = [crest(10), crest(10.3)];
  assert.ok(b > a, `the wave went back: ${a} to ${b}`);
  assert.equal(wave(2, 0.5, 10, true), 0);
  assert.equal(wave(2, 0, 10, false), 0);
});

/**
 * Everybody who is on the ride at tick `t`: where, and whether they walk. The day brings rider `n` to the door at
 * `from + 2n + 1` and takes them from the way out at `to + n`.
 */
function people(riders, round, t, calm) {
  const all = Array.from({ length: riders }, (_, n) => {
    const [x, y, height, , walking] = show.rider(n, round, t, 0, calm);
    return { n, x, y, height, walking };
  });
  return all.filter(({ n }) => t >= round.from + 2 * n + 1 && t <= round.to + n);
}

const within = (poly, x, y, margin) => overlap(poly, footprint(x, y, 0, margin, margin));

test('on the way on and off nobody walks through anybody, a wagon, the head or the fence', () => {
  for (const calm of [false, true]) {
    for (let riders = 1; riders <= spec.seats; riders++) {
      const round = roundOf(riders);
      const [start, end] = movingOf(round);
      // the train stands in the station whenever anybody walks
      const list = rings(0);
      for (let t = 0; t < round.to + riders; t += 0.05) {
        if (t > start && t <= end) continue;
        const here = people(riders, round, t, calm);
        for (const p of here.filter((q) => q.walking)) {
          const home = WAGONS[p.n >> 1];
          // over the side of their own wagon, high enough, one may be above it
          const own = list.findIndex((pose) => Math.hypot(pose[0] - ring(home, 0)[0], pose[1] - ring(home, 0)[1]) < 1e-6);
          list.forEach((pose, i) => {
            if (i === own) return;
            const poly = i ? bodyOf(pose) : footprint(pose[0], pose[1], pose[2], HALF_HEAD, HALF_HEAD);
            assert.ok(!within(poly, p.x, p.y, BODY - 0.03), `rider ${p.n} of ${riders} in ring ${i} at tick ${t.toFixed(2)}`);
          });
          assert.ok(p.x - BODY > lot.left - 0.02 && p.x + BODY < lot.right + 0.02, `rider ${p.n} past the side fence at ${p.x}`);
          // the fence at the front: a body reaches it only in the opening of a gate, 0.4 wide
          const gate = Math.min(...[lot.door, lot.exit].map(([x]) => Math.abs(p.x - x)));
          assert.ok(p.y + 0.12 < lot.front || gate < 0.2, `rider ${p.n} in the front fence at ${p.x}, ${p.y}`);
          for (const q of here) {
            if (q.n === p.n || Math.abs(q.height - p.height) > 0.6) continue;
            // two in one wagon sit 0.33 apart
            assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 0.27, `riders ${p.n} and ${q.n} of ${riders} meet at tick ${t.toFixed(2)}`);
          }
        }
      }
    }
  }
});

test('everybody sits before it starts and has left before the next round', () => {
  for (let riders = 1; riders <= spec.seats; riders++) {
    const round = roundOf(riders);
    const [start, end] = movingOf(round);
    for (let n = 0; n < riders; n++) {
      assert.equal(show.rider(n, round, start)[4], 0, `rider ${n} of ${riders} is still walking`);
      assert.equal(show.rider(n, round, end)[4], 0);
      const gone = show.rider(n, round, round.to + n + 0.01);
      assert.ok(Math.hypot(gone[0] - lot.exit[0], gone[1] - lot.exit[1]) < 0.05, `rider ${n} is not at the way out`);
    }
  }
});

test('a rider sits in their wagon all the way round, also where it tips over the hump', () => {
  for (let n = 0; n < spec.seats; n++) {
    let tipped = 0;
    for (let i = 0; i <= 200; i++) {
      const [x, y, height, turn, , pitch] = show.carry(n, i / 200, i, 0, false);
      const car = show.parts(i / 200, 0, false, i).filter((p) => p.model.startsWith('caterpillar-car'))[3 - (n >> 1)];
      // back from the park into the wagon: along its nose, and up from its floor
      const [fx, fy] = [Math.sin(car.turn * TAU), Math.cos(car.turn * TAU)];
      const along = (x - car.x) * fx + (y - car.y) * fy;
      const aside = Math.abs((x - car.x) * fy - (y - car.y) * fx);
      const up = height - car.height;
      const [cos, sin] = [Math.cos(car.pitch * TAU), Math.sin(car.pitch * TAU)];
      assert.ok(Math.abs(aside - SEAT.aside) < 1e-6 && Math.abs(turn - car.turn) < 1e-9, `beside the seat at ${i}`);
      assert.ok(Math.abs(along * cos - up * sin + SEAT.back) < 1e-6, `before or behind the seat at ${i}`);
      assert.ok(Math.abs(up * cos + along * sin - SEAT.height) < 1e-6, `above or in the seat at ${i}`);
      assert.equal(pitch, car.pitch);
      if (Math.min(car.pitch, 1 - car.pitch) > 0.02) tipped++;
    }
    assert.ok(tipped > 0, `seat ${n} never tips over the hump`);
  }
});

test('every rider sits on the wagon that the ride names', () => {
  for (let n = 0; n < spec.seats; n++) {
    const car = partsAt(0.4, 10)[show.on(n)];
    assert.ok(car.model.startsWith('caterpillar-car'), `seat ${n} sits on a ${car.model}`);
    const [x, y] = show.carry(n, 0.4, 10);
    // beside its middle and a little back, also where the wagon tips
    assert.ok(Math.hypot(x - car.x, y - car.y) < SEAT.aside + 0.06, `seat ${n} sits on another wagon`);
  }
});

test('the lap bar is up while the train stands and down while it goes round', () => {
  assert.deepEqual([barUp(0), barUp(0.5), barUp(1)], [1, 0, 1]);
  for (let i = 1; i <= 100; i++) assert.ok(Math.abs(barUp(i / 2000) - barUp((i - 1) / 2000)) < 0.1, 'the bar jumps');
});

test('at 60 pictures a second it moves smoothly: no jump, no step in a turn, no picture twice at full speed', () => {
  const round = roundOf(spec.seats);
  const [start, end] = movingOf(round);
  const tick = 1 / (60 * 0.6);
  for (const calm of [false, true]) {
    let before = null;
    for (let t = 0; t <= round.to; t += tick) {
      const k = show.time(round, t);
      const now = show.parts(k, 0, calm, t).map((p) => ({ ...p })).filter((p) => p.live);
      let moved = 0;
      for (const [n, p] of before ? now.entries() : []) {
        const q = before[n];
        // the point of a part furthest from its middle is 0.45 from it; 2 pixels at 32 a tile is 0.0625
        const turned = (a, b) => Math.abs(((a - b + 1.5) % 1) - 0.5) * TAU;
        const far = Math.hypot(p.x - q.x, p.y - q.y, p.height - q.height) + 0.45 * (turned(p.turn, q.turn) + turned(p.pitch, q.pitch));
        assert.ok(far < 0.0625, `${p.model} jumps ${far.toFixed(3)} at tick ${t.toFixed(2)}`);
        moved = Math.max(moved, far);
      }
      if (before && t - tick > start + 6 && t < end - 8) assert.ok(moved > 0.002, `two pictures the same at tick ${t.toFixed(2)}`);
      before = now;
    }
  }
});

/** The triangles of one shape at normal zoom, as the bake wrote it. */
function triangles(file, key) {
  const baked = new URL(`../../../art/baked/${file}.shape.bin`, import.meta.url);
  return readShape(readFileSync(baked)).head.shapes[key].lods[1][3] / 3;
}

test('the train with a rider in every seat has at most 4,500 triangles at normal zoom', () => {
  const train = show.parts(0, 0, false, 0).filter((p) => p.live).reduce((sum, p) => sum + triangles(`meadow/${p.model}`, p.frame), 0);
  const visitors = readdirSync(new URL('../../../art/baked/visitors/', import.meta.url)).filter((file) => file.endsWith('.shape.bin'));
  const rider = Math.max(...visitors.map((file) => triangles(`visitors/${file.replace('.shape.bin', '')}`, '0.sit')));
  assert.ok(train + spec.seats * rider <= 4500, `${train} of the train and ${spec.seats} riders of ${rider}`);
});
