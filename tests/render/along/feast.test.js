// The feasts in the ride: the strings as one mesh, the room of a way in which nothing of a feast may be, the ghosts,
// and what Pip wears, which goes through nothing of him. A ride in a dressed park is in tools/ride-room.mjs too.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { planDay } from '../../../src/core/day/index.js';
import { ghostMesh, hauntsOf } from '../../../src/render/along/feast-ghosts.js';
import { HAT, LANTERN, set } from '../../../src/render/along/feast-pip.js';
import { createRoom } from '../../../src/render/along/feast-room.js';
import { createMesh, stringsOf } from '../../../src/render/along/feast-strings.js';
import { boxesOf, createFigure, PIECES } from '../../../src/render/along/figure.js';
import { moment } from '../../../src/render/along/pip.js';
import { SEATS } from '../../../src/render/along/seat.js';
import { readShape } from '../../../src/render/gl/shapes.js';
import { THEMES } from '../../../src/shared/themes/index.js';
import { FILLS, makePark } from '../../../tools/coaster/parks.mjs';
import { createScenery } from '../../../tools/ride-room/park.mjs';

/** The points of a shape at its finest: [x, height, ahead, part]. */
function pointsOf(set_, model, name) {
  const file = readShape(new Uint8Array(readFileSync(`art/baked/${set_}/${model}.shape.bin`)));
  const entry = file.head.shapes[name];
  const [at, count] = entry.lods[0];
  const view = new DataView(file.data.buffer, file.data.byteOffset + at, count * 12);
  const points = Array.from({ length: count }, (_, i) => [
    ...[0, 2, 4].map((k) => view.getInt16(i * 12 + k, true) / 2000), view.getUint8(i * 12 + 6)]);
  return { points, entry: { ...entry, data: file.data } };
}

const apply = (m, [x, h, y]) => [0, 1, 2].map((r) => m[r * 4] * x + m[r * 4 + 1] * h + m[r * 4 + 2] * y + m[r * 4 + 3]);

/** How wide a hat is at each height of its own, in bands. */
function profileOf(points, band = 0.02) {
  const wide = new Map();
  for (const [x, h, y] of points) {
    const k = Math.floor(h / band);
    wide.set(k, Math.max(wide.get(k) ?? 0, Math.hypot(x, y)));
  }
  return (h) => wide.get(Math.floor(h / band)) ?? 0;
}

const HATTED = Object.keys(THEMES).filter((name) => THEMES[name].wear === 'hat');
const pip = pointsOf('pip', 'pip', 'friend');
const figure = createFigure(boxesOf(pip.entry));
/** A car at the start of the island that looks south: Pip on his seat. */
const AT_SEAT = [1, 0, 0, SEATS.pip, 0, 1, 0, SEATS.up, 0, 0, 1, SEATS.ahead];
const CAR = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];

/** Every way he may hold his head and ears. */
const POSES = [0, 0.5, 1].flatMap((ears) => [0, 0.6, 1].flatMap((out) => [-0.3, 0, 0.4].flatMap((nod) =>
  [-0.4, 0.4].map((tilt) => Object.assign(moment(), { ears, out, nod, tilt, turn: 0.5 })))));

test("Pip's hat goes through neither ear, however he holds them", () => {
  assert.ok(HATTED.length >= 2);
  const matrix = new Float32Array(PIECES * 12);
  const hat = new Float32Array(12);
  for (const theme of HATTED) {
    const shape = pointsOf(`theme-${theme}`, `${theme}-pip`, 'e').points;
    const wide = profileOf(shape);
    let seconds = 0;
    for (const now of POSES) {
      figure.pose(now, AT_SEAT, (seconds += 0.37), matrix);
      set(matrix.subarray(12, 24), HAT, hat);
      for (const [x, h, y, part] of pip.points) {
        if (part !== 2 && part !== 3) continue;
        const p = apply(matrix.subarray(part * 12, part * 12 + 12), [x, h, y]);
        // Back into the numbers of the hat: turned back is rows for columns, and as large again.
        const from = [p[0] - hat[3], p[1] - hat[7], p[2] - hat[11]];
        const large = [HAT.size, HAT.size * HAT.tall, HAT.size];
        const own = [0, 1, 2].map((c) => (from[0] * hat[c] + from[1] * hat[4 + c] + from[2] * hat[8 + c]) / large[c] ** 2);
        const inside = own[1] > 0 && Math.hypot(own[0], own[2]) < wide(own[1]) - 0.008;
        assert.ok(!inside, `${theme}: an ear at ${own.map((v) => v.toFixed(3))} with ears ${now.ears} out ${now.out} nod ${now.nod}`);
      }
    }
  }
});

