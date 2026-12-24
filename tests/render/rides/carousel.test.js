import assert from 'node:assert/strict';
import test from 'node:test';

import { HORSE } from '../../../art/models/rides/carousel-mounts.js';
import { CAROUSEL, PLACE_OF, bobOf } from '../../../src/render/rides/carousel.js';
import { HEIGHT_PX } from '../../../src/shared/iso.js';
import { STRADDLE } from '../../../src/shared/seats.js';
import { cubes, gap, gapToPole, into, surfaceOf } from '../../../tools/ride-sheet/measure.mjs';
import { put, shapeOf, shapesOf } from '../../../tools/ride-sheet/scene.mjs';
import { partOnly } from '../../helpers/part.mjs';

const ride = await shapesOf('carousel');
/** Ticks from one look at whoever walks to the next: `npm run quick` looks less often. */
const LOOK = partOnly(import.meta.url) ? 2.5 : 0.5;
const HORSES = 6;
/** The radius of the brass pole with its twist, and of the drum in the middle. */
const POLE = STRADDLE.pole * 0.75 + 0.008;
const DRUM = 0.445;

const partAt = (part) => put(shapeOf(ride.models, part), part.x, part.height, part.y, part.turn, part.pitch, part.roll);
const partsAt = (t) => ride.show.parts(ride.show.time(ride.round, t), 0, false, t).map((part) => ({ ...part }));
const still = surfaceOf(ride.models.get('carousel').frames.e()).filter(Number.isFinite);

test('a rider holds the pole with both paws and no rider cuts it, at any height of the horse', () => {
  const t = ride.start;
  for (let n = 0; n < HORSES; n++) {
    const { figure } = ride.body(n, t);
    const pole = partsAt(t).filter((p) => p.model === 'carousel-pole')[PLACE_OF[n] - 1];
    const nearest = gapToPole(surfaceOf(figure), pole.x, pole.y, CAROUSEL.deck, CAROUSEL.arms);
    assert.ok(nearest > POLE - 0.002, `seat ${n} is ${(POLE - nearest).toFixed(3)} into the pole`);
    assert.ok(nearest < POLE + 0.012, `seat ${n} does not hold the pole: ${nearest.toFixed(3)} from its middle`);
  }
});

const ANIMALS = ['rabbit', 'duck', 'hedgehog', 'mouse', 'mole', 'penguin'];
/** The figure of the game in seat `n` at tick t, as shapes where it is. */
const seated = (animal, way, n, t) => {
  const [x, y, height, turn] = ride.show.carry(n, ride.show.time(ride.round, t), t);
  return put(ride.models.get(animal).shapes[`0.${way}`](), x, height, y, turn);
};

test('the paws of every visitor of the game are on the pole, not through it', () => {
  const t = ride.start;
  const pole = partsAt(t).filter((p) => p.model === 'carousel-pole')[PLACE_OF[0] - 1];
  for (const animal of ANIMALS) {
    const nearest = gapToPole(surfaceOf(seated(animal, 'straddle', 0, t)), pole.x, pole.y, CAROUSEL.deck, CAROUSEL.arms);
    assert.ok(nearest > POLE - 0.01, `the ${animal} is ${(POLE - nearest).toFixed(3)} into the pole`);
    assert.ok(nearest < POLE + 0.012, `the ${animal} does not hold the pole: ${nearest.toFixed(3)} from its middle`);
  }
});

test('the visitors of the game do not touch each other in the eight seats', () => {
  const t = ride.start;
  const bodies = Array.from({ length: 8 }, (_, n) => surfaceOf(seated(ANIMALS[n % 6], n < HORSES ? 'straddle' : 'sit', n, t)));
  for (let a = 0; a < 8; a++) {
    const near = cubes(bodies[a]);
    for (let b = a + 1; b < 8; b++) assert.ok(gap(bodies[b], near) > 0.01, `seats ${a} and ${b} touch`);
  }
});

test('every seat says which horse or the chariot carries it', () => {
  const t = ride.start + 5;
  const parts = partsAt(t);
  for (let n = 0; n < 8; n++) {
    const part = parts[ride.show.on(n)];
    assert.match(part.model, n < HORSES ? /horse/ : /chariot/);
    const [x, y] = ride.show.carry(n, ride.show.time(ride.round, t), t);
    assert.ok(Math.hypot(x - part.x, y - part.y) < 0.25, `seat ${n} is not on its part`);
  }
});

test('a rider sits on the horse, not in its body or head', () => {
  const t = ride.start;
  const [x, y, height, turn] = ride.show.carry(0, 0, t);
  const horse = partsAt(t).filter((p) => p.model.startsWith('carousel-horse'))[PLACE_OF[0] - 1];
  const local = [];
  const [c, s] = [Math.cos(turn * Math.PI * 2), Math.sin(turn * Math.PI * 2)];
  const world = surfaceOf(ride.body(0, t).figure);
  for (let i = 0; i < world.length; i += 3) {
    const [u, v] = [world[i] - horse.x, world[i + 2] - horse.y];
    local.push(u * c - v * s, world[i + 1] - horse.height, u * s + v * c);
  }
  assert.ok(Math.abs(height - horse.height - CAROUSEL.saddle) < 1e-9, `the seat is in the saddle (${x}, ${y})`);
  for (const { at, r } of HORSE.body) assert.ok(into(local, at, r) < 0.12, `into the horse at ${at}: ${into(local, at, r).toFixed(2)}`);
});

