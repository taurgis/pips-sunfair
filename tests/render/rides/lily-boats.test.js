/**
 * The lily boats (docs/rides/lily-boats.md): in 200 drawn waters they stay on the water and apart, nothing that may stand
 * beside the water comes into them, nobody goes through anything as they get on and off, and all of it moves smoothly.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEANS } from '../../../src/core/park/boats.js';
import lily from '../../../src/render/rides/lily-boats.js';
import { lotOf, movingOf } from '../../../src/render/rides/form.js';
import { RIDES, THINGS } from '../../../src/shared/catalog/index.js';
import spec from '../../../src/shared/catalog/rides/lily-boats.js';
import { HEIGHT_PX, N } from '../../../src/shared/iso.js';
import { ARCH, SURFACE } from '../../../src/shared/water.js';
import { FLOOR, takeApart } from '../../../tools/bake/triangles.mjs';
import { partOnly } from '../../helpers/part.mjs';
import {
  VISITORS, boatInPark, hull, laden, models, moved, points, seated, sitter, spun, stander, triangles, waters,
} from './lily-bodies.js';
import { cut, solid } from './sunflower-wheel-shapes.js';

const PART = partOnly(import.meta.url);
const TAU = Math.PI * 2;
const WATERS = waters(PART ? 25 : 200);
/** Higher than this nothing of a boat or of who sits in it comes, over the ground. */
const TOP = 0.66;

/** Every shape of a model that stands still, as triangles of its own tile or lot. */
function standing(name) {
  const { frames = {}, live, shapes } = models.get(name);
  return Object.values(live ? shapes : frames).flatMap((make) => {
    const mesh = takeApart(make());
    return Array.from({ length: mesh.flags.length }, (_, t) => (mesh.flags[t] & FLOOR ? null : [...mesh.position.subarray(t * 9, t * 9 + 9)]))
      .filter(Boolean);
  });
}

/** What of the things that may stand beside the water, and of the booths of rides, hangs beyond its own tile. */
function overhang() {
  const out = [];
  /* What lies on the ground hangs no farther over the water than the bank itself does. */
  const low = (p) => p[1] > 0.03 && p[1] < TOP;
  for (const kind of Object.keys(THINGS)) {
    if (LEANS.has(kind) || !models.get(kind)) continue;
    for (const p of points(standing(kind), 0.03)) if (low(p) && Math.max(Math.abs(p[0]), Math.abs(p[2])) > 0.5) out.push({ kind, p });
  }
  for (const [kind, ride] of Object.entries(RIDES)) {
    if (!models.get(kind)?.frames || kind === 'lily-boats') continue;
    const { frames } = models.get(kind);
    const mesh = takeApart(frames[frames.e ? 'e' : Object.keys(frames)[0]]());
    for (let i = 0; i < mesh.position.length; i += 3) {
      const [x, h, y] = [mesh.position[i] + ride.cx, mesh.position[i + 1], mesh.position[i + 2] + ride.cy];
      if (!low([0, h]) || (x >= 0 && x <= ride.w && y >= 0 && y <= ride.h) || mesh.flags[(i / 9) | 0] & FLOOR) continue;
      // Beyond the lot: as seen from the tile of the lot that it hangs out of.
      const tile = (v, size) => Math.min(size - 1, Math.max(0, Math.floor(v)));
      out.push({ kind, p: [x - tile(x, ride.w) - 0.5, h, y - tile(y, ride.h) - 0.5] });
    }
  }
  // Each may stand turned any way.
  return out.flatMap(({ kind, p }) => [0, 1, 2, 3].map((turn) => {
    const [t] = spun([[...p, 0, 0, 0, 0, 0, 0]], turn / 4);
    return { kind, p: t.slice(0, 3) };
  }));
}