test('the lantern on the nose of the car touches no part of Pip', () => {
  const lantern = new Float32Array(12);
  set(CAR, LANTERN, lantern);
  const theme = Object.keys(THEMES).find((name) => THEMES[name].wear === 'lantern');
  const shape = pointsOf(`theme-${theme}`, `${theme}-pip`, 'e').points.map((p) => apply(lantern, p));
  const middle = [0, 1, 2].map((k) => (Math.min(...shape.map((p) => p[k])) + Math.max(...shape.map((p) => p[k]))) / 2);
  const reach = Math.max(...shape.map((p) => Math.hypot(p[0] - middle[0], p[2] - middle[2])));
  const matrix = new Float32Array(PIECES * 12);
  let seconds = 0;
  for (const now of POSES) {
    figure.pose(now, AT_SEAT, (seconds += 0.37), matrix);
    for (const [x, h, y, part] of pip.points) {
      if (part > 5) continue;
      const p = apply(matrix.subarray(part * 12, part * 12 + 12), [x, h, y]);
      const far = Math.hypot(p[0] - middle[0], p[1] - middle[1], p[2] - middle[2]);
      assert.ok(far > reach + 0.02, `part ${part} is ${far.toFixed(3)} from the middle of the lantern`);
    }
  }
});

test('a string is cut at its hooks, and its mesh is whole quads of triangles', () => {
  // Two spans that hang through between hooks at 1, 1 and 1.
  const places = Array.from({ length: 21 }, (_, i) => [i * 0.11, 1 - 0.07 * Math.sin(((i % 10) / 10) * Math.PI), 0]);
  const strings = stringsOf([...places, [9, 1, 0], [9.11, 1, 0]]);
  assert.equal(strings.length, 3);
  assert.deepEqual(strings[0].at(-1), strings[1][0]);
  assert.equal(strings[0].at(-1)[1], 1);
  const mesh = createMesh();
  for (const string of strings) mesh.rod(string, 0.02, [1, 0, 0]);
  mesh.light([0, 1, 0], 0.035, [1, 1, 0]);
  assert.equal(mesh.data.length % (6 * 12), 0);
});

test('the room of a way keeps ghosts and strings out of it', () => {
  const room = createRoom();
  for (let x = 0; x <= 20; x += 0.1) room.box(x, 1.8, 10, 0.4, 0.6, 0.6);
  assert.ok(room.crosses([5, 1.8, 8], [5, 1.8, 12]));
  assert.ok(!room.crosses([5, 3.5, 8], [5, 3.5, 12]));
  const places = Array.from({ length: 30 }, (_, i) => [i % 10 * 2, 0, i < 10 ? 10 : 20 + (i / 10 | 0) * 6]);
  const haunts = hauntsOf(places, room);
  assert.ok(haunts.length > 3 && haunts.every((one) => Math.abs(one.y - 10) > 1));
  for (const seconds of [0, 3, 11]) {
    const data = ghostMesh(haunts, seconds);
    assert.equal(data.length % (6 * 12), 0);
    for (let i = 0; i < data.length; i += 12) assert.ok(!room.meets(data[i], data[i + 1], data[i + 2]), 'a ghost in the way');
  }
});

test('a dressed park has its strings as one mesh in the ride, and no piece of them on its own', async () => {
  const full = FILLS.find((fill) => fill.name === 'full');
  for (const theme of Object.keys(THEMES)) {
    const park = makePark(1, full.rides, full.things);
    assert.ok(park.ask({ do: 'theme', theme }, 0).ok);
    const maker = planDay(park.dayInput());
    while (!maker.step());
    const scenery = await createScenery(park, maker.result(), true);
    let last;
    for (let i = 0; i < 40; i++) last = await scenery.at(300, i / 30);
    const pieces = [...last.still, ...last.moving].map((thing) => thing.model).filter((model) => model.startsWith(`${theme}-`));
    assert.ok(pieces.length > 100, `${theme}: ${pieces.length} pieces`);
    assert.deepEqual(pieces.filter((model) => /-(cord|light\d)$/.test(model) && !/-pip$/.test(model)).slice(0, 3), [], theme);
    const { triangles } = scenery.feast;
    assert.ok(triangles > 5000 && triangles < 30000, `${theme}: ${triangles} triangles of strings`);
    scenery.dispose();
  }
});
