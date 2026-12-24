/** The swan pond: the boats keep apart, and nobody goes through a boat, a neck, a post, a reed or somebody else. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import show, { boatAt, lapOf } from '../../../src/render/rides/swan-pond.js';
import { BOAT, SEAT, shore } from '../../../src/render/rides/swan-pond-ground.js';
import { GET_OFF, GET_ON, lotOf, movingOf } from '../../../src/render/rides/form.js';
import spec from '../../../src/shared/catalog/rides/swan-pond.js';
import pond from '../../../art/models/rides/swan-pond.js';
import { swan } from '../../../art/models/rides/swan-boat.js';
import { loadModels } from '../../../tools/bake/models.mjs';
import { readShape } from '../../../tools/bake/shapes.mjs';
import { FLOOR, takeApart } from '../../../tools/bake/triangles.mjs';

const TAU = Math.PI * 2;
/** Half the width of a body that sits, without its ears and paws. */
const BODY = 0.14;
/** Every shape that walks up to a ride, standing: all visitors in all their looks. */
const walkers = [...(await loadModels()).values()].filter((m) => m.set === 'visitors').flatMap((m) =>
  Object.entries(m.shapes ?? {}).filter(([name]) => name.endsWith('.stand')).map(([, shape]) => takeApart(shape()).position));
/** For each 0.05 of height, how far the widest of them reaches to a side or ahead. */
const REACH = walkers.reduce((out, position) => {
  for (let i = 0; i < position.length; i += 3) {
    const step = Math.floor(position[i + 1] / 0.05);
    if (step >= 0) out[step] = Math.max(out[step] ?? 0, Math.abs(position[i]), Math.abs(position[i + 2]));
  }
  return out;
}, []);
/** How near to a walker's middle something may come that is `above` over the floor they walk on. */
const reach = (above) => (above < 0.04 ? 0 : (REACH[Math.floor(above / 0.05)] ?? 0));
const WIDE = Math.max(...REACH.filter(Boolean));
const CELL = 0.05;

/** Points over every triangle of a model, none farther than CELL from the next. */
function points(mesh, wanted = () => true) {
  const out = [];
  for (let t = 0; t < mesh.flags.length; t++) {
    if (!wanted(mesh.flags[t])) continue;
    const p = mesh.position.subarray(t * 9, t * 9 + 9);
    const long = Math.max(...[[0, 3], [3, 6], [6, 0]].map(([a, b]) => Math.hypot(p[a] - p[b], p[a + 1] - p[b + 1], p[a + 2] - p[b + 2])));
    const n = Math.max(1, Math.ceil(long / CELL));
    for (let i = 0; i <= n; i++) {
      for (let j = 0; i + j <= n; j++) {
        const [a, b] = [i / n, j / n];
        out.push([0, 1, 2].map((k) => a * p[k] + b * p[3 + k] + (1 - a - b) * p[6 + k]));
      }
    }
  }
  return out;
}

/** One point for every small cube that has one: the same answers, far fewer points. */
const thinned = (list) => [...new Map(list.map((p) => [p.map((v) => Math.round(v / 0.025)).join(), p])).values()];

/** The corners of the line round [x, z] points, with no dents: never narrower than what it goes round. */
function roundOf2D(list) {
  const sorted = [...list].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (from) => {
    const out = [];
    for (const p of from) {
      while (out.length > 1 && turn(out.at(-2), out.at(-1), p) <= 0) out.pop();
      out.push(p);
    }
    return out.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.reverse())];
}

const turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
const within = (corners, p) => corners.every((a, i) => turn(a, corners[(i + 1) % corners.length], p) >= 0);

/** That line as points 0.02 apart. */
function outline(list) {
  const corners = roundOf2D(list);
  return corners.flatMap((a, i) => {
    const b = corners[(i + 1) % corners.length];
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.02));
    return Array.from({ length: n }, (_, k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  });
}

/** The boat as [x, height, z]: x to its right, z to its bow. */
const hull = thinned(points(takeApart(swan())));
/** What stands in and round the pond and is not ground. */
const standing = thinned(points(takeApart(pond.frames.e()), (flags) => !(flags & FLOOR)));

/** A point of the ride in the measures of a boat. */
function onBoat(boat, x, y) {
  const [sin, cos] = [Math.sin(boat[3] * TAU), Math.cos(boat[3] * TAU)];
  const [dx, dy] = [x - boat[0], y - boat[1]];
  return [dx * cos - dy * sin, dx * sin + dy * cos];
}

