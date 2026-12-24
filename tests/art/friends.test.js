import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import friends, { SIDES } from '../../art/models/friends/friends.js';
import { serving } from '../../art/models/friends/poses.js';
import { COUNTER, FRONT } from '../../art/models/things/stall-parts.js';
import { PAWS, STAND_BACK } from '../../src/render/crowd/friends.js';
import { WALK } from '../../src/render/crowd/looks.js';

/** Where the friend of a stall is drawn, from the middle of its tile. */
const HERE = 0.25 - STAND_BACK;

/** Calls `fn` with every point of a picture, where it is at the stall. */
function points(object, fn) {
  const v = new THREE.Vector3();
  object.updateMatrixWorld(true);
  object.traverse((o) => {
    if (!o.isMesh) return;
    const at = o.geometry.getAttribute('position');
    for (let i = 0; i < at.count; i++) {
      v.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld);
      fn(v.x, v.y, v.z + HERE);
    }
  });
}

test('no friend reaches through the counter, the gate or the wall behind, in anything they do at a stall', () => {
  for (const friend of friends) {
    for (const [name, make] of Object.entries(friend.frames)) {
      if (!/^(serve|yawn|wave|look)\.|^stand\.1$/.test(name)) continue;
      points(make(), (x, y, z) => {
        if (y >= COUNTER) return;
        // the gate is thinner than the counter at each side of it
        const limit = Math.abs(x) < 0.165 ? FRONT - 0.033 : FRONT - 0.095;
        assert.ok(z <= limit, `${friend.name} ${name}: ${z.toFixed(3)} at x ${x.toFixed(3)}, height ${y.toFixed(3)}`);
        assert.ok(z >= -0.03, `${friend.name} ${name} reaches back to ${z.toFixed(3)}`);
      });
    }
  }
});

test('a friend has every side to serve to, a whole walk and a shape for the ride', () => {
  assert.equal(friends.length, 6);
  for (const friend of friends) {
    const { frames } = WALK[friend.name.slice('friend-'.length)];
    for (let k = 0; k < frames; k++) for (const way of [0, 1, 2, 3]) assert.ok(friend.frames[`walk.${way}.${k}`]);
    for (const side of Object.keys(SIDES)) for (const step of Object.keys(serving())) assert.ok(friend.frames[`serve.${side}.${step}`]);
    assert.ok(friend.shapes.stand);
  }
});

test('what the picture knows of the poses is what the poses are', () => {
  for (const [step, pose] of Object.entries(serving())) {
    const height = (pose.paws[0][1] + pose.paws[1][1]) / 2;
    const ahead = (pose.paws[0][2] + pose.paws[1][2]) / 2;
    assert.ok(Math.abs(PAWS[step][0] - height) < 0.015 && Math.abs(PAWS[step][1] - ahead) < 0.015, `${step}: ${height} ${ahead}`);
  }
});
