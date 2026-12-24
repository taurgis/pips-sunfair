import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import wheel, {
  AXLE, BOWL, CUSHION, DECK, door, DROP, GONDOLAS, hinge, ORDER, PETAL, pivot, R, RING, SEATS, SECONDS, SWING, SWUNG, tilt, turned, Y,
} from '../../../src/render/rides/sunflower-wheel.js';
import { inSeat, onFoot } from '../../../src/render/crowd/looks.js';
import { INK } from '../../../art/kit/index.js';
import { takeApart } from '../../../tools/bake/triangles.mjs';
import { RIDES } from '../../../src/shared/catalog/rides/index.js';
import { GET_OFF, GET_ON, lotOf } from '../../../src/render/rides/form.js';
import { partOnly } from '../../helpers/part.mjs';
import { cut, models, moved, rolled, solid, triangles } from './sunflower-wheel-shapes.js';

const spec = RIDES['sunflower-wheel'];
const TAU = Math.PI * 2;
const ANIMALS = ['rabbit', 'hedgehog', 'penguin', 'mouse', 'mole', 'duck'];
const KINDS = ANIMALS.flatMap((animal) => [0, 1, 2].map((hat) => ({ animal, hat })));
const PART = partOnly(import.meta.url);
/** Who is tried side by side. `npm run quick` takes every animal once, with one of the hats. */
const PAIRS = PART ? KINDS.filter((_, i) => i % 3 === Math.floor(i / 3) % 3) : KINDS;
/** Ticks from one look at whoever walks to the next. */
const LOOK = PART ? 2.5 : 0.5;
/** The deck and the grass are walked on: a shape lifted by this much may not cut anything. */
const LIFT = 0.012;

const still = triangles('sunflower-wheel', 'e', [0, 0, 0], (t) => t[1] < 0.001 && t[4] < 0.001 && t[7] < 0.001);
const standing = solid(still);
const flower = triangles('sunflower-wheel-flower', 'e');
const spokes = triangles('sunflower-wheel-spokes', 'e');
/** A gondola without its rod, which goes into both rings, at rest, from its pivot. */
const tub = triangles('sunflower-wheel-gondola', 'a', [0, 0, 0], (t) => Math.max(Math.abs(t[2]), Math.abs(t[5]), Math.abs(t[8])) > RING - 0.01
  && Math.hypot(t[0], t[1]) < 0.03);
/** A door of the first colour about the pivot of its gondola, `open` 0 to 1. */
function leaf(side, open) {
  const [x, y] = hinge(side);
  return moved(triangles('sunflower-wheel-door', side > 0 ? 'ar' : 'al'), [0, 0, 0]).map((t) => {
    const [c, sn] = [Math.cos(side * open * SWUNG), Math.sin(side * open * SWUNG)];
    return t.map((v, i) => (i % 3 === 0 ? x + v * c + t[i + 2] * sn : i % 3 === 1 ? v - DROP : y - t[i - 2] * sn + v * c));
  });
}
/** With its little doors shut, as it is high up; `tub` is without them. */
const shut = [...leaf(1, 0), ...leaf(-1, 0)];
const bowl = [...tub, ...shut];
/** A cushion is soft: a sitter may sink into it, but into nothing else. */
const onCushion = (t) => SEATS.some(([x, height, y]) => [0, 3, 6].every((i) => Math.hypot(t[i] - x, t[i + 2] - y) < 0.14 && t[i + 1] <= height + 1e-6
  && t[i + 1] >= height - CUSHION - 1e-6));
const hard = tub.filter((t) => !onCushion(t));

/** The wheel at turn `a` of a whole turn (clockwise from the front), its own parts, from the pivot of the axle. */
const turnedParts = (list, a) => moved(rolled(list, -a * TAU), [0, AXLE, Y]);

/** A visitor sitting on seat `s`, as the park draws them: upright, looking the way their seat does. */
function sitter({ animal, hat }, s, at) {
  return moved(triangles(animal, inSeat(animal, hat, 'sit', SEATS[s][3])), [at[0], at[1] + LIFT, at[2]]);
}

