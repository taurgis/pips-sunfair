import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import swing, {
  CHAIR_OF, CHAIRS, chairAt, chairPoint, FIRST, hangAt, HOOKS, outAt, raise, RIDDEN_TURNS, RING, SECONDS, speedAt, trailAt, TURNS, turned,
} from '../../../src/render/rides/chair-swing.js';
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

const spec = RIDES['chair-swing'];
const TAU = Math.PI * 2;
const ANIMALS = ['rabbit', 'hedgehog', 'penguin', 'mouse', 'mole', 'duck'];
const KINDS = ANIMALS.flatMap((animal) => [0, 1, 2].map((hat) => ({ animal, hat })));
const PART = partOnly(import.meta.url);
/** Ticks from one look at whoever walks to the next. */
const LOOK = PART ? 2.5 : 0.5;
/** Steps and grass are walked on: a shape lifted by this much may not cut anything. */
const LIFT = 0.012;
const SEAT_AT = -HOOKS.chain;

const still = triangles('chair-swing', 'e', [0, 0, 0], (t) => t[1] < 0.02 && t[4] < 0.02 && t[7] < 0.02);
const crown = triangles('chair-swing-crown', 'e');
const chairs = Object.fromEntries(['e', 'open'].map((shape) => [shape, triangles('chair-swing-chair', shape)]));
/** The bucket of a chair, in which one sits and against which one brushes as one gets in. */
const bucket = (t) => [1, 4, 7].every((i) => t[i] < SEAT_AT + 0.3);
/** A chair without the plank that one sits on: the back, the sides, the bar and the chains. Nobody presses into those. */
const around = chairs.e.filter((t) => ![1, 4, 7].every((i) => t[i] <= SEAT_AT + 1e-6));

/** A visitor sitting on a chair, as seen from the hook. */
const sitter = ({ animal, hat }) => moved(triangles(animal, inSeat(animal, hat, 'sit', 0)), [0, SEAT_AT + LIFT, 0]);
const heaviestSitter = sitter(KINDS[0]);

/** Triangles of a chair, or of who sits in it, when chair `i` is where it is at `k`. */
function flown(list, i, k, calm) {
  const a = chairAt(i, k, calm);
  const [out, trail, high] = [outAt(k, calm), trailAt(k, calm), HOOKS.height + raise(k)];
  const to = [0, 0, 0];
  return list.map((t) => {
    const next = t.slice();
    for (let v = 0; v < 9; v += 3) next.splice(v, 3, ...chairPoint(to, a, high, t[v], t[v + 1], t[v + 2], out, trail));
    return next;
  });
}

/** The crown where it is at `k`: raised and turned. */
function crownAt(k, calm) {
  const [c, s] = [Math.cos(turned(k, calm) * TAU), Math.sin(turned(k, calm) * TAU)];
  const high = HOOKS.height + raise(k);
  return crown.map((t) => t.map((v, i) => {
    if (i % 3 === 0) return v * c + t[i + 2] * s;
    return i % 3 === 1 ? v + high : -t[i - 2] * s + v * c;
  }));
}

/** Moments of the moving: the start, the way out, full speed and the way back. */
const MOMENTS = Array.from({ length: PART ? 9 : 65 }, (_, i) => i / (PART ? 8 : 64));

test('the round in the day holds the swing\'s 32 seconds of turning', () => {
  assert.ok(Math.abs((spec.round - GET_ON - GET_OFF) * 0.6 - SECONDS) < 1e-9);
  assert.ok(Math.abs(SECONDS - 32.4) < 1e-9);
});

