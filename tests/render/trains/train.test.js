import assert from 'node:assert/strict';
import test from 'node:test';

import { loadModels } from '../../../tools/bake/models.mjs';
import { bakedShape } from '../../../tools/ride-sheet/baked.mjs';
import { cubes, gap, surfaceOf } from '../../../tools/ride-sheet/measure.mjs';
import { put } from '../../../tools/ride-sheet/scene.mjs';
import { AFTER, SAMPLES, readTrain, timetable, trainAt } from '../../../src/core/train/index.js';
import { addGates, shutAt } from '../../../src/render/trains/air.js';
import { TRAIN } from '../../../src/render/trains/numbers.js';
import { addTrain, createPartList, crossingTimes, seatOf } from '../../../src/render/trains/parts.js';
import { createKinds } from '../../../src/render/themes/kinds.js';
import { createWorn } from '../../../src/render/themes/worn.js';
import { gatesOf, layRails } from '../../../src/render/trains/track.js';
import { createTris } from '../../../src/render/trains/tris.js';
import { RAIL } from '../../../src/render/trains/way.js';
import { partOnly } from '../../helpers/part.mjs';

const models = await loadModels();
/** `npm run quick` looks at fewer places of the loop, and at one look of each rider against the basket. */
const PART = partOnly(import.meta.url);
const ANIMALS = ['rabbit', 'duck', 'hedgehog', 'mouse', 'mole', 'penguin'];
const RAILWAYS = Object.entries(SAMPLES).map(([name, sample]) => {
  const rails = readTrain(sample.train, new Set(sample.paths));
  const day = timetable(rails, 0, 1200);
  return { name, rails, day, times: crossingTimes(rails, day) };
});

/** The parts of a train at tick t, copied, in tiles of the park. */
function partsAt({ rails, day }, t) {
  const list = createPartList();
  const units = [0, 0, 0, 0];
  const at = trainAt(rails, day, t, {});
  list.start(0, 0);
  addTrain(list, rails, at, 1.3, -1, false, units);
  return { at, units, parts: list.list.slice(0, list.count).map((part) => ({ ...part })) };
}

/** Ticks all round: a hundred and more places of a whole loop or way there and back. */
const ticks = Array.from({ length: 160 }, (_, i) => 3 + i * 0.73);

/** How far [x, y] lies from the middle of the line. */
function offLine(line, x, y) {
  let best = Infinity;
  for (let k = 0; k < line.n; k++) {
    const [ax, ay] = [line.x[k], line.y[k]];
    const [dx, dy] = [line.x[k + 1] - ax, line.y[k + 1] - ay];
    const f = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(x - ax - dx * f, y - ay - dy * f));
  }
  return best;
}

test('every wheel is on its rail, in every bend and on every piece of a loop', () => {
  for (const railway of RAILWAYS) {
    let worst = 0;
    for (const t of ticks) {
      for (const part of partsAt(railway, t).parts.filter((p) => p.model.startsWith('train-axle'))) {
        const a = part.turn * Math.PI * 2;
        for (const side of [1, -1]) {
          const [x, y] = [part.x + Math.cos(a) * TRAIN.gauge * side, part.y - Math.sin(a) * TRAIN.gauge * side];
          worst = Math.max(worst, Math.abs(offLine(railway.rails.line, x, y) - TRAIN.gauge));
        }
        const r = part.model === 'train-axle-big' ? TRAIN.wheel.big : TRAIN.wheel.small;
        assert.ok(Math.abs(part.height - r - RAIL) < 1e-9, 'a wheel stands on the top of the rail');
      }
    }
    assert.ok(worst < 0.012, `${railway.name}: a wheel is ${worst.toFixed(3)} beside its rail`);
  }
});

test('nothing of the train jumps: in a sixtieth of a second no part goes further than the train', () => {
  const step = 1.7 / 60;
  for (const railway of RAILWAYS) {
    for (const t of ticks) {
      const [one, two] = [partsAt(railway, t), partsAt(railway, t + step)];
      const gone = Math.abs(two.at.far - one.at.far);
      for (const [i, part] of one.parts.entries()) {
        const next = two.parts[i];
        const moved = Math.hypot(next.x - part.x, next.y - part.y);
        // The pins and rods go round as well: up to 1 + pin / wheel times as far as the train.
        assert.ok(moved < gone * 1.6 + 0.012, `${railway.name} at ${t}: ${part.model} jumps ${moved.toFixed(3)} while the train goes ${gone.toFixed(3)}`);
        const turned = Math.abs(((next.turn - part.turn + 1.5) % 1) - 0.5);
        assert.ok(turned < 0.03, `${railway.name} at ${t}: ${part.model} snaps round by ${turned.toFixed(3)}`);
      }
    }
  }
});