test('no rider touches another, the drum, a horse or the chariot of another, while the ride turns', () => {
  for (const t of [ride.start, ride.start + 0.31 * (ride.end - ride.start), ride.start + 0.62 * (ride.end - ride.start)]) {
    const bodies = Array.from({ length: 8 }, (_, n) => surfaceOf(ride.body(n, t).figure));
    const mounts = partsAt(t).filter((p) => /horse|chariot/.test(p.model)).map((p) => ({ ...p, points: surfaceOf(partAt(p)) }));
    bodies.forEach((points, n) => {
      for (let i = 0; i < points.length; i += 3) assert.ok(Math.hypot(points[i], points[i + 2]) > DRUM, `seat ${n} is in the middle drum`);
      const near = cubes(points);
      for (let m = n + 1; m < 8; m++) assert.ok(gap(bodies[m], near) > 0.008, `seat ${n} and seat ${m} touch at tick ${t}`);
      mounts.forEach((mount, i) => {
        if (i !== (n < HORSES ? PLACE_OF[n] - 1 : HORSES)) assert.ok(gap(mount.points, near) > 0.012, `seat ${n} touches mount ${i} at tick ${t}`);
      });
    });
  }
});

test('the horses stay off the floor, and neighbours are never high together', () => {
  for (let angle = 0; angle < 1; angle += 0.01) {
    for (let i = 1; i < HORSES; i++) assert.ok(bobOf(i, angle, false) * bobOf(i + 1, angle, false) <= 1e-12, `${i} at ${angle}`);
  }
  for (const part of partsAt(ride.start).filter((p) => p.model.startsWith('carousel-horse'))) {
    const points = surfaceOf(partAt({ ...part, height: CAROUSEL.deck - CAROUSEL.bob }));
    for (let i = 1; i < points.length; i += 3) assert.ok(points[i] > CAROUSEL.deck + 0.01, 'a hoof is in the floor at the bottom');
  }
});

/**
 * Every half tick of getting on and off (`LOOK`): who walks touches nobody and nothing. The one exception is the chariot for
 * its own two, close to their seat: they step over its low side to get in.
 */
function walking(from, to) {
  const mounts = partsAt(from).filter((p) => /horse|chariot|pole/.test(p.model));
  const without = still.concat(...mounts.filter((p) => !/chariot/.test(p.model)).map((p) => surfaceOf(partAt(p))));
  const fixed = cubes(without.concat(surfaceOf(partAt(mounts.find((p) => /chariot/.test(p.model))))));
  const open = cubes(without);
  const chariot = [6, 7].map((n) => ride.show.carry(n, ride.show.time(ride.round, from), from).slice(0, 2));
  for (let t = from; t <= to; t += LOOK) {
    const bodies = Array.from({ length: 8 }, (_, n) => ride.body(n, t)).map((b) => b && { ...b, points: surfaceOf(b.figure) });
    bodies.forEach((one, n) => {
      if (!one?.walking) return;
      const near = cubes(one.points);
      bodies.forEach((other, m) => {
        // Two on one step of the way, between the gates and the ride, are the business of the day, not of the ride.
        const atGate = other?.walking && Math.hypot(one.at[0], one.at[1]) > 1.3;
        if (other && m !== n && !atGate && !(other.walking && m < n)) assert.ok(gap(other.points, near) > 0.008, `${n} walks into ${m} at tick ${t}`);
      });
      const [x, y, height] = one.at;
      if (Math.hypot(x, y) > 1.45 || height > CAROUSEL.deck + 0.01) return;
      const body = one.points.filter((_, i) => i % 3 === 0).length;
      const upper = [];
      for (let i = 0; i < body; i++) if (one.points[i * 3 + 1] > CAROUSEL.deck + 0.12) upper.push(...one.points.slice(i * 3, i * 3 + 3));
      const own = n >= HORSES && Math.hypot(x - chariot[n - HORSES][0], y - chariot[n - HORSES][1]) < 0.75;
      assert.ok(gap(upper, own ? open : fixed) > 0.008, `${n} walks into the ride at tick ${t}, at ${x.toFixed(2)}, ${y.toFixed(2)}`);
    });
  }
}

test('nobody walks into anybody or anything while getting on', () => walking(ride.round.from + 1, ride.start));
test('nobody walks into anybody or anything while getting off', () => walking(ride.end, ride.round.to + 8));

test('at normal zoom no point moves more than 2 pixels in a twentieth of a second, at full speed', () => {
  // A tick is 0.6 s; x, height, y to the screen at 32 pixels a tile.
  const screen = (p, i) => [(p[i] - p[i + 2]) * 32, (p[i] + p[i + 2]) * 16 - p[i + 1] * HEIGHT_PX];
  const from = (ride.start + ride.end) / 2;
  for (const step of [0, 1.3, 2.9]) {
    const [one, two] = [from + step, from + step + 1 / 12].map(partsAt);
    for (const [n, part] of one.entries()) {
      if (!part.live) continue;
      const [a, b] = [surfaceOf(partAt(part)), surfaceOf(partAt(two[n]))];
      let far = 0;
      for (let i = 0; i < a.length; i += 3) far = Math.max(far, Math.hypot(...screen(a, i).map((v, k) => v - screen(b, i)[k])));
      assert.ok(far <= 2, `${part.model} moves ${far.toFixed(1)} pixels`);
    }
  }
});
