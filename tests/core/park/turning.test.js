/** Rides and stalls that look four ways (docs/turning.md): the places, the path that goes along, and the save. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPark, newState, packPark, readPark } from '../../../src/core/park/index.js';
import { gridOf } from '../../../src/core/park/grid.js';
import { lineOf, liveRides, lotOf, rideTiles, thingTiles, turnOnSpot } from '../../../src/core/park/stays.js';
import { AHEAD, RIDES, THINGS, facesOf, specOf, turnHeading, turnPoint, turns, unturnPoint } from '../../../src/shared/catalog/index.js';
import { N, xyOf } from '../../../src/shared/iso.js';
import { richState } from './parks.js';
import { loop } from './water.js';

const FACES = /** @type {const} */ ([0, 1, 2, 3]);
const RIDE_KINDS = Object.keys(RIDES).filter((kind) => turns(kind));
const STALLS = Object.keys(THINGS).filter((kind) => turns(kind));
const paths = (park) => [...park.state.paths].filter(([, stay]) => stay.until === undefined).map(([tile]) => tile).sort((a, b) => a - b);
const stay = (park, id) => [...park.state.rides, ...park.state.things].find((other) => other.id === id && other.until === undefined);
/** The free island with every kind of this test at hand. */
const free = () => createPark({ ...newState('free'), known: [...Object.keys(RIDES)] });

/** Two corners, well apart, where a ride or stall has room whichever way it looks: its lot and what lies before it. */
function roomy(kind) {
  const park = free();
  const grid = gridOf(park.state, park.world);
  const fits = (stay) => FACES.every((face) => {
    if (!RIDES[kind]) return thingTiles({ ...stay, face }).every(grid.free) && grid.walk(stay.tile + 2 * (AHEAD[face][0] + AHEAD[face][1] * N));
    const [px, py] = turnOnSpot(stay, face);
    const spec = specOf({ kind, face });
    const { lot, row } = rideTiles({ kind, x: px - spec.w / 2, y: py - spec.h / 2, face });
    return lot.every(grid.free) && row.every((tile) => grid.walk(tile));
  });
  const found = [];
  for (let y = 2; y < N - 10 && found.length < 2; y++) {
    for (let x = 2; x < N - 10 && found.length < 2; x++) {
      const stay = RIDES[kind] ? { kind, x, y } : { kind, tile: y * N + x };
      if (fits(stay) && found.every(([u, v]) => Math.abs(u - x) + Math.abs(v - y) > 8)) found.push([x, y]);
    }
  }
  assert.ok(found.length, `no room for ${kind}`);
  // Where a finger points that means this corner, as it looks south.
  return found.map(([x, y]) => (RIDES[kind] ? [x + RIDES[kind].w / 2, y + RIDES[kind].h / 2] : [x + 0.5, y + 1]));
}

/** Water behind a quay that would lie at this point looking `face`: boats sail there, or it cannot come. */
function waterBehind(park, kind, [px, py], face) {
  const { w, h } = specOf({ kind, face });
  const [x, y] = [Math.round(px - w / 2), Math.round(py - h / 2)];
  const [left, top, wide, high] = [[x - 1, y - 4, w + 2, 4], [x - 4, y - 1, 4, h + 2], [x - 1, y + h, w + 2, 4], [x + w, y - 1, 4, h + 2]][face];
  assert.ok(park.ask({ do: 'water', tiles: loop(left, top, wide, high) }, 0).ok, `water behind ${kind} ${face}`);
}

/** With pictures of all four sides the park chooses among them: as it will be, kind by kind. */
function withPictures(kinds, run, sides = 4) {
  const facts = kinds.map((kind) => RIDES[kind] ?? THINGS[kind]);
  const was = facts.map((spec) => spec.sides);
  for (const spec of facts) spec.sides = /** @type {4} */ (sides);
  try {
    run();
  } finally {
    facts.forEach((spec, i) => { spec.sides = was[i]; });
  }
}