const shapeAt = (part, size) => put(bakedShape(models.get(part.model), part.frame, size), part.x, part.height, part.y, part.turn, part.pitch, part.roll);

test('the units never touch each other, also in the tightest bend', () => {
  for (const railway of RAILWAYS) {
    for (const t of ticks.filter((_, i) => i % (PART ? 16 : 4) === 0)) {
      const { parts, units } = partsAt(railway, t);
      // Above the couplings, which reach the unit before on purpose.
      const bodies = units.map((i) => surfaceOf(shapeAt(parts[i], 1)).filter((_, k, all) => all[k - (k % 3) + 1] > RAIL + 0.24));
      for (let n = 0; n < 3; n++) {
        const far = gap(bodies[n + 1], cubes(bodies[n]));
        assert.ok(far > 0.008, `${railway.name} at ${t}: unit ${n + 1} is ${far.toFixed(3)} from unit ${n}`);
      }
    }
  }
});

test('each rider sits in their own basket, wherever the train is', () => {
  const seat = [0, 0, 0, 0, 0];
  for (const railway of RAILWAYS) {
    for (let i = 0; i < 334; i++) {
      const { at, units, parts } = partsAt(railway, i * 3.58);
      for (let n = 0; n < 12; n++) {
        seatOf(railway.rails, at.head, n, seat);
        const basket = parts[units[seat[4]]];
        assert.equal(seat[4], 1 + (n >> 2));
        assert.ok(Math.hypot(seat[0] - basket.x, seat[1] - basket.y) < 0.34, `seat ${n} has left its basket`);
      }
    }
  }
});

test('twelve riders touch neither each other nor their basket', () => {
  const basket = cubes(surfaceOf(models.get('train-basket').shapes.c0()));
  const bodies = ANIMALS.map((animal) => [0, 1, 2].map((look) => surfaceOf(models.get(`train-${animal}`).shapes[look]())));
  const shifted = (points, x, y, z) => points.map((v, i) => v + [x, y, z][i % 3]);
  const railway = RAILWAYS[0];
  const { at, parts, units } = partsAt(railway, 1);
  const first = parts[units[1]];
  const seats = [0, 1, 2, 3].map((n) => {
    const [x, y] = seatOf(railway.rails, at.head, n, [0, 0, 0, 0, 0]);
    // Back into the basket's own measures.
    const a = first.turn * Math.PI * 2;
    return [(x - first.x) * Math.cos(a) - (y - first.y) * Math.sin(a), (x - first.x) * Math.sin(a) + (y - first.y) * Math.cos(a)];
  });
  for (const [x, z] of seats) {
    for (const looks of bodies) {
      for (const points of PART ? looks.slice(0, 1) : looks) {
        const placed = shifted(points, x, TRAIN.basket.bench, z).filter((_, i, all) => all[i - (i % 3) + 1] > TRAIN.basket.bench + 0.03);
        assert.ok(gap(placed, basket) > 0.008, `somebody at ${x.toFixed(2)}, ${z.toFixed(2)} is in the basket`);
      }
    }
  }
  for (let i = 0; i < 4; i++) {
    for (let j = i + 1; j < 4; j++) {
      for (const a of bodies) {
        const near = cubes(shifted(a[0], seats[i][0], 0, seats[i][1]));
        for (const b of bodies) assert.ok(gap(shifted(b[0], seats[j][0], 0, seats[j][1]), near) > 0.008, `seats ${i} and ${j} touch`);
      }
    }
  }
});

