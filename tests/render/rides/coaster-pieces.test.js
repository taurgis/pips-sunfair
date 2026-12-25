/**
 * The train through the pieces (docs/loops.md): it and everybody in it pass every gate, mast and post, and the rails of
 * every other stretch, without touching them, also hanging upside down; and over a path they stay above who walks there.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readTrack } from '../../../src/core/coaster/index.js';
import { CAR, GAUGE, RAIL_HALF, SPINE_HALF, SPINE_UNDER } from '../../../src/core/coaster/shape.js';
import { supportsOf } from '../../../src/core/coaster/supports.js';
import { makeField } from '../../../src/core/coaster/field.js';
import { siteOf } from '../../../src/core/coaster/site.js';
import { carAt, frontOf } from '../../../src/render/rides/coaster-cars.js';
import { poseOf } from '../../../src/render/gl/live-poses.js';
import { frameAt } from '../../../src/render/track/frame.js';
import { loadModels } from '../../../tools/bake/models.mjs';
import { takeApart } from '../../../tools/bake/triangles.mjs';
import { makePark } from '../../../tools/coaster/parks.mjs';
import { withSigns } from '../../../tools/coaster/signs.mjs';

/** The tallest that walks: a visitor with a balloon or an umbrella. */
const WALKER = 0.95;
/** Rails nearer along the track than this are the car's own, which it sits on; tiles. */
const OWN = 2.5;
/** A cell of the train's room, in tiles. */
const CELL = 0.03;
/** The underside of a car, under the rails' top. */
const FLOOR_AT = -0.08;

const models = await loadModels();

/** Points over every triangle of a mesh, one for every cell. */
function points(mesh, at = [0, 0, 0], out = new Map()) {
  for (let t = 0; t < mesh.flags.length; t++) {
    const p = mesh.position.subarray(t * 9, t * 9 + 9);
    const long = Math.max(...[[0, 3], [3, 6], [6, 0]].map(([a, b]) => Math.hypot(p[a] - p[b], p[a + 1] - p[b + 1], p[a + 2] - p[b + 2])));
    const n = Math.max(1, Math.ceil(long / CELL));
    for (let i = 0; i <= n; i++) {
      for (let j = 0; i + j <= n; j++) {
        const [a, b] = [i / n, j / n];
        const q = [0, 1, 2].map((k) => at[k] + a * p[k] + b * p[3 + k] + (1 - a - b) * p[6 + k]);
        out.set(q.map((v) => Math.round(v / CELL)).join(), q);
      }
    }
  }
  return out;
}

/** A car with its two riders, arms up, in the car's own measures. */
function carFull() {
  const out = new Map();
  for (const shape of Object.values(models.get('coaster-car').shapes)) points(takeApart(shape()), [0, 0, 0], out);
  for (const model of [...models.values()].filter((m) => m.set === 'visitors')) {
    for (const [name, shape] of Object.entries(model.shapes)) {
      if (!name.endsWith('.sit') && !name.endsWith('.up')) continue;
      const mesh = takeApart(shape());
      for (const aside of [-CAR.seat.aside, CAR.seat.aside]) points(mesh, [aside, CAR.seat.up, 0], out);
    }
  }
  // what of a rider hangs under the car's floor is inside the car and never seen
  for (const [key, [, h]] of out) if (h < FLOOR_AT) out.delete(key);
  return { cells: out, points: [...out.values()] };
}
const train = carFull();

/** Whether something of the train is within `half` of a place of the car's own measures. */
function inTrain(own, half) {
  const reach = Math.ceil(half / CELL);
  const [u, v, w] = own.map((value) => Math.round(value / CELL));
  for (let a = -reach; a <= reach; a++) {
    for (let b = -reach; b <= reach; b++) {
      for (let c = -reach; c <= reach; c++) {
        const at = train.cells.get(`${u + a},${v + b},${w + c}`);
        if (at && Math.hypot(at[0] - own[0], at[1] - own[1], at[2] - own[2]) < half) return true;
      }
    }
  }
  return false;
}