test('a point goes round with its lot and back, and a heading with it', () => {
  for (const face of FACES) {
    const turned = turnPoint([0.5, 2.25], 3, 4, face);
    assert.deepEqual(unturnPoint(turned, 3, 4, face), [0.5, 2.25]);
    const [w, h] = face % 2 ? [4, 3] : [3, 4];
    assert.ok(turned[0] >= 0 && turned[0] <= w && turned[1] >= 0 && turned[1] <= h);
    // Ahead of what looks south is down the map: a quarter turn takes it to where the face says.
    const way = turnHeading(0.25, face);
    assert.deepEqual([Math.round(Math.cos(way * 2 * Math.PI)) + 0, Math.round(Math.sin(way * 2 * Math.PI)) + 0], AHEAD[face]);
  }
  for (const kind of RIDE_KINDS) {
    for (const face of FACES) {
      const spec = specOf({ kind, face });
      for (const [x, y] of [...spec.line, spec.door, spec.exit]) assert.ok(x >= 0 && x <= spec.w && y >= 0 && y <= spec.h, `${kind} ${face}`);
    }
  }
});

test('without pictures nothing turns by itself, and what is asked for does', () => {
  // No pictures of the other sides: what `sides` says of a kind.
  withPictures(['carousel', 'icecream'], () => {
    assert.deepEqual([...facesOf('carousel')], [0]);
    assert.deepEqual([...facesOf('icecream')], [0]);
  }, 0);
  withPictures(['carousel'], () => assert.deepEqual([...facesOf('carousel')], [0, 1, 3, 2]));
  assert.ok(!turns('elephant') && !turns('coaster') && !turns('tree'));
  const park = free();
  const answer = park.ask({ do: 'ride', kind: 'carousel', x: 30, y: 50, face: 1 }, 0);
  assert.ok(answer.ok);
  assert.deepEqual([answer.lot.w, answer.lot.h, answer.lot.face], [4, 3, 1]);
  const tree = park.ask({ do: 'thing', kind: 'tree', x: 36, y: 50, face: 2 }, 0);
  assert.ok(tree.ok && tree.lot.face === undefined);
});

/** The tiles just outside the lot, on the side that it looks to. */
function inFront({ x, y, w, h }, face) {
  if (face === 0) return Array.from({ length: w }, (_, i) => (y + h) * N + x + i);
  if (face === 2) return Array.from({ length: w }, (_, i) => (y - 1) * N + x + i);
  const column = face === 1 ? x + w : x - 1;
  return Array.from({ length: h }, (_, j) => (y + j) * N + column);
}

test('every ride and stall goes down looking each way, with its path on that side', () => {
  for (const kind of [...RIDE_KINDS, ...STALLS]) {
    for (const face of FACES) {
      const park = free();
      const what = RIDES[kind] ? 'ride' : 'thing';
      // A quay wants water behind it: a little to the west there is room for a lake on every side.
      const [px, py] = RIDES[kind]?.boats ? [23, 49] : [29, 49];
      if (RIDES[kind]?.boats) waterBehind(park, kind, [px, py], face);
      const answer = park.ask(/** @type {any} */ ({ do: what, kind, x: px, y: py, face }), 0);
      assert.ok(answer.ok, `${kind} ${face}`);
      const made = stay(park, answer.made[0]);
      assert.equal(made.face ?? 0, face);
      assert.deepEqual(answer.lot, lotOf(made));
      const { x, y, w, h } = answer.lot;
      const taken = RIDES[kind] ? rideTiles(made).lot : thingTiles(made);
      assert.equal(taken.length, w * h);
      assert.ok(taken.every((tile) => tile % N >= x && tile % N < x + w && xyOf(tile)[1] >= y && xyOf(tile)[1] < y + h));
      if (RIDES[kind]) {
        const front = inFront(answer.lot, face);
        assert.ok(front.every((tile) => park.state.paths.has(tile) || park.world.road[tile]), `${kind} ${face}: the row in front is path`);
        assert.ok(front.includes(made.gate) && front.includes(made.out) && made.gate !== made.out);
      } else {
        assert.equal(made.front, made.tile + AHEAD[face][0] + AHEAD[face][1] * N);
        assert.ok(park.state.paths.has(made.gate) && !taken.includes(made.gate));
      }
    }
  }
});

