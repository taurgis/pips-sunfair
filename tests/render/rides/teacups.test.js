/**
 * The teacups: the floor carries the cups, each cup spins at its own speed, a round joins the next, and nobody
 * walks or sits through anything. The sitting riders are measured with the real outlines of the visitors.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import show, { cupAt, cupOfSeat, CUPS, DOORS, doorAt, floorTurn, leanAt, MOVING, placeOf, POSITIONS } from '../../../src/render/rides/teacups.js';
import { lotOf, movingOf, onRing, turn01 } from '../../../src/render/rides/form.js';
import spec from '../../../src/shared/catalog/rides/teacups.js';
import { ANIMALS } from '../../../src/shared/animals.js';
import { ROUND } from '../../../src/shared/seats.js';
import { group } from '../../../art/kit/index.js';
import { project } from '../../../tools/bake/picture.mjs';
import { takeApart } from '../../../tools/bake/triangles.mjs';
import { SIZES } from '../../../tools/bake/view.mjs';
import { depthInside, sitting } from './bodies.js';

const lot = lotOf(spec);
const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what ?? ''} ${a} is not ${b}`);
const nearTurn = (a, b, by, what) => near(turn01(a - b + 0.5), 0.5, by, what);
/** How far a turn goes from `a` to `b`, the short way. */
const step = (a, b) => turn01(b - a + 0.5) - 0.5;
const roundOf = (riders) => ({
  from: 1000, to: 1000 + 2 * riders + spec.round, seats: Int16Array.from({ length: spec.seats }, (_, i) => (i < riders ? i : -1)),
});

test('it turns 24 seconds of its round, the floor one turn and a third, a calm one a third', () => {
  near(MOVING, 24, 1e-9);
  near(floorTurn(1), 4 / 3, 1e-9);
  near(floorTurn(1, true), 1 / 3, 1e-9);
});

test('a mark on the floor stays under the same cup', async () => {
  const { default: models } = await import('../../../art/models/rides/teacups.js');
  const pattern = takeApart(models.find((m) => m.name === 'teacups-floor').shapes.e());
  assert.ok(pattern.flags.length > 0);
  for (const calm of [false, true]) {
    for (let round = 0; round < 3; round++) {
      for (let i = 0; i <= 200; i++) {
        const parts = show.parts(i / 200, round, calm, 0);
        const floor = parts.find((p) => p.model === 'teacups-floor');
        const cups = parts.filter((p) => p.model === 'teacups-cup');
        /* the mark of cup c is drawn a tenth of a turn past the place that the cup had in round 0 */
        cups.forEach((cup, c) => nearTurn(Math.atan2(cup.x, cup.y) / (2 * Math.PI), floor.turn + POSITIONS[c], 1e-9, `mark ${c}`));
        assert.ok(parts.filter((p) => p.model !== 'booth-friend').every((p) => p.live), 'what moves is drawn live');
      }
    }
  }
});

test('riders lean out a little when their cup spins fast, and not when calm', () => {
  let most = 0;
  for (let i = 0; i <= 100; i++) {
    most = Math.max(most, leanAt(0, i / 100, 0));
    assert.equal(leanAt(0, i / 100, 0, true), 0);
  }
  assert.ok(most > 0.006 && most <= 0.008);
  assert.equal(leanAt(0, 0, 0), 0);
  assert.equal(leanAt(0, 1, 0), 0);
  const [, , , , walks, pitch] = show.carry(0, 0.5, 0, 0);
  assert.equal(walks, 0);
  assert.ok(pitch > 0.99, 'nose up: a little less than a whole turn');
});

test('a round ends as the next begins: every cup at a place, its door the way it is boarded', () => {
  for (const calm of [false, true]) {
    for (let round = 0; round < 7; round++) {
      for (let c = 0; c < 3; c++) {
        const [x, y, door] = cupAt(c, 1, round, calm);
        const [nx, ny, next] = cupAt(c, 0, round + 1, calm);
        near(x, nx, 1e-9);
        near(y, ny, 1e-9);
        nearTurn(door, next, 1e-9, `door of cup ${c} after round ${round}`);
        const to = placeOf(c, round + 1);
        near(x, onRing(POSITIONS[to], CUPS.out)[0], 1e-9);
        nearTurn(door, DOORS[to], 1e-9);
      }
    }
  }
});

test('nothing jumps, the cups spin the other way from the floor, each at its own speed, and stop before it', () => {
  const steps = 2400;
  const seconds = MOVING / steps;
  const fastest = [0, 0, 0];
  const stopped = [0, 0, 0];
  for (let c = 0; c < 3; c++) {
    let [x, y, door] = cupAt(c, 0, 0);
    for (let i = 1; i <= steps; i++) {
      const [nx, ny, next] = cupAt(c, i / steps, 0);
      assert.ok(Math.hypot(nx - x, ny - y) < 1.5 * seconds, 'the floor carries it smoothly');
      const own = step(door, next) - (floorTurn(i / steps) - floorTurn((i - 1) / steps));
      assert.ok(own <= 1e-9, 'never the way of the floor');
      fastest[c] = Math.max(fastest[c], -own / seconds);
      if (-own > 1e-9) stopped[c] = i * seconds;
      [x, y, door] = [nx, ny, next];
    }
    near(1 / fastest[c], [5, 6, 7][c], 0.01, `seconds for a turn of cup ${c}`);
    assert.ok(stopped[c] < MOVING - 1, `cup ${c} stands before the floor does`);
  }
});