/** A visitor walking. Rabbit and duck have no steps yet (V2): their standing picture glides. */
function walker({ animal, hat }, turn, step, at) {
  const way = Math.abs(Math.sin(turn * TAU)) > 0.7 ? (Math.sin(turn * TAU) > 0 ? 0 : 1) : (Math.cos(turn * TAU) > 0 ? 2 : 3);
  const steps = models.get(animal).frames[`${hat}.0.0`];
  const frame = steps ? `${hat}.${way}.${step}` : onFoot(animal, hat, 0.25 - turn);
  return moved(triangles(animal, frame), [at[0], at[1] + LIFT, at[2]]);
}

test('the round in the day holds the wheel\'s 36 seconds of moving', () => {
  assert.equal((spec.round - GET_ON - GET_OFF) * 0.6, SECONDS);
  assert.equal(SECONDS, 36);
});

test('the wheel turns one and a half times, about 3 a minute, and stops with a gondola at the deck', () => {
  for (const calm of [false, true]) {
    assert.equal(turned(0, 0, calm), 0);
    const all = turned(1, 0, calm);
    assert.ok(Math.abs((all * GONDOLAS) % 1) < 1e-9, 'a gondola stands at the bottom');
    let fastest = 0;
    for (let i = 0; i < 1000; i++) fastest = Math.max(fastest, (turned((i + 1) / 1000, 0, calm) - turned(i / 1000, 0, calm)) / (SECONDS / 1000));
    assert.ok(fastest <= (calm ? 2.1 : 3.1) / 60, `turns a minute ${fastest * 60}`);
  }
  // Seen from the front it goes clockwise: the top moves to the right.
  const top = pivot(0.5 + turned(0.5, 0, false) * 0);
  assert.ok(pivot(0.51)[0] > top[0]);
});

test('a gondola lags when the wheel starts and stops, by 6 degrees at most, dies out in two swings and is calm in calm', () => {
  let widest = 0;
  let swings = 0;
  let before = 0;
  for (let i = 0; i <= 3600; i++) {
    const lean = tilt(0, i / 3600, false);
    widest = Math.max(widest, Math.abs(lean));
    if (Math.abs(lean) > 0.001 && Math.abs(before) > 0.001 && Math.sign(lean) !== Math.sign(before) && i < 1000) swings++;
    if (Math.abs(lean) > 0.001) before = lean;
    assert.equal(tilt(0, i / 3600, true), 0);
  }
  assert.ok(widest > SWING * 0.95 && widest <= SWING + 1e-9);
  assert.ok(swings >= 3 && swings <= 4, `changes of side ${swings}`);
  assert.equal(tilt(0, 0.5, false), 0);
  for (const a of [0.25, 0.75]) assert.ok(Math.abs(tilt(a, 0.05, false)) < 1e-9, 'at the sides it goes up and down, and does not swing');
});

test('a gondola hangs between the two rings and goes past every part of the wheel without touching it', () => {
  // Round the whole circle, hanging straight and leaning as far as it can each way. The rings and the flower
  // behind them and the spokes are all in `standing` or turned to the same angle.
  const flowerAt = [];
  for (let i = 0; i < 96; i++) {
    const a = i / 96;
    const [x, height] = pivot(a);
    for (const lean of [0, SWING, -SWING]) {
      const here = moved(rolled(bowl, lean * TAU), [x, height, Y]);
      assert.equal(cut(here, standing), null, `the frame at ${i}/96, lean ${lean}`);
      // The wheel's parts turn with it: the same angle, `a` against where the gondola is at rest.
      if (lean === 0) flowerAt.push(here);
    }
  }
  for (let turn = 0; turn < 24; turn++) {
    const at = turn / 24 / GONDOLAS;
    const wheelParts = solid([...turnedParts(flower, at), ...turnedParts(spokes, at)]);
    for (let p = 0; p < GONDOLAS; p++) {
      const [x, height] = pivot(p / GONDOLAS + at);
      assert.equal(cut(moved(bowl, [x, height, Y]), wheelParts), null, `gondola ${p} at turn ${at}`);
    }
  }
  for (let p = 1; p < GONDOLAS; p++) {
    const gap = Math.hypot(pivot(0)[0] - pivot(p / GONDOLAS)[0], pivot(0)[1] - pivot(p / GONDOLAS)[1]);
    assert.ok(gap > R - 0.01, 'gondolas are a sixth of the circle apart');
  }
});