/** Every rod of the supports, as points along it with its half width: [x, height, y, half]. */
function rods(posts) {
  const out = [];
  const rod = (a, b, half) => {
    const n = Math.max(1, Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 0.02));
    for (let i = 0; i <= n; i++) out.push([...a.map((v, k) => v + (b[k] - v) * i / n), half]);
  };
  for (const post of posts) {
    if (post.kind === 'block') continue;
    const top = [post.x, post.top, post.y];
    const up = post.feet.map(([x, y]) => [x, post.top, y]);
    post.feet.forEach(([x, y], k) => rod([x, 0.07, y], post.kind === 'aframe' ? top : up[k], post.kind === 'mast' ? 0.075 : 0.042));
    if (post.kind === 'portal' || post.kind === 'gate') rod(up[0], up[1], 0.034);
    for (const { from, to } of post.arms ?? []) rod([from[0], from[2], from[1]], [to[0], to[2], to[1]], 0.026);
  }
  return out;
}

/** The rails and the spine of the whole track, a point every twentieth of a tile: [x, height, y, half, along]. */
function rails(track) {
  const out = [];
  for (let s = 0; s < track.length; s += 0.05) {
    const f = frameAt(track, s);
    for (const side of [-GAUGE, GAUGE]) out.push([...f.p.map((v, k) => v + f.right[k] * side), RAIL_HALF, s]);
    out.push([...f.p.map((v, k) => v - f.up[k] * SPINE_UNDER), SPINE_HALF, s]);
  }
  return out;
}

/** Where a car is, as a turn (rows) and a place: world = turn · own + place, both as [x, height, y]. */
function poseAt(track, k) {
  const [x, y, height, turn, pitch, roll] = carAt(track, 0, k, [], frontOf(track, k));
  const m = new Float32Array(12);
  poseOf(m, 0, { x, y, height, turn, pitch, roll });
  return m;
}

function passes(track, site) {
  const near = rods(supportsOf(track, makeField(site)));
  const laid = rails(track);
  const touched = new Set();
  let lowest = Infinity;
  // every car runs the same way round, so the first stands for all of them
  for (let step = 0; step <= 500; step++) {
    const k = step / 500;
    const m = poseAt(track, k);
    const [cx, ch, cy] = [m[3], m[7], m[11]];
    const at = frontOf(track, k);
    const apart = (s) => Math.min(Math.abs(s - at), track.length - Math.abs(s - at));
    for (const [x, h, y, half] of [...near, ...laid.filter((point) => apart(point[4]) > OWN)]) {
      const [dx, dh, dy] = [x - cx, h - ch, y - cy];
      if (dx * dx + dh * dh + dy * dy > 1.7) continue;
      const own = [0, 1, 2].map((a) => m[a] * dx + m[4 + a] * dh + m[8 + a] * dy);
      // every rod ends at the spine, right under a car: a hundredth of a tile there is no touch
      const where = () => `${[x, h, y].map((n) => n.toFixed(2)).join()} at ${k.toFixed(3)}, ${own.map((n) => n.toFixed(2)).join()} of a car`;
      if (inTrain(own, half - 0.01)) touched.add(where());
    }
    if (step % 4) continue;
    for (const [x, h, z] of train.points) {
      const height = m[4] * x + m[5] * h + m[6] * z + ch;
      if (height >= lowest) continue;
      if (site.walk(m[0] * x + m[1] * h + m[2] * z + cx, m[8] * x + m[9] * h + m[10] * z + cy)) lowest = height;
    }
  }
  return { touched: [...touched], lowest };
}

for (const [sign, kind] of Object.entries({ loop: 'loop', eee: 'corkscrew', snail: 'helix', zig: 'hops', peak: 'drop' })) {
  test(`${kind}: the train passes every post, and passes over who walks`, () => {
    const park = makePark(1, 0, 0);
    const line = withSigns(32, 46, 11, 7, [{ t: 0.5, kind: /** @type {any} */ (sign) }], { from: Math.PI * 0.75 });
    assert.ok(park.ask({ do: 'track', line }, 0).ok);
    const ride = park.state.rides.find((one) => one.track);
    const track = readTrack(ride.track);
    assert.deepEqual(track.pieces.map((one) => one.kind), [kind]);
    const { touched, lowest } = passes(track, siteOf({ state: { ...park.state, rides: [] }, world: park.world }));
    assert.deepEqual(touched.slice(0, 5), []);
    assert.ok(lowest > WALKER, `${lowest.toFixed(2)} over a path`);
  });
}

