import test from 'node:test';
import assert from 'node:assert/strict';
import { codePixels, poseOf } from '../../../src/render/gl/live-poses.js';
import { DIRECTIONS } from '../../../src/shared/palette.js';

/** Where the point of a shape comes, for a part that is turned so. */
function moved(point, how) {
  const rows = new Float32Array(12);
  poseOf(rows, 0, { x: 0, y: 0, height: 0, turn: 0, pitch: 0, roll: 0, ...how });
  return [0, 4, 8].map((r) => Math.round((rows[r] * point[0] + rows[r + 1] * point[1] + rows[r + 2] * point[2] + rows[r + 3]) * 1000) / 1000 || 0);
}

const AHEAD = [0, 0, 1], UP = [0, 1, 0], SIDE = [1, 0, 0];

test('turn, pitch and roll are those of a RidePart', () => {
  assert.deepEqual(moved(AHEAD, { turn: 0.25 }), [1, 0, 0], 'a quarter looks to +x');
  assert.deepEqual(moved(AHEAD, { pitch: 0.25 }), [0, -1, 0], 'the nose goes down');
  assert.deepEqual(moved(SIDE, { roll: 0.25 }), [0, 1, 0], 'seen from its front, against the clock');
  assert.deepEqual(moved(UP, { roll: 0.25, turn: 0.25 }), [0, 0, 1], 'first the roll, then the turn');
  assert.deepEqual(moved([0, 0, 0], { x: 1, height: 2, y: 3, turn: 0.3 }), [1, 2, 3], 'it turns about where it stands');
});

test('every normal finds the light code that is nearest to it', () => {
  const pixels = codePixels();
  const [x, up, y] = [0.3, 0.9, -0.2].map((v) => v / Math.hypot(0.3, 0.9, -0.2));
  const sum = Math.abs(x) + Math.abs(up) + Math.abs(y);
  const at = (v) => Math.min(63, Math.floor((v / sum / 2 + 0.5) * 64));
  const [a, b, c] = DIRECTIONS[pixels[at(y) * 64 + at(x)] - 2];
  assert.ok(a * x + b * up + c * y > 0.98, 'the direction of the code is near the normal');
});
