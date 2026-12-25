/** @file Where the eyes are on a coaster: they turn softly, and Pip's head stays in the picture on every shape of screen. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readTrack, trackOf } from '../../../src/core/coaster/index.js';
import { between, flightSeconds, ISO, isoHalf, matrixOf, seatFov } from '../../../src/render/along/camera.js';
import { createView } from '../../../src/render/gl/view.js';
import { createSeat, inCar, SEATS, TURN } from '../../../src/render/along/seat.js';
import { makePark, openTiles } from '../../../tools/coaster/parks.mjs';
import { KINDS, stroke } from '../../../tools/coaster/strokes.mjs';

/** Screens: a phone upright, the same lying, a tablet. */
const SCREENS = [[375, 667], [667, 375], [1024, 768]];

function tracks(count) {
  const park = makePark(1, 3, 6);
  const found = [];
  for (let i = 0; i < 80 && found.length < count; i++) {
    const drawn = trackOf(stroke(i, openTiles(park), KINDS[i % KINDS.length]), park);
    if (drawn.ok) found.push(readTrack(drawn.points));
  }
  return found;
}

/** How far to the side of a picture `wide` to `high` a place is: -1 at the left edge, 1 at the right, null behind. */
function across(eye, wide, high, x, h, y) {
  const view = between(1, { x: 0, y: 0 }, 1, eye, seatFov(wide, high));
  const m = new Float32Array(16);
  matrixOf(view, wide / high, m);
  const w = m[3] * x + m[7] * h + m[11] * y + m[15];
  return w > 0 ? (m[0] * x + m[4] * h + m[8] * y + m[12]) / w : null;
}

test('the eyes turn no faster than they may, and Pip stays in the picture', () => {
  const some = tracks(12);
  assert.equal(some.length, 12);
  for (const track of some) {
    const seat = createSeat(track);
    for (const [wide, high] of SCREENS) {
      const tall = Math.max(0, Math.min(1, (high / wide - 1) / 0.6));
      const open = (Math.tan(seatFov(wide, high) / 2) * wide) / high;
      const eye = { x: 0, h: 0, y: 0, yaw: 0, pitch: 0 };
      const car = [0, 0, 0, 0, 0, 0];
      const head = { x: 0, h: 0, y: 0 };
      let last = null;
      let worst = 0;
      for (let sec = 0; sec <= seat.seconds; sec += 1 / 30) {
        seat.eye(sec, eye, tall, open);
        if (last !== null) assert.ok(Math.abs(eye.yaw - last) * 30 <= TURN * 1.001, `turns at ${sec}`);
        last = eye.yaw;
        inCar(seat.car(sec, car), SEATS.pip, SEATS.up + 0.3, SEATS.ahead, head);
        const side = across(eye, wide, high, head.x, head.h, head.y);
        // The middle of his head, with room for half of it: never cut through the eye.
        worst = Math.max(worst, side === null ? 9 : Math.abs(side));
      }
      // The middle of his head, with room for the whole of it: he is never cut through the eye.
      assert.ok(worst < 0.75, `Pip at ${worst} on ${wide}x${high}`);
    }
  }
});

test('at the start of getting on the camera is the view of the park, without a tilt', () => {
  const eye = { x: 10, h: 2, y: 10, yaw: 1, pitch: -0.2 };
  const view = between(0, { x: 30, y: 40 }, 8, eye, 1);
  assert.equal(view.p, 0);
  assert.ok(Math.abs(view.pitch - ISO.pitch) < 1e-9);
  assert.ok(Math.abs(Math.cos(view.yaw - ISO.yaw) - 1) < 1e-9);
  for (let e = 0; e <= 1; e += 0.05) assert.equal(between(e, { x: 30, y: 40 }, 8, eye, 1).r[1], 0);
});

test('on the way there the park does not all land at the far end of the depths, where the sky is', () => {
  const eye = { x: 30, h: 2, y: 40, yaw: 1, pitch: -0.2 };
  const m = new Float32Array(16);
  for (let e = 0; e <= 1; e += 0.005) {
    const view = between(e, { x: 30, y: 40 }, 8, eye, 1);
    matrixOf(view, 1.33, m);
    const [x, h, y] = view.c;
    const depth = (m[2] * x + m[6] * h + m[10] * y + m[14]) / (m[3] * x + m[7] * h + m[11] * y + m[15]);
    assert.ok(Math.fround(depth) < 0.999, `the point looked at has depth ${depth} at ${e.toFixed(3)}`);
  }
});

test('getting on starts from the side that the park is seen from, to the pixel', () => {
  const [wide, high] = [1024, 768];
  const on = { x: 27, y: 41, zoom: 0.9 };
  const eye = { x: 30, h: 2, y: 40, yaw: 1, pitch: -0.2 };
  const park = createView();
  Object.assign(park.camera, on);
  Object.assign(park.size, { width: wide, height: high });
  const m = new Float32Array(16);
  for (let side = 0; side < 4; side++) {
    park.turn(side);
    matrixOf(between(0, { ...on, side }, isoHalf(high, on.zoom), eye, seatFov(wide, high)), wide / high, m);
    for (const [x, h, y] of [[27, 0, 41], [33, 0, 41], [27, 0, 47], [24, 3, 38]]) {
      const w = m[3] * x + m[7] * h + m[11] * y + m[15];
      const sx = (((m[0] * x + m[4] * h + m[8] * y + m[12]) / w + 1) / 2) * wide;
      const sy = ((1 - (m[1] * x + m[5] * h + m[9] * y + m[13]) / w) / 2) * high;
      const [px, py] = park.toScreen(x, y, h);
      const seen = `${sx.toFixed(1)},${sy.toFixed(1)} and ${px.toFixed(1)},${py.toFixed(1)}`;
      assert.ok(Math.hypot(sx - px, sy - py) < 2, `side ${side}, place ${x},${h},${y}: ${seen}`);
    }
  }
});

test('on the way to the seat and back the picture turns at most 45 degrees a second, from every side', () => {
  // A station lies along x: its trains leave to +x or to -x.
  for (const yaw of [Math.PI / 2, -Math.PI / 2]) {
    for (let side = 0; side < 4; side++) {
      for (const usual of [3.4, 2.4]) {
        const seconds = flightSeconds(usual, yaw, side);
        const eye = { x: 20, h: 2, y: 20, yaw, pitch: 0 };
        let last = null;
        for (let t = 0; t <= seconds; t += 1 / 60) {
          const view = between(t / seconds, { x: 30, y: 30, side }, 8, eye, 1.2);
          if (last !== null) {
            const turned = Math.atan2(Math.sin(view.yaw - last), Math.cos(view.yaw - last));
            assert.ok(Math.abs(turned) * 60 <= (45 * Math.PI) / 180, `side ${side} turns ${(turned * 60 * 180) / Math.PI} at ${t.toFixed(2)} s`);
          }
          last = view.yaw;
        }
        assert.ok(seconds >= usual && seconds < 4.5, `${seconds} s`);
      }
    }
  }
});