test(`in ${WATERS.length} drawn waters no boat and nobody in one leaves the water, meets the other, or comes to what stands beside it`, () => {
  /** Where boats and riders come near a dry tile, as seen from its middle: one point for each small cube. */
  const near = new Map();
  let apart = 9;
  WATERS.forEach(({ ride, wet }, w) => {
    const length = ride.boats.way.length;
    const steps = Math.ceil(length / 0.12);
    for (let s = 0; s <= steps; s++) {
      const boats = [0, 1].map((j) => boatInPark(ride, j, s / steps));
      apart = Math.min(apart, Math.hypot(boats[0].x - boats[1].x, boats[0].y - boats[1].y));
      for (const boat of boats) {
        const sin = Math.sin(boat.turn * TAU);
        const cos = Math.cos(boat.turn * TAU);
        for (const p of laden) {
          const x = boat.x + cos * p[0] + sin * p[2];
          const y = boat.y - sin * p[0] + cos * p[2];
          const [tx, ty] = [Math.floor(x), Math.floor(y)];
          assert.ok(wet[ty * N + tx], `water ${w}: a boat over land at ${x.toFixed(2)}, ${y.toFixed(2)}`);
          const [fx, fy] = [x - tx, y - ty];
          if (fx > 0.14 && fx < 0.86 && fy > 0.14 && fy < 0.86) continue;
          const h = p[1] + boat.height;
          for (let a = -1; a <= 1; a++) {
            for (let b = -1; b <= 1; b++) {
              if (wet[(ty + b) * N + tx + a] || Math.hypot(Math.max(a - fx, 0, fx - a - 1), Math.max(b - fy, 0, fy - b - 1)) > 0.14) continue;
              const q = [fx - a - 0.5, h, fy - b - 0.5];
              near.set(q.map((v) => Math.round(v / 0.03)).join(), q);
            }
          }
        }
      }
    }
  });
  // Middle to middle: a boat is 1.2 long.
  assert.ok(apart > 1.2, `boats ${apart.toFixed(2)} apart`);
  const hung = overhang();
  assert.ok(hung.some(({ kind }) => kind === 'bench' || kind === 'booth' || kind === 'teacups'), 'something hangs out to be measured');
  const cubes = new Map();
  const key = (x, h, y) => `${Math.floor(x / 0.05)},${Math.floor(h / 0.05)},${Math.floor(y / 0.05)}`;
  for (const q of near.values()) (cubes.get(key(...q)) ?? cubes.set(key(...q), []).get(key(...q))).push(q);
  const touched = new Set();
  for (const { kind, p } of hung) {
    for (let a = -1; a <= 1; a++) {
      for (let b = -1; b <= 1; b++) {
        for (let c = -1; c <= 1; c++) {
          for (const q of cubes.get(key(p[0] + a * 0.05, p[1] + b * 0.05, p[2] + c * 0.05)) ?? []) {
            if (Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < 0.025) {
              touched.add(kind);
            }
          }
        }
      }
    }
  }
  assert.deepEqual([...touched], [], 'these reach a boat from beside the water');
});

test('two sit side by side and nobody sits in the rim, the bud or each other', () => {
  // What one sits on and leans against is not measured: only what is higher than a seat, and not the backs of the benches.
  const rim = hull.filter((t) => [1, 4, 7].some((i) => t[i] > 0.16));
  for (const animal of VISITORS) {
    for (let n = 0; n < 4; n++) {
      const who = seated(n, animal).filter((t) => [1, 4, 7].every((i) => t[i] > 0.16));
      assert.equal(cut(who, solid(rim)), null, `${animal} on seat ${n} in the boat`);
    }
    for (const other of VISITORS) {
      for (const [a, b] of [[0, 1], [0, 2], [1, 3], [2, 3]]) assert.equal(cut(seated(a, animal), solid(seated(b, other))), null, `${animal} and ${other}`);
    }
  }
});

test('under an arch nothing of a boat or of who sits in it comes to the deck', () => {
  const high = Math.max(...laden.map((p) => p[1]));
  assert.ok(SURFACE + 0.01 + high < ARCH - 0.02, `${(SURFACE + high).toFixed(2)} under an arch at ${ARCH}`);
});

const quay = takeApart(models.get('lily-boats').frames.e());
const { door, exit } = lotOf(spec);
/** The gate posts, 0.34 apart, which the widest visitor brushes at every ride: that is the shared gate (art/models/rides/form.js). */
const gatePost = (t) => [door, exit].some(([x]) => [x - 0.2, x + 0.2].some((post) => Math.abs(t[0] - post) < 0.09) && t[2] > -0.27);
/** What stands on the quay: not its deck. */
const posts = Array.from({ length: quay.flags.length }, (_, t) => (quay.flags[t] & FLOOR ? null : [...quay.position.subarray(t * 9, t * 9 + 9)]))
  .filter((t) => t && !gatePost(t));
const round = { from: 0, to: 2 * spec.seats + 56 + 20, seats: Int16Array.from({ length: spec.seats }, (_, i) => i) };
const [start, end] = movingOf(round);
const animal = (n) => VISITORS[n % VISITORS.length];
const boatsAt = (k, calm = false) => lily.parts(k, 0, calm, 0).filter((part) => part.model === 'lily-boat')
  .map((part) => moved(spun(hull, part.turn), [part.x, part.height, part.y]));

/** Who walks or hops at tick t, as shapes where they are. */
function walkers(t) {
  const out = [];
  for (let n = 0; n < spec.seats; n++) {
    const [x, y, height, turn, walking] = lily.rider(n, round, t, 0, false);
    if (walking && t > round.from + 2 * n + 1 && t < round.to + n) out.push({ n, x, height, y, shapes: moved(spun(stander(animal(n)), turn), [x, height, y]) });
  }
  return out;
}