test('angle and speed belong together: never out before it turns, never back before it slows, 35 degrees at most', () => {
  const degrees = (k, calm) => outAt(k, calm) * 360;
  let widest = 0;
  let before = 0;
  for (let i = 0; i <= 3240; i++) {
    const [k, sec] = [i / 3240, i / 100];
    const now = degrees(k, false);
    widest = Math.max(widest, now);
    // The chairs hang as the speed of a moment ago says.
    assert.ok(Math.abs(now - (hangAt((TURNS / hours()) * speedAt(sec - 0.4)) * 360) / TAU) < 0.05, `${now} degrees at ${sec} s`);
    if (sec > 8 && sec < 24) assert.ok(now > 34, `${now} degrees at full speed, ${sec} s`);
    if (sec > 1 && sec < 7) assert.ok(now >= before, `falls back while it speeds up, ${sec} s`);
    before = now;
    assert.ok(degrees(k, true) <= 16, 'gentle when calm');
    assert.equal(trailAt(k, true), 0);
    assert.ok(Math.abs(trailAt(k, false)) * 360 < 12);
  }
  assert.ok(widest > 34.5 && widest < 36, `${widest} degrees`);
  for (const k of [0, 1]) assert.ok(degrees(k, false) < 0.2 && raise(k) < 1e-9);
  assert.ok(turned(0, false) === 0 && Math.abs(turned(1, false) - TURNS) < 1e-9);
  assert.ok(Math.abs((TURNS / hours()) * 60 - 8.5) < 0.2, 'eight and a half turns a minute');
});

/** The seconds of full speed in a round, found from how far it turns. */
function hours() {
  return TURNS / ((turned(0.5, false) - turned(0.49, false)) / (0.01 * SECONDS));
}

test('smooth: 60 times a second no chair and nobody on it moves more than 2 pixels at 32 a tile', () => {
  const steps = Math.round(SECONDS * 60);
  let before = null;
  for (let i = 0; i <= steps; i++) {
    const k = i / steps;
    const now = [];
    for (let n = 0; n < spec.seats; n++) {
      const at = swing.carry(n, k, 0, 0, false);
      now.push([at[0], at[1], at[2]]);
    }
    if (before) now.forEach((p, j) => assert.ok(Math.hypot(...p.map((v, c) => v - before[j][c])) < 2 / 32, `${j} jumps at ${k}`));
    before = now;
  }
});

test('flying, no chair and nobody on it touches the tower, the crown, the fence, the booth or a neighbour', () => {
  const around = solid(still);
  const fence = lotOf(spec).front;
  // The whole lot, with the yard before the fence in which the line stands.
  const lot = { left: -spec.cx, right: spec.w - spec.cx, back: -spec.cy, front: spec.h - spec.cy };
  const own = sitter(KINDS[0]);
  for (const k of MOMENTS) {
    const up = solid(crownAt(k, false));
    const all = Array.from({ length: CHAIRS }, (_, i) => [...flown(chairs.e, i, k, false), ...flown(sitter(KINDS[(i * 5) % KINDS.length]), i, k, false)]);
    for (let i = 0; i < CHAIRS; i++) {
      const next = (i + 1) % CHAIRS;
      assert.equal(cut(all[i], around), null, `chair ${i} and what stands, at ${(k * SECONDS).toFixed(1)} s`);
      assert.equal(cut(flown(own, i, k, false), up), null, `the rider of chair ${i} and the crown at ${(k * SECONDS).toFixed(1)} s`);
      assert.equal(cut(all[next], solid(all[i])), null, `chairs ${i} and ${next} at ${(k * SECONDS).toFixed(1)} s`);
      // Nothing comes out over the yard, so nothing that is put down beside it is ever under a chair.
      for (const t of all[i]) {
        for (let v = 0; v < 9; v += 3) {
          assert.ok(t[v] > lot.left && t[v] < lot.right && t[v + 2] > lot.back && t[v + 2] < lot.front, `over the edge at ${k}: ${t[v]}, ${t[v + 2]}`);
          assert.ok(t[v + 1] > 0.05, `in the ground at ${k}`);
          // Out over the line it is far above the tallest ears.
          assert.ok(t[v + 2] < fence || t[v + 1] > 1.15, `low over the line at ${k}: ${t[v + 1]}`);
        }
      }
    }
  }
});

test('every visitor sits in the chair without cutting its back, its sides, the bar or the chains', () => {
  const rest = solid(around);
  for (const kind of KINDS) assert.equal(cut(sitter(kind), rest), null, `${kind.animal} hat ${kind.hat}`);
});

test('seats: eight chairs, one rider each, and each has a chair of their own', () => {
  assert.equal(spec.seats, CHAIRS);
  assert.deepEqual([...CHAIR_OF].sort(), [0, 1, 2, 3, 4, 5, 6, 7]);
  // At the front two chairs hang left and right of the way in.
  assert.ok(Math.abs(FIRST * CHAIRS - 0.5) < 1e-9);
  assert.ok(RING > HOOKS.radius + 0.4);
});