test('turned four times where it stands, everything is back tile for tile, the path too', () => {
  // A quay has its back to the water and cannot turn where it stands: see below.
  for (const kind of [...RIDE_KINDS, ...STALLS].filter((one) => !RIDES[one]?.boats)) {
    for (const [x, y] of roomy(kind)) {
      for (const at of [0, 300]) {
        const park = free();
        const first = park.ask(/** @type {any} */ ({ do: RIDES[kind] ? 'ride' : 'thing', kind, x, y }), at);
        assert.ok(first.ok);
        let { made: [id] } = first;
        const was = { lot: lotOf(stay(park, id)), paths: paths(park) };
        const from = stay(park, id).face ?? 0;
        for (let turn = 1; turn <= 4; turn++) {
          const face = /** @type {0|1|2|3} */ ((from + turn) % 4);
          const [px, py] = turnOnSpot(stay(park, id), face);
          const answer = park.ask({ do: 'move', id, x: px, y: py, face }, at);
          assert.ok(answer.ok, `${kind} at ${x},${y}, turn ${turn}`);
          assert.equal(answer.lot.face ?? 0, face, `${kind} at ${x},${y}, turn ${turn}`);
          [id] = answer.made;
        }
        assert.deepEqual(lotOf(stay(park, id)), was.lot, `${kind} at ${x},${y}`);
        assert.deepEqual(paths(park), was.paths, `${kind} at ${x},${y}: the path`);
      }
    }
  }
});

test('a quay that would turn away from its water stays as it is', () => {
  for (const kind of RIDE_KINDS.filter((one) => RIDES[one].boats)) {
    const park = free();
    waterBehind(park, kind, [23, 49], 0);
    const { made: [id] } = /** @type {any} */ (park.ask({ do: 'ride', kind, x: 23, y: 49, face: 0 }, 0));
    const before = packPark(park.state);
    const [x, y] = turnOnSpot(stay(park, id), 2);
    assert.equal(park.ask({ do: 'move', id, x, y, face: 2 }, 0).ok, false, kind);
    assert.equal(packPark(park.state), before);
  }
});

test('a turn with no room shifts two tiles at the most, or is refused and changes nothing', () => {
  const park = free();
  const { made: [id] } = /** @type {any} */ (park.ask({ do: 'ride', kind: 'carousel', x: 29, y: 49 }, 0));
  // Trees all round, but for what it takes itself.
  for (let v = 40; v < 60; v++) for (let u = 20; u < 40; u++) park.ask({ do: 'thing', kind: 'tree', x: u + 0.5, y: v + 0.5 }, 0);
  const before = packPark(park.state);
  const was = lotOf(stay(park, id));
  const [x, y] = turnOnSpot(stay(park, id), 1);
  const answer = park.ask({ do: 'move', id, x, y, face: 1 }, 0);
  if (answer.ok) assert.ok(Math.abs(answer.lot.x - was.x) <= 3 && Math.abs(answer.lot.y - was.y) <= 3);
  else assert.equal(packPark(park.state), before);
});

test('left to itself the park puts a stall to the path, with its counter in sight when that is as good', () => {
  withPictures(STALLS, () => {
    const seen = new Set();
    // Beside the avenue, which runs north and south from the gate.
    for (let y = 44; y < 56; y++) {
      for (const x of [29.5, 35.5]) {
        const park = free();
        const answer = park.ask({ do: 'thing', kind: 'icecream', x, y }, 0);
        assert.ok(answer.ok);
        const made = stay(park, answer.made[0]);
        const front = made.front;
        const ahead = front + AHEAD[made.face ?? 0][0] + AHEAD[made.face ?? 0][1] * N;
        assert.ok(made.gate === ahead || Math.abs(made.gate - front) === 1 || Math.abs(made.gate - front) === N, `${x},${y}`);
        assert.ok(answer.ways.length <= 1, `${x},${y}: ${answer.ways.length} new path tiles`);
        seen.add(made.face ?? 0);
      }
    }
    assert.ok(seen.has(1) || seen.has(3), `faces ${[...seen]}`);
  });
});