const riders = (n) => Int16Array.from({ length: 8 }, (_, i) => (i < n ? i : -1));
const roundOf = (n) => ({ from: 0, to: 2 * n + spec.round, seats: riders(n) });

test('the boats keep apart, in the bends too, and stay on the water', () => {
  const corners = roundOf2D(hull.map(([x, , z]) => [x, z]));
  const rim = outline(hull.map(([x, , z]) => [x, z]));
  /* Posts, reeds and whatever else stands higher than the water lilies. */
  const high = standing.filter(([, h]) => h > 0.08 && h < 0.9);
  const edge = Array.from({ length: 360 }, (_, i) => shore(i / 360));
  const wet = ([x, y]) => edge.reduce((odd, [a, b], i) => {
    const [c, d] = edge[(i + 1) % edge.length];
    return b > y !== d > y && x < a + ((c - a) * (y - b)) / (d - b) ? !odd : odd;
  }, false);
  let apart = 9;
  let inside = 9;
  for (let k = 0; k <= 1; k += 1 / 120) {
    const boats = [0, 1, 2, 3].map((j) => boatAt(j, k, 0, true));
    const places = boats.map((b) => {
      const [sin, cos] = [Math.sin(b[3] * TAU), Math.cos(b[3] * TAU)];
      return rim.map(([x, z]) => [b[0] + cos * x + sin * z, b[1] - sin * x + cos * z]);
    });
    for (const place of places) assert.ok(place.every(wet), `a boat is over the shore at ${k.toFixed(2)} of the lap`);
    for (const boat of boats) {
      const hit = high.find(([a, , b]) => Math.hypot(a - boat[0], b - boat[1]) < 0.8 && within(corners, onBoat(boat, a, b)));
      assert.equal(hit, undefined, `a boat goes through what stands at ${hit} at ${k.toFixed(2)} of the lap, in ${boat.slice(0, 2)}`);
    }
    for (let i = 0; i < 4; i++) {
      for (let j = i + 1; j < 4; j++) {
        if (Math.hypot(boats[i][0] - boats[j][0], boats[i][1] - boats[j][1]) > 1.5) continue;
        for (const [a, b] of places[i]) for (const [c, d] of places[j]) apart = Math.min(apart, Math.hypot(a - c, b - d));
      }
      for (const [a, b] of places[i]) for (const [c, d] of edge) if (Math.abs(a - c) < 0.1) inside = Math.min(inside, Math.hypot(a - c, b - d));
    }
  }
  assert.ok(apart > 0.06, `two boats come within ${apart.toFixed(3)} tile`);
  assert.ok(inside > 0.01, `a boat comes within ${inside.toFixed(3)} tile of the shore`);
});

test('every boat goes one lap and comes to rest where it was', () => {
  for (let j = 0; j < 4; j++) {
    assert.equal(lapOf(j, 0), 0);
    assert.equal(lapOf(j, 1), 1);
    for (let i = 1; i <= 100; i++) assert.ok(lapOf(j, i / 100) >= lapOf(j, (i - 1) / 100), 'never backwards');
  }
});

test('nobody who sits is in the neck, a wing or the other one', () => {
  assert.ok(SEAT.aside * 2 >= BODY * 2, 'two side by side have room');
  for (const side of [1, -1]) {
    const through = hull.filter(([x, h, z]) => h > SEAT.height + 0.2 && Math.hypot(x - side * SEAT.aside, z - SEAT.back) < BODY);
    assert.deepEqual(through.slice(0, 3), [], 'nothing of the boat in a body above the waist');
    assert.ok(Math.abs(side * SEAT.aside) + BODY <= BOAT.half, 'the body is inside the sides');
  }
});