test('every visitor sits in the gondola without cutting it, its doors, its roof or each other', () => {
  const around = solid([...hard, ...shut]);
  for (const kind of KINDS) {
    for (const s of [0, 1]) {
      const [dx, dh, dy] = SEATS[s];
      assert.equal(cut(sitter(kind, s, [dx, dh, dy]), around), null, `${kind.animal} hat ${kind.hat} on seat ${s}`);
    }
  }
  for (const first of PAIRS) {
    const [dx, dh, dy] = SEATS[0];
    const one = solid(sitter(first, 0, [dx, dh, dy]));
    for (const second of PAIRS) {
      const [ex, eh, ey] = SEATS[1];
      assert.equal(cut(sitter(second, 1, [ex, eh, ey]), one), null, `${first.animal} and ${second.animal}`);
    }
  }
});

test('every face looks over the rim: eyes, noses and beaks, also the smallest visitor\'s', () => {
  const ink = [1, 3, 5].map((i) => parseInt(INK.slice(i, i + 2), 16));
  for (const animal of ANIMALS) {
    const mesh = takeApart(models.get(animal).shapes['0.sit']());
    let lowest = Infinity;
    for (let i = 0; i < mesh.position.length; i += 3) {
      if (ink.every((v, k) => Math.abs(mesh.colour[i + k] - v) <= 2)) lowest = Math.min(lowest, mesh.position[i + 1]);
    }
    // Heights above the seat, straight from the front; seen from above, as in the park, even more is free.
    const petals = BOWL.height + PETAL - CUSHION;
    assert.ok(lowest > petals, `${animal}: its face begins ${lowest.toFixed(2)} above the seat, the petals end at ${petals.toFixed(2)}`);
    // The mouth is a little lower than the eyes.
    assert.ok(BOWL.height - CUSHION <= 0.19, 'the rim is below every chin');
  }
});

test('every gondola is shut except the one at the deck while the wheel stands', () => {
  for (let i = 0; i <= 2000; i++) {
    const k = i / 2000;
    for (let p = 0; p < GONDOLAS; p++) {
      const a = p / GONDOLAS + turned(k, 0, false);
      const [, height] = pivot(a);
      if (door(a, k) > 0) assert.ok(height - DROP < DECK.height + 0.1, `open ${height - DROP} above the grass at ${k}`);
      // Never while it swings: a door turns about an upright hinge.
      if (door(a, k) > 0) assert.ok(Math.abs(tilt(a, k, false)) < 1e-9, `open and leaning at ${k}`);
    }
  }
  assert.equal(door(0, 0), 1);
  assert.equal(door(0, 1), 1);
  assert.equal(door(0, 0.5), 0);
  for (let p = 1; p < GONDOLAS; p++) assert.equal(door(p / GONDOLAS, 0), 0);
});

test('the doors swing open without cutting their gondola, the deck or the frame', () => {
  const [x, height] = pivot(0);
  for (let step = 0; step <= 12; step++) {
    for (const side of [1, -1]) {
      assert.equal(cut(moved(leaf(side, step / 12), [x, height, Y]), standing), null, `${side} open ${step}/12`);
    }
  }
});

test('whoever sits swings with their gondola, as one piece', () => {
  for (let n = 0; n < spec.seats; n++) {
    for (let i = 0; i <= 600; i++) {
      const at = wheel.carry(n, i / 600, 0, 0, false);
      const [x, height] = pivot((ORDER[n >> 1] / GONDOLAS + turned(i / 600, 0, false)) % 1);
      const lean = tilt(ORDER[n >> 1] / GONDOLAS + turned(i / 600, 0, false), i / 600, false);
      // Where the seat is, turned about the pivot by what the gondola rolls.
      const [dx, dh] = SEATS[n % 2];
      const [c, sn] = [Math.cos(lean * TAU), Math.sin(lean * TAU)];
      assert.ok(Math.hypot(at[0] - (x + dx * c - dh * sn), at[2] - (height + dx * sn + dh * c)) < 1e-9);
      // What they nod and what they lean make the roll of the gondola together, however they are turned.
      const facing = SEATS[n % 2][3] * TAU;
      assert.ok(Math.abs(at[6] * Math.cos(facing) - at[5] * Math.sin(facing) - lean) < 1e-9);
    }
  }
});

