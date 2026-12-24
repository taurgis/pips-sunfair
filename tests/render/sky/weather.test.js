/** What a child sees of rain, shade and puddles is where the day of the park has it; lamps and the calm way. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rainOf } from '../../../src/core/day/around.js';
import { N, TILES } from '../../../src/shared/iso.js';
import { fillGround } from '../../../src/render/land/ground.js';
import { lampGlow, lampPaint, lampStep, lightAt, showerOf, weatherAt } from '../../../src/render/sky/index.js';
import { LAMP_OFF } from '../../../src/render/sky/lamps.js';
import { puddleTile, inPuddle } from '../../../src/render/sky/puddles.js';
import { umbrellaUp } from '../../../src/render/sky/walkers.js';

const DAYS = Array.from({ length: 60 }, (_, i) => ({ kind: 'rain', day: i + 1 }));

test('the rain falls in the hours of the day itself, on every rainy day, and only then', () => {
  for (const input of DAYS) {
    const [from, to] = /** @type {[number, number]} */ (showerOf(input));
    assert.deepEqual([from, to], rainOf(input));
    for (let t = 0; t <= 1200; t += 3) {
      const now = weatherAt([from, to], t);
      assert.equal(now.raining, t >= from && t < to);
      assert.equal(now.rain > 0, t > from && t < to, `day ${input.day}, ${t}`);
      for (const value of [now.rain, now.cover, now.wet]) assert.ok(value >= 0 && value <= 1);
    }
  }
  assert.equal(showerOf({ kind: 'warm', day: 3 }), null);
});

test('it greys before it rains, stays wet after it and is dry by the evening', () => {
  for (const input of DAYS) {
    const [from, to] = /** @type {[number, number]} */ (showerOf(input));
    assert.ok(weatherAt([from, to], from - 20).cover > 0.4);
    assert.equal(weatherAt([from, to], from - 20).wet, 0);
    assert.ok(weatherAt([from, to], to + 50).wet > 0.5);
    assert.equal(weatherAt([from, to], 1100).wet, 0);
    assert.equal(lightAt(1100, 'rain', { rain: weatherAt([from, to], 1100).cover, wet: 0 }).wet, 0);
  }
});

test('umbrellas are up while it rains, not all in the same moment, and away soon after', () => {
  const shower = /** @type {[number, number]} */ ([500, 680]);
  for (let n = 0; n < 20; n++) {
    assert.equal(umbrellaUp(n, shower, 499), 0);
    assert.equal(umbrellaUp(n, shower, 600), 2);
    assert.equal(umbrellaUp(n, shower, 690), 0);
    assert.equal(umbrellaUp(n, null, 600), 0);
  }
  assert.ok(new Set(Array.from({ length: 10 }, (_, n) => umbrellaUp(n, shower, 503))).size > 1);
});

test('the puddles that the walkers like are the ones that are drawn', () => {
  // Every tile a path, so that the land's own bytes say where water can stand.
  const world = { ground: new Uint8Array(TILES).fill(1) };
  const ground = fillGround(new Uint8Array(TILES), { world, paths: new Uint8Array(TILES).fill(1), yards: new Uint8Array(TILES), wear: new Uint8Array(TILES) });
  const PUDDLE = 16;
  let count = 0;
  for (let y = 1; y < N - 1; y++) {
    for (let x = 1; x < N - 1; x++) {
      assert.equal(puddleTile(x, y), Boolean(ground[y * N + x] & PUDDLE), `${x}, ${y}`);
      if (puddleTile(x, y)) {
        count++;
        assert.ok(inPuddle(x + 0.5, y + 0.5, 1));
        assert.ok(!inPuddle(x + 0.5, y + 0.5, 0));
      }
    }
  }
  assert.ok(count > 200, `${count}`);
});

test('the shade on the screen falls to the side where the day has it: left in the morning, right in the evening', () => {
  // core/day/around.js: towards (-1, +1) before noon and towards (+1, -1) after it. The sun stands opposite.
  for (const [t, way] of [[100, -1], [300, -1], [900, 1], [1000, 1]]) {
    const { dir } = lightAt(t, 'warm');
    assert.equal(Math.sign(-(dir[0] - dir[2])), way, `${t}`);
  }
});

test('the lamps come on one after the other at dusk, and go dark again when the sun goes back', () => {
  const lamps = Array.from({ length: 40 }, (_, i) => [10 + i, 20 + (i % 5)]);
  const lit = (t) => lamps.filter(([x, y]) => lampPaint(x, y, t) !== LAMP_OFF && t >= 1038).length;
  assert.equal(lit(1050), 0);
  assert.ok(lit(1080) > 0 && lit(1080) < lamps.length);
  assert.equal(lit(1130), lamps.length);
  for (const [x, y] of lamps) {
    assert.equal(lampGlow(x, y, 500), 1);
    assert.equal(lampGlow(x, y, 1045), 0);
    assert.equal(lampGlow(x, y, 1130), 1);
  }
  // Whenever a lamp changes, the step changes.
  for (let t = 900; t < 1200; t += 0.5) {
    const changed = lamps.some(([x, y]) => lampPaint(x, y, t) !== lampPaint(x, y, t + 0.5) || lampGlow(x, y, t) !== lampGlow(x, y, t + 0.5));
    if (changed && Math.floor(t) !== Math.floor(t + 0.5)) assert.notEqual(lampStep(t), lampStep(t + 0.5), `${t}`);
  }
});