test('a corkscrew of three turns: nobody hanging in it touches anything', () => {
  const park = makePark(1, 0, 0);
  assert.ok(park.ask({ do: 'track', line: withSigns(32, 46, 13, 8, [{ t: 0.5, kind: 'eee', n: 3, r: 1.2 }], { from: Math.PI * 0.75 }) }, 0).ok);
  const track = readTrack(park.state.rides.find((one) => one.track).track);
  assert.deepEqual(track.pieces.map((one) => [one.kind, one.count]), [['corkscrew', 3]]);
  assert.deepEqual(passes(track, siteOf({ state: { ...park.state, rides: [] }, world: park.world })).touched.slice(0, 5), []);
});

test('a leaning looping and a sea serpent: nobody in them touches anything', () => {
  const seen = new Set();
  for (const from of [0.75, 1.25]) {
    const park = makePark(1, 0, 0);
    assert.ok(park.ask({ do: 'track', line: withSigns(30, 48, 10, 7, [], { from: Math.PI * from }) }, 0).ok);
    const ride = () => park.state.rides.find((one) => one.track);
    let hill = 1;
    for (let tap = 0; tap < 3; tap++) {
      assert.ok(park.ask({ do: 'hill', id: ride().id, hill, by: 0, next: true }, 0).ok);
      const track = readTrack(ride().track);
      const { kind } = track.pieces[0];
      hill = track.hills.findIndex((one) => one.piece !== undefined);
      if (kind !== 'lean' && kind !== 'serpent') continue;
      seen.add(kind);
      const { touched, lowest } = passes(track, siteOf({ state: { ...park.state, rides: [] }, world: park.world }));
      assert.deepEqual(touched.slice(0, 5), [], kind);
      assert.ok(lowest > WALKER, `${kind}: ${lowest.toFixed(2)} over a path`);
    }
  }
  assert.deepEqual([...seen].sort(), ['lean', 'serpent']);
});

test('an overbanked turn: nobody leaning over in it touches anything', () => {
  for (const [from, hill] of [[0.75, 1], [1.25, 2], [1.75, 2]]) {
    const park = makePark(1, 0, 0);
    assert.ok(park.ask({ do: 'track', line: withSigns(30, 48, 10, 7, [], { from: Math.PI * from }) }, 0).ok);
    const ride = () => park.state.rides.find((one) => one.track);
    let at = hill;
    let track;
    for (let tap = 0; tap < 12 && track?.pieces[0].kind !== 'overbank'; tap++) {
      assert.ok(park.ask({ do: 'hill', id: ride().id, hill: at, by: 0, next: true }, 0).ok, `${from} ${hill} ${tap} ${track?.pieces[0].kind}`);
      track = readTrack(ride().track);
      at = track.hills.findIndex((one) => one.piece !== undefined);
    }
    assert.equal(track.pieces[0].kind, 'overbank', `${from} ${hill}`);
    const { touched, lowest } = passes(track, siteOf({ state: { ...park.state, rides: [] }, world: park.world }));
    assert.deepEqual(touched.slice(0, 5), [], `${from} ${hill}`);
    assert.ok(lowest > WALKER, `${lowest.toFixed(2)} over a path`);
  }
});

test('the floor of a tunnel lies over the ground: at the same height the two flicker', async () => {
  const { mounds } = await import('../../../src/render/track/tunnel.js');
  const { LAND_COLOURS } = await import('../../../src/render/gl/land-colours.js');
  const park = makePark(1, 0, 0);
  assert.ok(park.ask({ do: 'track', line: withSigns(30, 48, 10, 7, [], { from: Math.PI * 0.75 }) }, 0).ok);
  const laid = readTrack(park.state.rides.find((one) => one.track).track);
  const track = { ...laid, pieces: [{ kind: 'tunnel', from: 40, to: 60 }] };
  const flat = [];
  const brush = {
    face: (...face) => {
      const [a, b, c, d] = face.slice(0, 4);
      if ([a, b, c, d].every((p) => p[1] < 0.01) && Math.hypot(c[0] - a[0], c[2] - a[2]) > 0.05 && Math.hypot(d[0] - b[0], d[2] - b[2]) > 0.05) {
        flat.push(face);
      }
    },
    rod: () => {},
  };
  mounds(brush, track, 0, track.n * track.step, { ...LAND_COLOURS });
  assert.equal(flat.length, 0);
});