const full = () => ({ from: 0, to: 2 * spec.seats + spec.round, seats: Int16Array.from({ length: spec.seats }, (_, i) => i) });

test('nobody jumps: every rider goes from the gate to their chair and back in small steps', () => {
  const round = full();
  for (let n = 0; n < spec.seats; n++) {
    let before = null;
    for (let t = 2 * n + 1; t <= round.to + n; t += 0.05) {
      const at = swing.rider(n, round, t, 0, false);
      const now = [at[0], at[1], at[2]];
      if (before) assert.ok(Math.hypot(...now.map((v, c) => v - before[c])) < 0.12, `rider ${n} jumps at tick ${t.toFixed(2)}`);
      before = now;
    }
  }
});

/** A visitor walking. Rabbit and duck have no steps: their standing picture glides. */
function walker({ animal, hat }, turn, step, at) {
  const way = Math.abs(Math.sin(turn * TAU)) > 0.7 ? (Math.sin(turn * TAU) > 0 ? 0 : 1) : (Math.cos(turn * TAU) > 0 ? 2 : 3);
  const steps = models.get(animal).frames[`${hat}.0.0`];
  const frame = steps ? `${hat}.${way}.${step}` : onFoot(animal, hat, 0.25 - turn);
  return moved(triangles(animal, frame), [at[0], at[1] + LIFT, at[2]]);
}

test('whoever walks to a chair or away from it passes through nothing', () => {
  const lot = lotOf(spec);
  const round = full();
  /** What stands still before the start (0) and after the end (1): the chairs have gone round by half a turn then. */
  const rest = [0, 1].map((k) => {
    const hanging = Array.from({ length: CHAIRS }, (_, i) => flown(chairs.open, i, k, false));
    const standing = [...still, ...crownAt(k, false)];
    // One's own chair is brushed as one hops up into it.
    return { fixed: solid([...standing, ...hanging.flat()]), free: CHAIR_OF.map((own) => solid([...standing, ...hanging.filter((_, i) => i !== own).flat()])) };
  });
  const start = 2 * spec.seats + GET_ON;
  const end = round.to - GET_OFF;
  const times = [];
  for (let t = 1; t <= start; t += LOOK) times.push(t);
  for (let t = end; t <= round.to + spec.seats; t += LOOK) times.push(t);
  for (const t of times) {
    const k = t > start ? 1 : 0;
    const walkers = [];
    for (let n = 0; n < spec.seats; n++) {
      if (t < 2 * n + 1 || t > round.to + n) continue;
      const at = swing.rider(n, round, t, 0, false);
      const place = [at[0], at[2], at[1]];
      if (!at[4]) continue;
      // Within reach of the gates they are still on the grass among the line.
      if (Math.hypot(at[0] - lot.door[0], at[1] - lot.door[1]) < 0.05 || Math.hypot(at[0] - lot.exit[0], at[1] - lot.exit[1]) < 0.05) continue;
      const shape = walker(KINDS[n % KINDS.length], at[3], Math.floor(t * 2) % 4, place);
      const hook = chairAt(CHAIR_OF[n], k, false) * TAU;
      const near = Math.hypot(at[0] - Math.sin(hook) * HOOKS.radius, at[1] - Math.cos(hook) * HOOKS.radius) < 0.35;
      walkers.push({ n, place, shape });
      assert.equal(cut(shape, near ? rest[k].free[n] : rest[k].fixed), null, `walker ${n} at tick ${t}, at ${place.map((v) => v.toFixed(2))}`);
    }
    for (let i = 0; i < walkers.length; i++) {
      for (let j = i + 1; j < walkers.length; j++) {
        if (Math.hypot(...walkers[i].place.map((v, k) => v - walkers[j].place[k])) > 0.8) continue;
        assert.equal(cut(walkers[i].shape, solid(walkers[j].shape)), null, `walkers ${walkers[i].n} and ${walkers[j].n} at ${t}`);
      }
    }
  }
});

/** The triangles of one size (0 the finest) of a baked shape, as the park draws it live. */
function baked(set, model, shape, size) {
  const file = readFileSync(new URL(`../../../art/baked/${set}/${model}.shape.bin`, import.meta.url));
  const { shapes: list } = JSON.parse(file.subarray(8, 8 + file.readUInt32LE(4)).toString());
  return (list[shape] ?? Object.values(list)[0]).lods[size][3] / 3;
}

