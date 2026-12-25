import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import boat, {
  AXLE, BOAT, facing, keelY, leanOf, MOST, PERIOD, ROWS, SECONDS, sideOf, swing, swung,
} from '../../../src/render/rides/swing-boat.js';
import { planDay } from '../../../src/core/day/index.js';
import { createPark, newState } from '../../../src/core/park/index.js';
import { createCarried } from '../../../src/render/along/carried.js';
import { GAZES } from '../../../src/render/along/gazes.js';
import { seatedRide } from '../../../src/render/along/seated-ride.js';
import { inSeat, onFoot } from '../../../src/render/crowd/looks.js';
import { RIDES } from '../../../src/shared/catalog/rides/index.js';
import { GET_OFF, GET_ON, lotOf } from '../../../src/render/rides/form.js';
import { createScenery, shapes, trianglesOf } from '../../../tools/ride-room/park.mjs';
import { partOnly } from '../../helpers/part.mjs';
import { cut, models, moved, solid, triangles } from './sunflower-wheel-shapes.js';

const spec = RIDES['swing-boat'];
const TAU = Math.PI * 2;
const ANIMALS = ['rabbit', 'hedgehog', 'penguin', 'mouse', 'mole', 'duck'];
const KINDS = ANIMALS.flatMap((animal) => [0, 1, 2].map((hat) => ({ animal, hat })));
const PART = partOnly(import.meta.url);
/** Who is tried side by side. `npm run quick` takes every animal once, with one of the hats. */
const PAIRS = PART ? KINDS.filter((_, i) => i % 3 === Math.floor(i / 3) % 3) : KINDS;
/** Ticks from one look at whoever walks to the next. */
const LOOK = PART ? 2.5 : 0.5;
/** Steps and grass are walked on: a shape lifted by this much may not cut anything. */
const LIFT = 0.012;
/** How far a sitter may press into the plank of their bench. */
const PRESS = 0.05;

const still = triangles('swing-boat', 'e', [0, 0, 0], (t) => t[1] < 0.02 && t[4] < 0.02 && t[7] < 0.02);
const hull = triangles('swing-boat-hull', 'e', [0, AXLE, 0]);
/** How far a point of the boat or of the frame lies from the middle of the axle, which lies along y. */
const fromAxle = (t, i) => Math.hypot(t[i], t[i + 1] - AXLE);
/** The frames without the axle itself, into whose middle the rods go. */
const frames = still.filter((t) => ![0, 3, 6].every((i) => fromAxle(t, i) < 0.075));

/** The boat without the hub, which sits on the axle. */
const boat0 = hull.filter((t) => ![0, 3, 6].every((i) => fromAxle(t, i) < 0.12));

/** A list of triangles of the boat at rest, when it has swung by `a` turns. */
function rolled(list, a) {
  const out = [0, 0];
  return list.map((t) => {
    const next = t.slice();
    for (let i = 0; i < 9; i += 3) {
      swung(out, t[i], t[i + 1], a);
      next[i] = out[0];
      next[i + 1] = out[1];
    }
    return next;
  });
}

/** How near to the eye the part of a triangle comes that lies before it, looking along `look`: tried on a fine net. */
function inSight(eye, look, t) {
  let near = Infinity;
  for (let i = 0; i <= 12; i++) {
    for (let j = 0; j <= 12 - i; j++) {
      const d = [0, 1, 2].map((c) => t[c] + ((t[3 + c] - t[c]) * i + (t[6 + c] - t[c]) * j) / 12 - eye[c]);
      if (d[0] * look[0] + d[1] * look[1] + d[2] * look[2] > 0) near = Math.min(near, Math.hypot(...d));
    }
  }
  return near;
}

