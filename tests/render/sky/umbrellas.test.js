/**
 * Umbrellas in the park of `#look` on a rainy day, at every tick of the shower, against the shapes of the model:
 * no shade goes through a shade, a handle, a head or a lamp, and everybody who brought one has one up.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { REACH, RIMS, SHADES } from '../../../art/models/things/umbrella.js';
import { lookPark } from '../../../src/app/look.js';
import { planDay } from '../../../src/core/day/index.js';
import { worldOf } from '../../../src/core/world/index.js';
import { standingWild } from '../../../src/core/park/wild.js';
import { createCrowd } from '../../../src/render/crowd/index.js';
import { pathsAt, yardsAt } from '../../../src/render/land/ground.js';
import { lampsAlong } from '../../../src/render/land/scenery.js';
import { createSky, showerOf } from '../../../src/render/sky/index.js';
import { ANIMALS } from '../../../src/shared/animals.js';
import { fakePainter } from '../park/fake.js';

/** The top of each animal, ears and all, and half the width of its head there. */
const HEAD = { rabbit: [0.71, 0.06], duck: [0.54, 0.12], penguin: [0.53, 0.12], mouse: [0.54, 0.12], mole: [0.44, 0.12], hedgehog: [0.53, 0.12] };
/** What the eye does not see: a little over a pixel of the park. */
const SLACK = 0.02;

// Everything looks south: the paths then run past enough lamps for the shades to meet.
const park = lookPark(0);
park.state.kind = 'rain';
const input = park.dayInput();
const plan = planDay(input).result();
const world = worldOf(park.state.island);
const painter = fakePainter();
const sky = createSky(/** @type {any} */ (painter));
const crowd = createCrowd(/** @type {any} */ (painter), sky);
crowd.show(plan);
const shower = /** @type {[number, number]} */ (showerOf(input));
const open = (tile) => park.state.open.includes(world.areas[world.area[tile]]?.name);
const lamps = lampsAlong(world, pathsAt(world, park.state, shower[0]), yardsAt(park.state, shower[0]), standingWild(world, park.state), park.state, open);

/** The frame of an umbrella as numbers: its shade above the ground and its handle. */
function shapeOf(put) {
  const [level, letter, quarter] = put.frame;
  const { wide, deep } = SHADES[letter];
  const rim = RIMS[level];
  const [x, z] = [[1, 0], [0, 1], [-1, 0], [0, -1]][quarter].map((v) => v * REACH);
  const path = [[x, 0, z], [x, rim * 0.7, z], [x * 0.4, rim * 0.92, z * 0.4], [0, rim, 0]];
  const rod = path.slice(1).flatMap((to, i) => Array.from({ length: 9 }, (_, k) => path[i].map((v, c) => v + ((to[c] - v) * k) / 8)))
    .map(([u, h, v]) => [put.x + u, put.height + h, put.y + v]);
  return { x: put.x, y: put.y, wide, low: put.height + rim, high: put.height + rim + deep, rod };
}

/** Is a point in the cup of a shade? */
const inside = (s, [x, h, y]) => {
  const r = Math.hypot(x - s.x, y - s.y) / (s.wide - SLACK);
  return r < 1 && h > s.low + SLACK && h < s.low + (s.high - s.low) * Math.sqrt(1 - r * r);
};

/** Everything of one moment of the shower. */
function frame(t) {
  painter.clear();
  sky.frame(plan, t, t / 1.7, true);
  crowd.put(t, () => null, sky.raining, true);
  sky.finish(lamps);
  const umbrellas = painter.puts.filter((put) => put.model === 'umbrella').map(shapeOf);
  const bodies = painter.puts.filter((put) => ANIMALS.includes(put.model)).map((put) => ({ ...put, head: HEAD[put.model] }));
  return { umbrellas, bodies };
}

test('there are umbrellas enough to meet, and lamps beside the paths', () => {
  const most = Math.max(...Array.from({ length: 20 }, (_, i) => frame(shower[0] + 8 + i * 7).umbrellas.length));
  assert.ok(most >= 20, `${most}`);
  assert.ok(lamps.length > 10);
});

test('no shade goes through a shade, a handle, a head or a lamp, at any tick of the shower', () => {
  const wrong = [];
  let open_ = 0;
  let all = 0;
  for (let t = shower[0]; t <= shower[1] + 5; t += 1) {
    const { umbrellas, bodies } = frame(t + 0.37);
    all += umbrellas.length;
    open_ += umbrellas.filter((u) => u.wide > 0.2).length;
    for (let i = 0; i < umbrellas.length; i++) {
      const a = umbrellas[i];
      for (let j = i + 1; j < umbrellas.length; j++) {
        const b = umbrellas[j];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d > 0.7) continue;
        if (d < a.wide + b.wide - SLACK && Math.min(a.high, b.high) - Math.max(a.low, b.low) > SLACK * 2) wrong.push(`${t}: two shades, ${d.toFixed(2)}`);
        if (b.rod.some((p) => inside(a, p)) || a.rod.some((p) => inside(b, p))) wrong.push(`${t}: a handle in a shade, ${d.toFixed(2)}`);
      }
      for (const body of bodies) {
        const d = Math.hypot(body.x - a.x, body.y - a.y);
        if (d < a.wide + body.head[1] - SLACK && body.height + body.head[0] > a.low + SLACK * 2) wrong.push(`${t}: a ${body.model}, ${d.toFixed(2)}`);
      }
      for (const [x, y] of lamps) if (a.low < 0.8 && Math.hypot(x - a.x, y - a.y) < a.wide + 0.03 - SLACK) wrong.push(`${t}: a lamp post`);
    }
  }
  assert.deepEqual(wrong.slice(0, 12), [], `${wrong.length} of ${all}`);
  assert.ok(open_ / all > 0.6, `most are open: ${open_} of ${all}`);
});