test('what looks another way is saved by itself, and a version that does not know it keeps it', () => {
  const park = createPark(richState());
  assert.ok(park.ask({ do: 'ride', kind: 'carousel', x: 28, y: 52, face: 1 }, 0).ok);
  assert.ok(park.ask({ do: 'ride', kind: 'teacups', x: 24, y: 58, face: 3 }, 0).ok);
  assert.ok(park.ask({ do: 'thing', kind: 'icecream', x: 36, y: 46, face: 2 }, 0).ok);
  assert.ok(park.ask({ do: 'thing', kind: 'tree', x: 36, y: 50 }, 0).ok);
  const text = packPark(park.state);
  const data = JSON.parse(text);
  assert.ok(data.FR.includes('carousel') && data.FT.includes('icecream') && !data.R.includes(',d'));
  const back = readPark(text);
  assert.equal(packPark(back), text);
  assert.deepEqual(createPark(back).dayInput(), park.dayInput());

  // The version before turning sees none of them, may build there, and writes the keys back as they were.
  const { F, FR, FT, ...seen } = data;
  const before = createPark(readPark(JSON.stringify(seen)));
  assert.ok(before.ask({ do: 'ride', kind: 'carousel', x: 28, y: 52 }, 0).ok);
  const written = JSON.stringify({ ...JSON.parse(packPark(before.state)), F, FR, FT });
  const after = readPark(written);
  assert.ok(after, 'never the whole park');
  const rides = after.rides.map((ride) => ride.kind).filter((kind) => !RIDES[kind].giant).sort();
  assert.deepEqual(rides, ['carousel', 'teacups'], 'what was built since has its place');
  assert.ok(after.kept.some((entry) => entry.includes('carousel')), 'and what found no place waits');
  const ids = [...after.rides, ...after.things].map((other) => other.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(readPark(packPark(after)));
});

test('the bits of path that grew for something go with it, what the child drew stays', () => {
  const park = free();
  const before = paths(park);
  const { made: [id], ways } = /** @type {any} */ (park.ask({ do: 'ride', kind: 'carousel', x: 26, y: 49 }, 0));
  assert.ok(ways.length > 0);
  assert.ok(park.ask({ do: 'remove', id }, 0).ok);
  assert.deepEqual(paths(park), before);
  // Put there in the morning and taken away later: somebody may be on the way back, so it waits for the night.
  const again = /** @type {any} */ (park.ask({ do: 'ride', kind: 'carousel', x: 26, y: 49 }, 0));
  assert.ok(park.ask({ do: 'remove', id: again.made[0] }, 400).ok);
  assert.ok(paths(park).length > before.length);
  park.morning('plain');
  assert.deepEqual(paths(park), before);
});

test('the lines of two rides never come closer than two who stand one behind the other', () => {
  const park = free();
  // It looks north, so the narrow end of its yard is at the left.
  const first = park.ask({ do: 'ride', kind: 'giraffe-slide', x: 32, y: 50, face: 2 }, 0);
  assert.ok(first.ok);
  const { x, y, w } = first.lot;
  let beside = 0;
  for (const face of FACES) {
    // A finger that means the lot right of it or left of it, and a little above and below.
    const size = specOf({ kind: 'teacups', face });
    for (const px of [x + w + size.w / 2, x - size.w / 2]) {
      for (let dy = -2; dy <= 2; dy++) {
        if (!park.ask({ do: 'ride', kind: 'teacups', x: px, y: y + size.h / 2 + dy, face }, 0).ok) continue;
        const [one, other] = liveRides(park.state).slice(-2).map(lineOf);
        const least = Math.hypot(Math.max(0, one.x0 - other.x1, other.x0 - one.x1), Math.max(0, one.y0 - other.y1, other.y0 - one.y1));
        assert.ok(least >= 0.375, `teacups that look ${face} at ${px}, ${dy}: ${least.toFixed(3)} apart`);
        if (least < 1) beside++;
        park.undo();
      }
    }
  }
  assert.ok(beside > 0, 'the two did come to stand side by side');
});

test('a stall never comes in by the way in or out of a ride, whichever is put down first', () => {
  const park = free();
  const made = park.ask({ do: 'ride', kind: 'teacups', x: 38, y: 50, face: 1 }, 0);
  assert.ok(made.ok);
  const ride = park.state.rides.find((one) => one.id === made.made[0]);
  // The teacups look east, so their way in is at the upper end. A stall two tiles above it would have it straight ahead.
  const [gx, gy] = xyOf(ride.gate);
  const asked = park.ask({ do: 'thing', kind: 'chips', x: gx + 0.5, y: gy - 1, face: 0 }, 0);
  assert.ok(asked.ok);
  const stall = park.state.things.find((one) => one.id === asked.made[0]);
  assert.ok(![ride.gate, ride.out].includes(stall.gate), `the stall comes in at ${xyOf(stall.gate)}`);
  // And the other way round: the ride does not put a door where the stall comes in.
  const other = free();
  assert.ok(other.ask({ do: 'path', tiles: [ride.gate] }, 0).ok);
  assert.ok(other.ask({ do: 'thing', kind: 'chips', x: gx + 0.5, y: gy - 1, face: 0 }, 0).ok);
  const taken = other.state.things[0].gate;
  assert.ok(other.ask({ do: 'ride', kind: 'teacups', x: 38, y: 50, face: 1 }, 0).ok);
  const late = other.state.rides[0];
  assert.ok(![late.gate, late.out].includes(taken), `the ride has a door at ${xyOf(taken)}`);
});