test('a calm round is slower', () => {
  const travelled = (calm) => {
    let sum = 0;
    /* what a cup turns by itself, without the floor */
    const own = (i) => turn01(cupAt(0, i / 600, 0, calm)[2] - floorTurn(i / 600, calm));
    for (let i = 1; i <= 600; i++) sum += Math.abs(step(own(i - 1), own(i)));
    return sum;
  };
  assert.ok(travelled(true) < travelled(false) / 1.8);
});

test('cups, handles, the pot and the floor keep clear of each other', () => {
  /* The handle reaches this far from the middle of its cup, below the rim. */
  const handle = 0.66;
  const apart = 2 * CUPS.out * Math.sin(Math.PI / 3);
  assert.ok(apart > handle + CUPS.wide + 0.022, 'a handle past the next cup');
  assert.ok(CUPS.out - handle > 0.105 + 0.03, 'a handle past the stand of the pot');
  assert.ok(CUPS.out + CUPS.saucer <= CUPS.floor, 'a saucer stays on the floor');
});

/** What the teapot is made of above the rim of a cup, to check that no head or ear meets it while the floor turns. */
test('nothing of a rider comes into the teapot', async () => {
  const { default: models } = await import('../../../art/models/rides/teacups.js');
  const pot = takeApart(group(models[0].frames.e())).position;
  let lowWide = 0;
  for (let i = 0; i < pot.length; i += 3) {
    const [x, h, z] = [pot[i], pot[i + 1], pot[i + 2]];
    const r = Math.hypot(x, z);
    if (h > CUPS.rim + 0.05 && h < CUPS.potHigh - 0.07 && r < 0.6) lowWide = Math.max(lowWide, r);
  }
  assert.ok(lowWide <= CUPS.potWide + 0.04, `the pot is ${lowWide} wide where heads pass`);
  /* a head at the seat nearest the pot */
  assert.ok(CUPS.out - CUPS.seat - 0.14 > CUPS.potWide, 'heads pass the belly of the pot');
});

test('everybody walks on and off without meeting anybody or anything', () => {
  const out = [0, 0, 0, 0, 0];
  for (const calm of [false, true]) {
    for (let nth = 0; nth < 3; nth++) {
      for (let riders = 1; riders <= spec.seats; riders++) {
        const round = roundOf(riders);
        const [start, end] = movingOf(round);
        for (let t = round.from; t <= round.to + riders; t += 0.1) {
          const at = [];
          for (let n = 0; n < riders; n++) {
            if (t < round.from + 2 * n + 1 || t > round.to + n) continue;
            const v = show.rider(n, round, t, nth, calm);
            for (let i = 0; i < 5; i++) out[i] = v[i];
            at.push({ n, x: out[0], y: out[1], walks: out[4] === 1 });
          }
          if (t > start && t < end) assert.ok(at.every((a) => !a.walks), 'nobody walks while it turns');
          for (const a of at) {
            if (!a.walks) continue;
            const where = `rider ${a.n} of ${riders}, round ${nth}, tick ${(t - round.from).toFixed(1)}`;
            for (const b of at) {
              if (b !== a) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 0.3, `${where} meets ${b.n}`);
            }
            for (let c = 0; c < 3; c++) {
              if (c === cupOfSeat(a.n)) continue;
              const [x, y] = cupAt(c, t <= start ? 0 : 1, nth, calm);
              assert.ok(Math.hypot(a.x - x, a.y - y) >= CUPS.wide + 0.09, `${where} is in the cup ${c}`);
            }
            assert.ok(Math.hypot(a.x, a.y) >= CUPS.potWide + 0.15, `${where} is at the pot`);
            assert.ok(a.x >= lot.left + 0.13 && a.x <= lot.right - 0.13 && a.y >= lot.back + 0.13, `${where} is in the fence`);
            const gate = Math.abs(a.x - lot.door[0]) < 0.2 || Math.abs(a.x - lot.exit[0]) < 0.2;
            if (!gate) assert.ok(a.y <= lot.front - 0.13, `${where} is in the front fence`);
            assert.ok(Math.max(Math.abs(a.x - lot.booth[0]), Math.abs(a.y - lot.booth[1])) > 0.4, `${where} is in the booth`);
          }
        }
      }
    }
  }
});