/** A turn about the seat at `[x, height]`, by `a` turns, in the plane in which the boat swings. */
function tipped(list, [x, height], a) {
  const [c, s] = [Math.cos(a * TAU), Math.sin(a * TAU)];
  return list.map((t) => t.map((v, i) => {
    if (i % 3 === 0) return x + (v - x) * c - (t[i + 1] - height) * s;
    return i % 3 === 1 ? height + (t[i - 1] - x) * s + (v - height) * c : v;
  }));
}

/** A visitor on seat `n` at the moment `k` of the moving, as the park draws them. */
function sitter({ animal, hat }, n, k) {
  const at = boat.carry(n, k, 0, 0, false);
  const list = moved(triangles(animal, inSeat(animal, hat, 'sit', facing(n >> 1))), [at[0], at[2] + LIFT, at[1]]);
  return tipped(list, [at[0], at[2]], k < 0 ? 0 : leanOf(k, false));
}

/** A visitor walking. Rabbit and duck have no steps: their standing picture glides. */
function walker({ animal, hat }, turn, step, at) {
  const way = Math.abs(Math.sin(turn * TAU)) > 0.7 ? (Math.sin(turn * TAU) > 0 ? 0 : 1) : (Math.cos(turn * TAU) > 0 ? 2 : 3);
  const steps = models.get(animal).frames[`${hat}.0.0`];
  const frame = steps ? `${hat}.${way}.${step}` : onFoot(animal, hat, 0.25 - turn);
  return moved(triangles(animal, frame), [at[0], at[1] + LIFT, at[2]]);
}

/** Whether a triangle of the boat at rest is the soft top of the bench of seat `n`. */
const benchOf = (n) => {
  const row = n >> 1;
  const top = boat.carry(n, -1, 0, 0, false)[2];
  return (t) => [0, 3, 6].every((i) => Math.abs(t[i] - ROWS[row]) <= 0.14 && t[i + 1] <= top + 1e-6 && t[i + 1] >= top - PRESS - 1e-6);
};

/** The moments of the moving at which the boat is at the top of a swing, one side and the other, and between. */
const WIDE = (() => {
  const list = [];
  for (let i = 0; i <= 2400; i++) list.push(i / 2400);
  const tops = list.filter((k, i) => i > 0 && i < 2400 && Math.abs(swing(k, false)) > 0.02
    && Math.abs(swing(k, false)) >= Math.abs(swing(list[i - 1], false)) && Math.abs(swing(k, false)) >= Math.abs(swing(list[i + 1], false)));
  return [...tops, ...list.filter((_, i) => i % (PART ? 400 : 100) === 0)];
})();

test('the round in the day holds the boat\'s 24 seconds of swinging', () => {
  assert.equal((spec.round - GET_ON - GET_OFF) * 0.6, SECONDS);
  assert.equal(SECONDS, 24);
});

test('it swings with weight: small first, 40 degrees at most, still at the turning points, half as wide in calm', () => {
  const at = (sec) => swing(sec / SECONDS, false) * 360;
  let widest = 0;
  let fastest = 0;
  let turns = 0;
  for (let i = 1; i <= 24000; i++) {
    const [before, now] = [at((i - 1) / 1000), at(i / 1000)];
    widest = Math.max(widest, Math.abs(now));
    fastest = Math.max(fastest, Math.abs(now - before) * 1000);
    if (i > 1 && Math.sign(now - before) !== Math.sign(before - at((i - 2) / 1000)) && Math.abs(now) > 1) turns++;
    assert.ok(Math.abs(swing(i / 24000, true)) <= MOST / 2 + 1e-9);
  }
  assert.ok(widest > 39 && widest <= MOST * 360 + 0.5, `${widest} degrees`);
  assert.ok(fastest < 60, `${fastest} degrees a second`);
  assert.ok(turns >= 8 && turns <= 11, `${turns} turning points`);
  assert.ok(Math.abs(at(1.125)) < 16 && Math.abs(at(PERIOD * 1.25)) < 32, 'the first swings are small');
  for (const k of [0, 1]) assert.equal(swing(k, false), 0);
  assert.ok(Math.abs(swing(0.999, false)) < 1e-4, 'it has died away when it stops');
});