test('seats and riders: twelve, each in its gondola through a round, and it starts where the next one boards', () => {
  assert.equal(spec.seats, GONDOLAS * 2);
  const seen = new Set();
  for (let n = 0; n < spec.seats; n++) {
    const [x, , height] = wheel.carry(n, 0, 0, 0, false);
    seen.add(`${Math.round(x * 100)},${Math.round(height * 100)}`);
    const later = wheel.carry(n, 1, 0, 0, false);
    assert.ok(later[2] >= AXLE - R - DROP + CUSHION - 1e-9);
  }
  assert.equal(seen.size, 12);
  assert.ok(AXLE - R - DROP - DECK.height <= 0.08, 'the deck is a small step below the floor of the lowest gondola');
});

test('whoever walks to a seat or away from it passes through nothing', () => {
  const lot = lotOf(spec);
  const round = { from: 0, to: 2 * spec.seats + spec.round, seats: Int16Array.from({ length: spec.seats }, (_, i) => i) };
  const seatedIn = (n, t) => {
    const at = wheel.carry(n, 0, t, 0, false);
    return sitter(KINDS[n % KINDS.length], n % 2, [at[0], at[2] - LIFT, at[1]]);
  };
  // While somebody walks the wheel stands: the door of the lowest gondola is open, all others are shut.
  const ajar = [...leaf(1, 1), ...leaf(-1, 1)];
  const bowls = () => Array.from({ length: GONDOLAS }, (_, p) => {
    const [x, height] = pivot(p / GONDOLAS);
    return moved(p ? bowl : [...tub, ...ajar], [x, height, Y]);
  }).flat();
  const fixed = solid([...still, ...bowls(), ...turnedParts(flower, 0), ...turnedParts(spokes, 0)]);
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
      const at = wheel.rider(n, round, t, 0, false);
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
      assert.equal(cut(shape, fixed), null, `walker ${n} at tick ${t}, at ${place.map((v) => v.toFixed(2))}`);
    }
    for (let i = 0; i < walkers.length; i++) {
      for (let j = i + 1; j < walkers.length; j++) {
        const far = Math.hypot(...walkers[i].place.map((v, k) => v - walkers[j].place[k]));
        if (far > 0.8) continue;
        assert.equal(cut(walkers[i].shape, solid(walkers[j].shape)), null, `walkers ${walkers[i].n} and ${walkers[j].n} at ${t}`);
      }
    }
    for (const n of sitting) {
      const sat = solid(seatedIn(n, t));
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

test('the wheel and twelve riders keep to 5,400 triangles at the size of the park (architecture.md, what moves on a ride)', () => {
  const list = wheel.parts(0.5, 0, false, 0).filter((part) => part.live);
  const own = (size) => list.reduce((sum, part) => sum + baked('garden', part.model, part.frame, size), 0);
  const heaviest = (size) => Math.max(...KINDS.map(({ animal, hat }) => baked('visitors', animal, `${hat}.sit`, size)));
  // Twelve visitors are more than two thirds of it, so the wheel's own parts stay as they are at every size.
  for (const size of [0, 1, 2]) assert.ok(own(size) <= 1500, `size ${size}: the wheel ${own(size)}`);
  const all = own(1) + spec.seats * heaviest(1);
  assert.ok(all <= 5400, `${all} triangles`);
});

test('smooth: taken 60 times a second through a round, nothing jumps and nothing stands still while it turns', () => {
  // The rule is 2 pixels at most from one picture to the next at 32 a tile: at 60 a second far less than 0.02 tile.
  const steps = SECONDS * 60;
  let before = null;
  for (let i = 0; i <= steps; i++) {
    const k = i / steps;
    const now = wheel.parts(k, 0, false, 0).filter((part) => part.live).map((p) => [p.x, p.height, p.turn, p.roll]);
    if (before) {
      for (let p = 0; p < now.length; p++) {
        const turns = [2, 3].map((n) => Math.abs(((now[p][n] - before[p][n] + 1.5) % 1) - 0.5));
        assert.ok(Math.hypot(now[p][0] - before[p][0], now[p][1] - before[p][1]) < 0.02, `part ${p} jumps at ${k}`);
        assert.ok(turns[0] < 0.01 && turns[1] < 0.002, `part ${p} turns in a step at ${k}`);
      }
      // At full speed no two moments are the same.
      if (k > 0.2 && k < 0.75) assert.notDeepEqual(now[0], before[0]);
    }
    before = now;
  }
});