test('three sit in a cup without cutting each other, the wheel or, further than it is thick, the wall', () => {
  /* The stand-in visitors of the first park. A tail or a back pack may rest in the wall, never stick out of it. */
  /** How far from the middle of a cup the outside of its wall is at height `h`. */
  const outer = (h) => {
    const i = Math.max(1, CUPS.bowl.findIndex(([, high]) => h <= high));
    const [[r0, h0], [r1, h1]] = [CUPS.bowl[i - 1], CUPS.bowl[i]];
    return r0 + ((r1 - r0) * (h - h0)) / (h1 - h0);
  };
  const round = 0;
  const seats = [0, 3, 6].map((n) => [...show.carry(n, 0.5, 0, round)]);
  const [cx, cy] = cupAt(0, 0.5, round);
  for (const animal of ANIMALS) {
    for (let hat = 0; hat < 3; hat++) {
      const [a, b, c] = seats.map((seat) => sitting(animal, hat, seat));
      assert.ok(depthInside(a, b) < 0.005 && depthInside(b, c) < 0.005 && depthInside(c, a) < 0.005, `${animal} ${hat} meets its neighbour`);
      let through = 0;
      for (let i = 0; i < a.length; i += 3) {
        const r = Math.hypot(a[i] - cx, a[i + 2] - cy);
        const h = a[i + 1];
        if (h >= CUPS.sill && h < CUPS.rim) through = Math.max(through, r - outer(h));
        if (Math.abs(h - CUPS.wheelTop) < 0.012) assert.ok(r > CUPS.wheel - 0.02, `${animal} ${hat} is in the wheel`);
      }
      assert.ok(through <= 0.002, `${animal} ${hat} sticks ${through.toFixed(3)} through the wall`);
    }
  }
});

test('both paws of a rider rest on the wheel, as the animals are built to (shared/seats.js)', () => {
  for (const k of [0, 0.5]) {
    for (let n = 0; n < spec.seats; n++) {
      const [x, y, height, turn] = show.carry(n, k, 0, 0);
      const [cx, cy] = cupAt(cupOfSeat(n), k, 0);
      const [fx, fy] = [Math.sin(turn * 2 * Math.PI), Math.cos(turn * 2 * Math.PI)];
      for (const side of [-1, 1]) {
        const px = x + fx * ROUND.paw.ahead + fy * side * ROUND.paw.aside;
        const py = y + fy * ROUND.paw.ahead - fx * side * ROUND.paw.aside;
        /* a paw is some 0.04 across, so this close it touches the plate */
        assert.ok(Math.hypot(px - cx, py - cy) <= CUPS.wheel + 0.03, `rider ${n} holds the wheel`);
      }
      near(height + ROUND.paw.up, CUPS.wheelTop, 0.02);
    }
  }
});

/** Where a point of a part is on the screen at normal zoom, 32 pixels a tile. */
function seen(x, height, y) {
  const at = project({ position: [x, height, y] });
  return [at[0] * SIZES[1], at[1] * SIZES[1]];
}

/** Points that show how a part moves: the middle and, for a cup and a door, round its rim. */
function points(part) {
  const reach = { 'teacups-cup': 0.66, 'teacups-door': 0.59, 'teacups-floor': CUPS.floor }[part.model] ?? 0.2;
  return [[0, 0], [reach, 0], [reach, 1 / 3], [reach, 2 / 3]].map(([r, a]) => {
    const [dx, dy] = onRing(turn01(part.turn + a), r);
    return seen(part.x + dx, part.height + (r ? CUPS.rim : 0), part.y + dy);
  });
}

test('it moves smoothly at 60 pictures a second: no jump, and at full speed no two pictures the same', () => {
  const round = roundOf(spec.seats);
  const [start, end] = movingOf(round);
  const tick = 1 / (60 * 0.6);
  for (const calm of [false, true]) {
    let before = null;
    for (let t = start - 2; t <= end + 2; t += tick) {
      const k = show.time(round, t);
      const parts = show.parts(k, 0, calm, t).filter((p) => p.live);
      const riders = Array.from({ length: spec.seats }, (_, n) => show.carry(n, k, t, 0, calm).slice(0, 3));
      const now = [...parts.flatMap(points), ...riders.map(([x, y, height]) => seen(x, height, y))];
      if (before) {
        const moved = Math.max(...now.map(([u, v], i) => Math.hypot(u - before[i][0], v - before[i][1])));
        assert.ok(moved <= 2, `${moved.toFixed(2)} pixels at ${k.toFixed(3)}`);
        if (k > 0.25 && k < 0.75) assert.ok(moved > 0, `the same picture twice at ${k.toFixed(3)}`);
      }
      before = now;
    }
  }
});

test('the doors are open while it stands, and shut before a cup turns by itself', () => {
  assert.equal(doorAt(0), 1);
  assert.equal(doorAt(1), 1);
  assert.equal(doorAt(2 / MOVING), 0);
  assert.equal(doorAt(0.5), 0);
});

test('each seat is carried by its own cup, so a sitting guest moves by the same whole pixels', () => {
  const parts = show.parts(0.5, 0, false, 0);
  for (let n = 0; n < spec.seats; n++) {
    const carrier = parts[/** @type {(seat: number) => number} */ (show.on)(n)];
    assert.equal(carrier.frame, `c${cupOfSeat(n)}`);
    const seat = show.carry(n, 0.5, 0);
    assert.ok(Math.hypot(seat[0] - carrier.x, seat[1] - carrier.y) < CUPS.wide, `seat ${n} is in its cup`);
  }
});