test('smooth: 60 times a second nothing moves more than 2 pixels at 32 a tile, not even the sea horse\'s nose', () => {
  const steps = SECONDS * 60;
  const tip = [1.6, 1.46];
  const out = [0, 0];
  let before = null;
  for (let i = 0; i <= steps; i++) {
    const k = i / steps;
    const now = [swung(out, ...tip, swing(k, false)).slice()];
    for (let n = 0; n < spec.seats; n++) {
      const at = boat.carry(n, k, 0, 0, false);
      now.push([at[0], at[2]]);
    }
    if (before) now.forEach((p, j) => assert.ok(Math.hypot(p[0] - before[j][0], p[1] - before[j][1]) < 2 / 32, `${j} jumps at ${k}`));
    before = now;
  }
});

test('the swinging boat stays clear of its frames, the tyre, the steps, the fence and the booth, with everybody in it', () => {
  const around = solid(frames);
  const lot = lotOf(spec);
  const riders = Array.from({ length: spec.seats }, (_, n) => n);
  for (const k of WIDE) {
    const at = swing(k, false);
    const all = [...rolled(boat0, at), ...riders.flatMap((n) => sitter(KINDS[(n * 4) % KINDS.length], n, k))];
    assert.equal(cut(all, around), null, `at ${(k * SECONDS).toFixed(2)} s`);
    for (const t of all) {
      for (let i = 0; i < 9; i += 3) {
        assert.ok(t[i] > lot.left && t[i] < lot.right && t[i + 2] > lot.back && t[i + 2] < lot.front, `outside its ground at ${k}`);
        assert.ok(t[i + 1] > 0.05, `in the ground at ${k}`);
      }
    }
    // Nothing but the hub and the rods comes near the axle.
    for (const n of riders) {
      for (const t of sitter(KINDS[(n * 4) % KINDS.length], n, k)) {
        for (let i = 0; i < 9; i += 3) assert.ok(fromAxle(t, i) > 0.3, `seat ${n} at the axle at ${k}`);
      }
    }
  }
  // The keel is an arc round the axle: it passes over the tyre with the same gap at every swing.
  for (const x of [0, 0.5, 1]) assert.ok(Math.abs(Math.hypot(x, AXLE - keelY(x)) - (AXLE - keelY(0))) < 1e-9);
});

test('every visitor sits in the boat without cutting it, the rods or the sea horse, however far they lean', () => {
  const top = WIDE.reduce((best, k) => (swing(k, false) > swing(best, false) ? k : best), 0);
  const low = WIDE.reduce((best, k) => (swing(k, false) < swing(best, false) ? k : best), 0);
  // Who sits leans a little against the boat, and most of all as it passes the middle.
  const leant = [...Array(2401).keys()].map((i) => i / 2400);
  const lean = (k) => leanOf(k, false) - swing(k, false);
  const forth = leant.reduce((best, k) => (lean(k) > lean(best) ? k : best), 0);
  const back = leant.reduce((best, k) => (lean(k) < lean(best) ? k : best), 0);
  for (const k of [-1, top, low, forth, back]) {
    const a = k < 0 ? 0 : swing(k, false);
    for (let n = 0; n < spec.seats; n++) {
      const soft = benchOf(n);
      const around = solid(rolled(hull.filter((t) => !soft(t)), a));
      for (const kind of KINDS) assert.equal(cut(sitter(kind, n, k), around), null, `${kind.animal} hat ${kind.hat} on seat ${n} at ${k}`);
    }
  }
});

test('two on a bench and two back to back never cut each other', () => {
  const rest = (kind, n) => solid(sitter(kind, n, -1));
  for (const first of PAIRS) {
    const ones = Array.from({ length: spec.seats }, (_, n) => rest(first, n));
    for (const second of PAIRS) {
      for (let n = 0; n < spec.seats; n++) {
        const near = [n % 2 ? -1 : n + 1, n + 2 < spec.seats ? n + 2 : -1].filter((m) => m >= 0);
        for (const m of near) assert.equal(cut(sitter(second, m, -1), ones[n]), null, `${first.animal} on ${n}, ${second.animal} on ${m}`);
      }
    }
  }
});