test('a flying swing with all its riders has at most 4,500 triangles at normal zoom and 9,000 close by', () => {
  const list = swing.parts(0.5, 0, false, 0).filter((part) => part.live);
  const own = (size) => list.reduce((sum, part) => sum + baked('chair-swing', part.model, part.frame, size), 0);
  const heaviest = (size) => Math.max(...KINDS.map(({ animal, hat }) => baked('visitors', animal, `${hat}.sit`, size)));
  const friend = (size) => baked('common', 'booth-friend', 'd0', size);
  for (const [size, limit] of [[0, 9000], [1, 4500]]) {
    const all = own(size) + friend(size) + spec.seats * heaviest(size);
    assert.ok(all <= limit, `${all} triangles at size ${size}`);
  }
  assert.ok(heaviestSitter.length > 0);
});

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

test('while somebody rides along it turns slower, 40 degrees a second at most, and everybody ends where they would', () => {
  let fastest = 0;
  for (let sec = 0; sec <= SECONDS; sec += 0.1) {
    const degrees = (turned((sec + 0.1) / SECONDS, false, RIDDEN_TURNS) - turned(sec / SECONDS, false, RIDDEN_TURNS)) * 3600;
    fastest = Math.max(fastest, degrees);
  }
  assert.ok(fastest > 30 && fastest <= 40, `${fastest}`);
  for (let n = 0; n < spec.seats; n++) {
    for (const k of [0, 1]) {
      const [a, b] = [swing, swing.ridden].map((show) => show.carry(n, k, 0).slice(0, 4));
      a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-6, `${n} at ${k}`));
    }
  }
});

test('riding along, the eyes fly out with the chair, and nothing comes right before them', async () => {
  const state = newState('home');
  state.known = ['carousel', 'chair-swing'];
  state.cart = 40;
  const park = createPark(state);
  for (let n = 0; n < 200 && !park.ask({ do: 'ride', kind: 'chair-swing', x: 26 + (n % 14), y: 42 + Math.floor(n / 14) }, 0).ok; n++);
  const plan = planDay(park.dayInput()).result();
  const scenery = await createScenery(park, plan);
  Object.assign(globalThis.window, { innerWidth: 4000, innerHeight: 4000 });
  const world = { recorder: scenery.recorder, rideAlong: scenery.rideAlong, shapes };
  const ride = seatedRide({ park, plan, world }, park.state.rides.find((one) => one.kind === 'chair-swing').id);
  const seen = new Set();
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
  assert.ok(seen.has('chair-swing-crown') && ANIMALS.some((animal) => seen.has(animal)), `the swing and who sits in it were looked at: ${[...seen]}`);
});

test('riding along, they look the way the chair goes, and out over the park only while they fly high', () => {
  const round = { from: 100, to: 100 + 2 * spec.seats + spec.round, seats: Int16Array.from({ length: spec.seats }, (_, i) => i) };
  for (const calm of [false, true]) {
    const way = createCarried({ show: swing.ridden, middle: [10, 10], face: 1, round, nth: 0, seat: 2, calm, gaze: GAZES['chair-swing'] });
    let lowest = 0;
    let highest = 0;
    let before = null;
    for (let sec = 0; sec <= way.seconds; sec += 0.05) {
      const eye = way.eye(sec, {});
      [lowest, highest] = [Math.min(lowest, eye.pitch), Math.max(highest, eye.h)];
      const tick = way.from + sec / 0.6;
      const off = eye.yaw - (swing.ridden.carry(2, swing.time(round, tick), tick, 0, calm)[3] + 1 / 4) * TAU;
      const aside = Math.atan2(Math.sin(off), Math.cos(off));
      assert.ok(aside > -0.9 && aside < 0.1, `looking ${aside.toFixed(2)} from the way of the chair at ${sec} s`);
      if (before !== null) assert.ok(Math.abs(eye.pitch - before) / 0.05 < 0.5, `${sec} s`);
      before = eye.pitch;
    }
    assert.ok(lowest < (calm ? -0.13 : -0.2) && highest > 1.8, `${lowest}, ${highest}`);
  }
});