test('a feast hangs its lights on every unit, where they go along and stand before nobody', () => {
  let drawn = [];
  const painter = /** @type {any} */ ({ facts: () => null, headOf: () => null, id: () => 1, live: (x, y, how, paint, list) => (drawn = [...list]) });
  const worn = createWorn(painter, { kinds: createKinds(), dry: () => true });
  for (const railway of RAILWAYS) {
    for (const t of [3, 17.3, 40.1]) {
      const { parts, units } = partsAt(railway, t);
      worn.live(1, 0, 0, 0, 200, parts, parts.length);
      const hung = drawn.slice(parts.length);
      for (const [n, unit] of units.entries()) {
        const lights = hung.filter((piece) => piece.on === unit);
        assert.ok(lights.length >= 5, `unit ${n} of ${railway.name} carries ${lights.length}`);
        if (!n) continue;
        const { x, y, turn } = parts[unit];
        const [dx, dy] = [Math.sin(turn * Math.PI * 2), Math.cos(turn * Math.PI * 2)];
        // At the sides of the cloth, further out than any rider sits.
        for (const light of lights) {
          const across = Math.abs((light.x - x) * dy - (light.y - y) * dx);
          assert.ok(across > 0.39, `a light ${across.toFixed(2)} from the middle of basket ${n}`);
        }
      }
      assert.equal(hung.filter((piece) => piece.model.endsWith('-top')).length, 1, 'one star, on the kettle');
    }
  }
});

test('the arms are down whenever the train is on the crossing', () => {
  const railway = RAILWAYS.find((r) => r.rails.crossings.length);
  const list = createPartList();
  for (const [i, times] of railway.times.entries()) {
    assert.ok(times.length > 0);
    for (const [enter, leave] of times) {
      for (let t = enter - 2; t <= leave; t += 0.25) assert.equal(shutAt(times, t), 1, `crossing ${i} is open at ${t}`);
      assert.equal(shutAt(times, leave + 0.9), 1, `crossing ${i} opens just behind the last basket`);
      assert.equal(shutAt(times, leave + AFTER), 0, `crossing ${i} is not open when somebody may step on it`);
      assert.equal(shutAt(times, enter - 5), 0);
    }
  }
  const gates = gatesOf(railway.rails);
  assert.equal(gates.length, 4 * railway.rails.crossings.length);
  list.start(0, 0);
  addGates(list, gates, railway.times, railway.times[0][0][0], 0, true);
  assert.ok(list.list.slice(0, list.count).some((part) => part.model === 'train-arm' && part.pitch === 0));
});

const trianglesOf = (object) => {
  let n = 0;
  object.traverse((o) => {
    if (o.isMesh) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
  });
  return n;
};

test('a train with twelve riders keeps within its triangles', () => {
  const { parts } = partsAt(RAILWAYS[0], 1);
  for (const [size, limit] of [[1, 4500], [0, 9000]]) {
    const train = parts.reduce((sum, part) => sum + trianglesOf(bakedShape(models.get(part.model), part.frame, size)), 0);
    const riders = Math.max(...ANIMALS.map((animal) => trianglesOf(bakedShape(models.get(`train-${animal}`), '0', size))));
    assert.ok(train + 12 * riders <= limit, `${train} and twelve riders of ${riders} at size ${size}`);
  }
});

test('far out a train with twelve riders is at most 600 triangles, in the blocks that are drawn', () => {
  const { parts } = partsAt(RAILWAYS[0], 1);
  /** The painter draws whole blocks of 32 (src/render/gl/shapes.js). */
  const drawn = (model, frame) => Math.ceil(trianglesOf(bakedShape(models.get(model), frame, 2)) / 32) * 32;
  // everything says what stands in for it far out, or that it is not seen there
  assert.ok(parts.every((part) => part.far !== undefined));
  const train = parts.filter((part) => part.far).reduce((sum, part) => sum + drawn(part.far, part.frame), 0);
  const riders = Math.max(...ANIMALS.flatMap((animal) => ['0', '1', '2'].map((look) => drawn(`train-${animal}-far`, look))));
  assert.ok(train + 12 * riders <= 600, `${train} and twelve riders of ${riders}`);
});

test('the rails of a tile take at most 64 triangles, and lie in less than 2 MB', () => {
  for (const { name, rails } of RAILWAYS) {
    const ground = new Uint8Array(4096).fill(1);
    const bare = { ...rails, stops: [] };
    const tris = layRails([bare], ground, createTris());
    assert.ok(tris.count / rails.tiles.length <= 64, `${name}: ${(tris.count / rails.tiles.length).toFixed(0)} a tile`);
  }
  const all = layRails(RAILWAYS.map((r) => r.rails), null, createTris());
  // Three trains on about 90 tiles; an island has room for about 220.
  const tiles = RAILWAYS.reduce((n, r) => n + r.rails.tiles.length, 0);
  assert.ok((all.data().byteLength / tiles) * 220 < 2 * 1024 * 1024, `${all.data().byteLength} bytes for ${tiles} tiles`);
});