test('seats: ten, two on a bench, three benches looking to the bow and two to the stern', () => {
  assert.equal(spec.seats, ROWS.length * 2);
  assert.deepEqual(ROWS.map((_, i) => facing(i)), [0.25, 0.25, 0.25, 0.75, 0.75]);
  assert.equal(sideOf(0), -1);
  assert.equal(sideOf(1), 1);
});

test('whoever walks to a seat or away from it passes through nothing', () => {
  const lot = lotOf(spec);
  const round = { from: 0, to: 2 * spec.seats + spec.round, seats: Int16Array.from({ length: spec.seats }, (_, i) => i) };
  const fixed = solid([...still, ...hull]);
  const start = 2 * spec.seats + GET_ON;
  const end = round.to - GET_OFF;
  const times = [];
  for (let t = 1; t <= start; t += LOOK) times.push(t);
  for (let t = end; t <= round.to + spec.seats; t += LOOK) times.push(t);
  for (const t of times) {
    const walkers = [];
    const sitting = [];
    for (let n = 0; n < spec.seats; n++) {
      if (t < 2 * n + 1 || t > round.to + n) continue;
      const at = boat.rider(n, round, t, 0, false);
      const place = [at[0], at[2], at[1]];
      if (!at[4]) {
        sitting.push(n);
        continue;
      }
      // Within reach of the gates they are still on the grass among the line.
      if (Math.hypot(at[0] - lot.door[0], at[1] - lot.door[1]) < 0.05 || Math.hypot(at[0] - lot.exit[0], at[1] - lot.exit[1]) < 0.05) continue;
      walkers.push({ n, place, shape: walker(KINDS[n % KINDS.length], at[3], Math.floor(t * 2) % 4, place) });
    }
    for (const { n, place, shape } of walkers) {
      // Over the side and down onto the bench they may brush the plank that they sit on.
      const soft = benchOf(n);
      const near = Math.abs(place[2]) < BOAT.half;
      assert.equal(cut(shape, near ? solid([...still, ...hull.filter((tri) => !soft(tri))]) : fixed), null,
        `walker ${n} at tick ${t}, at ${place.map((v) => v.toFixed(2))}`);
    }
    for (let i = 0; i < walkers.length; i++) {
      for (let j = i + 1; j < walkers.length; j++) {
        if (Math.hypot(...walkers[i].place.map((v, k) => v - walkers[j].place[k])) > 0.8) continue;
        assert.equal(cut(walkers[i].shape, solid(walkers[j].shape)), null, `walkers ${walkers[i].n} and ${walkers[j].n} at ${t}`);
      }
    }
    for (const n of sitting) {
      const sat = solid(sitter(KINDS[n % KINDS.length], n, -1));
      for (const w of walkers) assert.equal(cut(w.shape, sat), null, `walker ${w.n} and the sitting ${n} at ${t}`);
    }
  }
});

/** The triangles of one size (0 the finest) of a baked shape, as the park draws it live. */
function baked(set, model, shape, size) {
  const file = readFileSync(new URL(`../../../art/baked/${set}/${model}.shape.bin`, import.meta.url));
  const { shapes } = JSON.parse(file.subarray(8, 8 + file.readUInt32LE(4)).toString());
  return (shapes[shape] ?? Object.values(shapes)[0]).lods[size][3] / 3;
}

