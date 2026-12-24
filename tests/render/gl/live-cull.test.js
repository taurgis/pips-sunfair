/** Which parts of rides are sent to the graphics chip: every one that can show, and the cell of a ride holds it whole. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BALL, createCull } from '../../../src/render/gl/live-cull.js';
import { toPixel } from '../../../src/shared/iso.js';

/**
 * Points all over a ball of `radius` tiles round (x, height, y).
 * @yields {[number, number, number]}
 */
function* ball(x, h, y, radius) {
  for (let i = 0; i <= 60; i++) {
    for (let j = 0; j < 120; j++) {
      const up = (i / 60) * Math.PI, round = (j / 120) * Math.PI * 2;
      yield [x + radius * Math.sin(up) * Math.cos(round), h + radius * Math.cos(up), y + radius * Math.sin(up) * Math.sin(round)];
    }
  }
}

/** A pose that only moves: the three rows that `live.js` gives a part. */
const poseAt = (x, h, y) => new Float32Array([1, 0, 0, x, 0, 1, 0, h, 0, 0, 1, y]);
const shape = { centre: [0, 0, 0], radius: 0.5 };
/** A picture of 400 by 300 drawn pixels with the middle of the ride at its corner. */
const out = { scale: 1, left: 0, top: 0, width: 400, height: 300 };

test('a ball reaches as far across and up as the cell of its ride takes it to', () => {
  let across = 0, up = 0;
  for (const [x, h, y] of ball(0, 0, 0, 1)) {
    const [sx, sy] = toPixel(x, y, h);
    across = Math.max(across, Math.abs(sx));
    up = Math.max(up, Math.abs(sy));
  }
  for (const reaches of [across, up]) assert.ok(reaches <= BALL + 0.01 && reaches > BALL - 0.1, `${reaches} of ${BALL}`);
});

test('a part at the edge of the screen is sent while any of it can show, and not from well outside', () => {
  const cull = createCull();
  cull.frame(out, 0, 0);
  const reach = shape.radius * BALL;
  // Along the screen: x - y moves a part across, x + y down.
  const at = (sx, sy) => cull.seen(poseAt((sx / 32 + sy / 16) / 2, 0, (sy / 16 - sx / 32) / 2), 0, shape, 0, 0);
  assert.ok(at(200, 150));
  for (const [sx, sy] of [[-reach, 150], [400 + reach, 150], [200, -reach], [200, 300 + reach]]) assert.ok(at(sx, sy), `${sx}, ${sy}`);
  for (const [sx, sy] of [[-reach - 6, 150], [406 + reach, 150], [200, -reach - 6], [200, 306 + reach]]) assert.ok(!at(sx, sy), `${sx}, ${sy}`);
});

test('a shadow is sent while any of it can show, also when the part itself is high above the screen', () => {
  const cull = createCull();
  // A low sun: two tiles along x for each tile of height.
  cull.frame(out, 2, 0);
  const [x, h, y] = [1, 5, 5];
  assert.ok(!cull.seen(poseAt(x, h, y), 0, shape, 0, 0), 'the part is outside');
  // Where the ball's points fall on the ground.
  const falls = [...ball(x, h, y, shape.radius)].map(([px, ph, py]) => toPixel(px + 2 * ph, py));
  const inside = falls.some(([sx, sy]) => sx >= 0 && sx <= 400 && sy >= 0 && sy <= 300);
  assert.ok(inside, 'the shadow is inside');
  assert.ok(cull.casts(poseAt(x, h, y), 0, shape, 0, 0));
  assert.ok(!cull.casts(poseAt(30, 0, 2), 0, shape, 0, 0));
});
