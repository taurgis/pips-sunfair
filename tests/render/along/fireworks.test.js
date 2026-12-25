import assert from 'node:assert/strict';
import test from 'node:test';
import { between, seatFov } from '../../../src/render/along/camera.js';
import { createRideFireworks } from '../../../src/render/along/fireworks.js';

const screen = { width: 1024, height: 768 };
const view = (yaw) => between(1, { x: 0, y: 0 }, 1, { x: 20, h: 3, y: 20, yaw, pitch: -0.15 }, seatFov(1024, 768));
/** The sparks as [how far ahead of the eyes, height, size]. */
const seen = (data, v) => Array.from({ length: data.length / 8 }, (_, i) => {
  const eye = v.c.map((c, k) => c - v.f[k] / v.p);
  const ahead = [0, 2].reduce((sum, k) => sum + (data[i * 8 + k] - eye[k]) * [Math.sin(v.yaw), 0, Math.cos(v.yaw)][k], 0);
  return [ahead, data[i * 8 + 1] - eye[1], data[i * 8 + 3]];
});

test('the fireworks of the ride hang far off in front of the eyes, over the horizon, whichever way the car looks', () => {
  const lay = createRideFireworks();
  for (const yaw of [0, 2.1, -2.6]) {
    const v = view(yaw);
    const sparks = seen(lay(1150, v, screen, 768, false, undefined), v);
    assert.ok(sparks.length > 500, `${sparks.length} sparks`);
    assert.ok(sparks.every(([ahead]) => Math.abs(ahead - 50) < 1), 'all on the screen in the sky');
    assert.ok(sparks.filter(([, up]) => up > 0).length > sparks.length * 0.8, 'most of them over the horizon');
    // Bursts and not one heap: they are spread over many tiles.
    const heights = sparks.map(([, up]) => up);
    assert.ok(Math.max(...heights) - Math.min(...heights) > 10);
    assert.ok(sparks.every(([, , size]) => Math.abs(size) < 768 / 3), 'no spark is a large block');
  }
});

test('no fireworks before the evening, nor before there is an eye to see them from', () => {
  const lay = createRideFireworks();
  assert.equal(lay(500, view(0), screen, 768, false, undefined).length, 0);
  assert.equal(lay(1150, { ...view(0), p: 0 }, screen, 768, false, undefined).length, 0);
});