test('who gets on and off walks on the quay and goes through nobody, no post and no other boat', () => {
  const standingThere = solid(posts);
  const step = PART ? 0.75 : 0.25;
  const windows = [[0, start], [end, round.to + spec.seats]];
  for (const [from, to] of windows) {
    for (let t = from; t <= to; t += step) {
      const there = walkers(t);
      const boats = boatsAt(t < start ? 0 : 1);
      const hulls = lily.parts(t < start ? 0 : 1, 0, false, t).filter((part) => part.model === 'lily-boat');
      there.forEach(({ n, x, height, y, shapes: who }, i) => {
        const feet = who.filter((tri) => [1, 4, 7].some((k) => tri[k] > height + 0.02));
        const at = `seat ${n} at tick ${t.toFixed(2)}`;
        // Nobody walks on water: on the deck, or in the air on the way into a boat.
        assert.ok(y > -1.02 || height > 0.02 || hulls.some((boat) => Math.hypot(x - boat.x, y - boat.y) < 0.5), `${at}: walks on water`);
        assert.equal(cut(feet, standingThere), null, `${at} and the quay`);
        boats.forEach((boat, j) => j !== n >> 2 && assert.equal(cut(feet, solid(boat)), null, `${at} and boat ${j}`));
        for (const other of there.slice(i + 1)) assert.equal(cut(feet, solid(other.shapes)), null, `${at} and seat ${other.n}`);
        for (let m = 0; m < spec.seats; m++) {
          const sat = lily.rider(m, round, t, 0, false);
          if (m === n || sat[4] || t < round.from + 2 * m + 1 || t > round.to + m) continue;
          const whom = moved(spun(sitter(animal(m)), sat[3]), [sat[0], sat[2], sat[1]]);
          assert.equal(cut(feet, solid(whom)), null, `${at} and who sits on seat ${m}`);
        }
      });
    }
  }
});

test('the boats pass the posts and the booth of their own quay, on drawn waters too', () => {
  const standingThere = solid(posts);
  for (const { ride } of [{ ride: undefined }, ...WATERS.slice(0, PART ? 2 : 12)]) {
    const show = ride ? lily.of(ride) : lily;
    for (let s = 0; s <= 60; s++) {
      for (const part of show.parts(s / 60, 0, false, s).filter((one) => one.model === 'lily-boat')) {
        if (Math.abs(part.y + 1.5) > 0.7) continue;
        const boat = moved(spun([0, 1, 2, 3].flatMap((n) => seated(n, 'rabbit')).concat(hull), part.turn), [part.x, part.height, part.y]);
        assert.equal(cut(boat, standingThere), null, `a boat and the quay at ${part.x.toFixed(2)}, ${part.y.toFixed(2)}`);
      }
    }
  }
  assert.ok(lotOf(spec).front < 0, 'the yard lies before the quay');
});

test('nothing goes more than 2 pixels from one picture to the next, boats with their foam and riders', () => {
  const STEP = (1 / 60) / 0.6;
  const onScreen = (x, h, y) => [(x - y) * 32, (x + y) * 16 - h * HEIGHT_PX];
  for (const { ride } of [{ ride: undefined }, ...WATERS.slice(0, PART ? 2 : 8)]) {
    const show = ride ? lily.of(ride) : lily;
    const length = ride ? Math.min(150, Math.round(ride.boats.way.length / 0.36)) : 56;
    const lap = { ...round, to: 2 * spec.seats + length + 20 };
    let before = new Map();
    for (let t = 0; t <= lap.to + spec.seats; t += STEP) {
      const now = new Map();
      show.parts(t < start ? 0 : show.time(lap, t), 0, false, t).forEach((part, i) => now.set(`part ${i}`, onScreen(part.x, part.height, part.y)));
      for (let n = 0; n < spec.seats; n++) {
        const [x, y, h] = show.rider(n, lap, t, 0, false);
        now.set(`rider ${n}`, onScreen(x, h, y));
      }
      for (const [name, [x, y]] of now) {
        const was = before.get(name);
        // A rider's way begins when they come.
        const came = name.startsWith('rider') && t < lap.from + 2 * spec.seats + 2;
        if (was && !came) assert.ok(Math.hypot(x - was[0], y - was[1]) <= 2, `${name} jumps at tick ${t.toFixed(2)}`);
      }
      before = now;
    }
  }
});

test('calm: the boats neither bob nor lean, and leave no foam', () => {
  const list = lily.parts(0.4, 0, true, 7);
  for (const boat of list.filter((part) => part.model === 'lily-boat')) assert.deepEqual([boat.height, boat.roll], [SURFACE, 0]);
  const moving = lily.parts(0.4, 0, false, 7).filter((part) => part.model === 'lily-boat');
  assert.ok(moving.some((boat) => boat.height !== SURFACE), 'else they bob');
});

test('on the triangles of the models: a boat with eight aboard stays within its share', () => {
  assert.ok(triangles('lily-boat', 'e').length < 5000);
});