test('a swinging boat with all its riders has at most 4,500 triangles at normal zoom and 9,000 close by', () => {
  const list = boat.parts(0.5, 0, false, 0).filter((part) => part.live);
  const own = (size) => list.reduce((sum, part) => sum + baked('swing-boat', part.model, part.frame, size), 0);
  const heaviest = (size) => Math.max(...KINDS.map(({ animal, hat }) => baked('visitors', animal, `${hat}.sit`, size)));
  const friend = (size) => baked('common', 'booth-friend', 'd0', size);
  for (const [size, limit] of [[0, 9000], [1, 4500]]) {
    const all = own(size) + friend(size) + spec.seats * heaviest(size);
    assert.ok(all <= limit, `${all} triangles at size ${size}`);
  }
});

test('riding along, the eyes tip with the boat and never turn faster than 45 degrees a second', () => {
  const round = { from: 100, to: 100 + 2 * spec.seats + spec.round, seats: Int16Array.from({ length: spec.seats }, (_, i) => (i === 5 ? -1 : i)) };
  for (const [face, calm] of [[0, false], [1, false], [2, false], [3, true]]) {
    for (const seat of [1, 9]) {
      const way = createCarried({ show: boat, middle: [10, 10], face, round, nth: 0, seat, calm, gaze: GAZES['swing-boat'] });
      let before = null;
      let [low, high] = [1, -1];
      for (let sec = 0; sec <= way.seconds; sec += 0.05) {
        const eye = way.eye(sec, {});
        [low, high] = [Math.min(low, eye.pitch), Math.max(high, eye.pitch)];
        if (before !== null) assert.ok(Math.abs(eye.pitch - before) / 0.05 < (45 * Math.PI) / 180, `${sec} s`);
        before = eye.pitch;
      }
      // Every look from a seat is softened (along/sampled.js): it follows the boat at most of the way.
      assert.ok(high - low > (calm ? 0.2 : 0.45), `${high - low}`);
    }
  }
});

test('riding along, nothing comes before the eyes: not the bar, the rods, the sea horse or who sits near', async () => {
  const state = newState('home');
  state.known = ['carousel', 'swing-boat'];
  state.cart = 40;
  const park = createPark(state);
  for (let n = 0; n < 200 && !park.ask({ do: 'ride', kind: 'swing-boat', x: 28 + (n % 14), y: 42 + Math.floor(n / 14) }, 0).ok; n++);
  const plan = planDay(park.dayInput()).result();
  const scenery = await createScenery(park, plan);
  Object.assign(globalThis.window, { innerWidth: 4000, innerHeight: 4000 });
  const ride = seatedRide({ park, plan, world: { recorder: scenery.recorder, shapes } }, park.state.rides.find((one) => one.kind === 'swing-boat').id);
  const seen = new Set();
  // Rounds with other riders, and so another seat for the child.
  for (const board of PART ? [300] : [100, 300, 600, 900]) {
  ride.enter(board, false);
  const { from, to } = ride.course;
  for (let sec = 0; sec <= ride.seconds; sec += PART ? 1.1 : 0.5) {
    ride.frame(sec);
    const eye = ride.eye(sec, {}, 0);
    const { still: stands, moving } = await scenery.at(from + (sec / ride.seconds) * (to - from), sec);
    for (const thing of [...stands, ...moving]) {
      if (Math.hypot(thing.x - eye.x, thing.y - eye.y) > 4 || ride.hidden(thing.model, thing.x, thing.h, thing.y)) continue;
      seen.add(thing.model);
      const look = [Math.cos(eye.pitch) * Math.sin(eye.yaw), Math.sin(eye.pitch), Math.cos(eye.pitch) * Math.cos(eye.yaw)];
      trianglesOf(thing, 0, (triangle) => {
        const far = inSight([eye.x, eye.h, eye.y], look, triangle);
        assert.ok(far >= 0.14, `from ${board} at ${sec} s: ${thing.model} ${far.toFixed(3)} before the eyes`);
      });
    }
  }
  }
  assert.ok(seen.has('swing-boat-hull') && ANIMALS.some((animal) => seen.has(animal)), `the boat and who sits in it were looked at: ${[...seen]}`);
});