test('nobody walks through a boat, a neck, a post, a reed, the fence or somebody else', () => {
  assert.ok(WIDE > 0.2 && WIDE < 0.25, `the widest walker is ${WIDE.toFixed(3)} tile to a side; the path was drawn for 0.24`);
  const found = [];
  for (let n = 1; n <= 8; n++) {
    const round = roundOf(n);
    const [start, end] = movingOf(round);
    const boats = [0, 1, 2, 3].map((j) => boatAt(j, 0, 0, true));
    for (let t = 0; t <= round.to + n && found.length < 5; t += 0.25) {
      if (t > start && t < end - 16) continue; // everybody sits
      const here = [];
      for (let seat = 0; seat < n; seat++) {
        if (t < 2 * seat + 1 || t > round.to + seat) continue;
        const [x, y, height, , walking] = show.rider(seat, round, t, 0, true);
        here.push({ seat, x, y, height, walking });
      }
      for (const who of here) {
        /* Somebody in a hop is over the wing, which the next test looks at. */
        const lot = lotOf(spec);
        const onBank = who.walking && (who.height < 0.001 || who.height === 0.2 || who.y > 1.1);
        if (!onBank || Math.hypot(who.x - lot.door[0], who.y - lot.door[1]) < 0.3 || Math.hypot(who.x - lot.exit[0], who.y - lot.exit[1]) < 0.3) {
          continue;
        }
        const touches = (a, h, b, x, y) => Math.hypot(a - x, b - y) < reach(h - who.height);
        const thing = standing.find(([a, h, b]) => touches(a, h, b, who.x, who.y));
        if (thing) found.push(`riders ${n}: ${who.seat} walks into what stands at ${thing.map((v) => v.toFixed(2))} at ${t}`);
        for (const [j, boat] of boats.entries()) {
          if (Math.hypot(boat[0] - who.x, boat[1] - who.y) > 0.9) continue;
          const [u, v] = onBoat(boat, who.x, who.y);
          if (hull.some(([a, h, b]) => touches(a, h, b, u, v))) found.push(`riders ${n}: ${who.seat} walks into boat ${j} at ${t}`);
        }
        for (const other of here) {
          if (other.seat <= who.seat) continue;
          const d = Math.hypot(other.x - who.x, other.y - who.y, other.height - who.height);
          if (d < WIDE * 1.7) found.push(`riders ${n}: ${who.seat} and ${other.seat} are ${d.toFixed(2)} apart at ${t}`);
        }
      }
    }
  }
  assert.deepEqual(found.slice(0, 5), []);
});

test('a hop goes over the wing, and everybody is in their seat before the ride moves and at the exit in time', () => {
  for (let n = 1; n <= 8; n++) {
    const round = roundOf(n);
    const [start] = movingOf(round);
    for (let seat = 0; seat < n; seat++) {
      assert.equal(show.rider(seat, round, start)[4], 0, `riders ${n}: seat ${seat} sits when the ride starts`);
      const at = show.rider(seat, round, round.to + seat);
      const { exit } = lotOf(spec);
      assert.ok(Math.hypot(at[0] - exit[0], at[1] - exit[1]) < 0.01, `riders ${n}: seat ${seat} is at the exit in time`);
    }
  }
  assert.equal(spec.round, GET_ON + GET_OFF + 56);
});

test('what moves has no jumps, every number sits on its boat and every rider on theirs', () => {
  const round = roundOf(8);
  /* A sixtieth of a second of a tick of 0.6 s. */
  const step = 1 / 36;
  let before = null;
  let far = 0;
  for (let t = 0; t <= round.to; t += step) {
    const now = show.parts(show.time(round, t), 0, false, t).map((p) => ({ ...p }));
    for (const [i, p] of now.entries()) {
      const old = before?.[i];
      if (!old || !p.live) continue;
      assert.equal(p.frame, old.frame, `part ${i} changes its shape at ${t.toFixed(2)}`);
      /* How far a point half a tile from the middle of the part goes. */
      const turned = Math.abs(((p.turn - old.turn + 1.5) % 1) - 0.5) * TAU * 0.5;
      far = Math.max(far, Math.hypot(p.x - old.x, p.y - old.y, p.height - old.height) + turned);
    }
    before = now;
  }
  assert.ok(far * 32 < 2, `something goes ${(far * 32).toFixed(2)} pixels from one picture to the next`);
  const parts = show.parts(0.5, 0, false, 0);
  for (let seat = 0; seat < 8; seat++) assert.equal(parts[show.on(seat)].model, 'swan-boat');
  for (const [i, p] of parts.entries()) if (p.model === 'swan-number') assert.equal(parts[p.on], parts[i - 1]);
});

/* The limit of a running ride is 4,500 triangles at normal zoom, riders and all. Eight riders take about 2,500 of them,
   and their figures are not this ride's: what is its own gets the rest. */
test('what moves on the pond leaves room for eight riders: at most 1,950 triangles at normal zoom', () => {
  const sizeOf = (name, frame) => {
    const { head } = readShape(readFileSync(new URL(`../../../art/baked/garden/${name}.shape.bin`, import.meta.url)));
    return head.shapes[frame].lods[1][3] / 3;
  };
  const own = show.parts(0.5, 0, false, 0).filter((p) => p.live).reduce((sum, p) => sum + sizeOf(p.model, p.frame), 0);
  assert.ok(own <= 1950, `${own} triangles`);
});
