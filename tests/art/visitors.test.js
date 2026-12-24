/** @file The visitors: limbs keep their length, seated figures fit the ride's numbers, and every picture asked for exists. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { armOf, figure, legOf, LOOKS, stance } from '../../art/models/animals/form.js';
import { armsUp, hold, sit, straddle } from '../../art/models/animals/poses.js';
import { rabbit } from '../../art/models/animals/rabbit.js';
import { duck } from '../../art/models/animals/duck.js';
import { inSeat, onBench, onFoot, paintOf, seatShape } from '../../src/render/crowd/looks.js';
import { ANIMALS } from '../../src/shared/animals.js';
import { BESIDE, ROUND, STRADDLE } from '../../src/shared/seats.js';
import { takeApart } from '../../tools/bake/triangles.mjs';

const BUILT = [rabbit, duck];
const POSES = [['stand', stance], ['sit', sit], ['straddle', straddle], ['hold', hold], ['up', armsUp]];
const long = (a, b) => Math.hypot(...a.map((v, k) => v - b[k]));

/** The corners of a figure, but only of what `keep` lets through. */
function corners(object, keep = () => true) {
  object.updateMatrixWorld(true);
  object.traverse((o) => (o.visible = !(o.name && !keep(o.name))));
  const { position } = takeApart(object);
  return Array.from({ length: position.length / 3 }, (_, i) => position.slice(i * 3, i * 3 + 3));
}

test('no leg and no arm is drawn out: the bones keep their length and reach what they are asked to reach', () => {
  for (const animal of BUILT) {
    for (const [name, make] of POSES) {
      const pose = make(animal);
      for (const i of [0, 1]) {
        const leg = legOf(animal, pose, i);
        const where = `${animal.name} ${name} ${i}`;
        assert.ok(Math.abs(long(leg.hip, leg.joint) - animal.leg.upper) < 1e-6, `${where}: thigh`);
        assert.ok(Math.abs(long(leg.joint, leg.ankle) - animal.leg.lower) < 1e-6, `${where}: shin`);
        assert.ok(long(leg.ankle, leg.wanted) < 1e-6, `${where}: foot ${long(leg.ankle, leg.wanted)} short`);
        if (!pose.paws) continue;
        const arm = armOf(animal, pose, i);
        assert.ok(Math.abs(long(arm.shoulder, arm.joint) - animal.reach.upper) < 1e-6, `${where}: upper arm`);
        assert.ok(long(arm.paw, arm.wanted) < 1e-6, `${where}: paw short`);
      }
    }
  }
});

test('no arm that is raised or holds something goes through the head', () => {
  for (const animal of BUILT) {
    for (const make of [straddle, hold, armsUp]) {
      const pose = make(animal);
      const f = figure(animal, pose, 'scarf');
      f.updateMatrixWorld(true);
      const skull = f.getObjectByName('skull');
      const { c, r } = animal.face;
      for (const i of [0, 1].filter((k) => pose.paws[k])) {
        const { shoulder, joint, paw } = armOf(animal, pose, i);
        for (const [a, b] of [[shoulder, joint], [joint, paw]]) {
          for (let k = 0; k <= 10; k++) {
            const at = skull.worldToLocal(new Vector3(...a.map((v, n) => v + (b[n] - v) * (k / 10))));
            const far = Math.hypot((at.x - c[0]) / r[0], (at.y - c[1]) / r[1], (at.z - c[2]) / r[2]);
            assert.ok(far >= 1, `${animal.name} ${make.name}: the middle of an arm is inside the head (${far.toFixed(2)})`);
          }
        }
      }
    }
  }
});

test('astride, the paws are on the pole, the head stays behind it and the feet hang beside the horse', () => {
  for (const animal of BUILT) {
    const pose = straddle(animal);
    for (const [i, s] of [[0, -1], [1, 1]]) {
      const { aside, up, ahead } = STRADDLE.paw;
      assert.ok(long(armOf(animal, pose, i).paw, [aside * s, up, ahead]) < 1e-6, animal.name);
      assert.ok(Math.abs(legOf(animal, pose, i).ankle[0]) >= STRADDLE.foot.aside, animal.name);
    }
    for (const look of LOOKS) {
      const f = figure(animal, pose, look);
      const skull = f.getObjectByName('skull');
      f.updateMatrixWorld(true);
      const nose = Math.max(...corners(skull.parent).map((p) => p[2]));
      assert.ok(nose <= STRADDLE.reach - STRADDLE.pole, `${animal.name} ${look}: head at ${nose.toFixed(3)}`);
    }
  }
});

test('in a seat nothing sticks out too far behind or into the neighbour, and the paws rest on the wheel', () => {
  for (const animal of BUILT) {
    const { aside, up, ahead } = ROUND.paw;
    assert.ok(long(armOf(animal, hold(animal), 1).paw, [aside, up, ahead]) < 1e-6, animal.name);
    for (const look of LOOKS) {
      for (const make of [sit, hold, armsUp]) {
        for (const [x, height, z] of corners(figure(animal, make(animal), look))) {
          assert.ok(Math.abs(x) <= BESIDE / 2 + 0.01, `${animal.name} ${look} ${make.name}: ${x.toFixed(3)} aside`);
          if (height < 0.3) assert.ok(z >= -ROUND.back, `${animal.name} ${look} ${make.name}: ${z.toFixed(3)} behind`);
        }
      }
    }
  }
});

test('a body on the ground is at most 0.30 wide: head, ears and tail may stand a little wider', () => {
  for (const animal of BUILT) {
    for (const look of LOOKS) {
      const f = figure(animal, stance(), look);
      const skull = f.getObjectByName('skull').parent;
      skull.removeFromParent();
      for (const [x, height, z] of corners(f)) {
        const low = height < animal.hip.y * 0.5; // the feet
        assert.ok(Math.abs(x) <= 0.1501, `${animal.name} ${look}: ${x.toFixed(3)} aside`);
        if (!low) assert.ok(z <= 0.176, `${animal.name} ${look}: ${z.toFixed(3)} ahead`);
      }
    }
  }
});

test('every picture that the park asks for is in the strip of its animal', () => {
  for (const animal of ANIMALS) {
    const { frames } = JSON.parse(readFileSync(new URL(`../../art/baked/visitors/${animal}.json`, import.meta.url)));
    for (let look = 0; look < 3; look++) {
      for (let turn = -1; turn <= 1; turn += 1 / 32) {
        const seats = ['sit', 'straddle', 'stand', 'slide'].map((way) => inSeat(animal, look, way, turn));
        const names = [onFoot(animal, look, turn), onBench(animal, look, turn), ...seats];
        for (const name of names) assert.ok(frames[name], `${animal} ${name}`);
      }
    }
  }
});

test('every shape that a ride asks for is in the shapes of its animal', () => {
  for (const animal of ANIMALS) {
    const data = readFileSync(new URL(`../../art/baked/visitors/${animal}.shape.bin`, import.meta.url));
    const { shapes } = JSON.parse(data.subarray(8, 8 + data.readUInt32LE(4)).toString());
    for (let look = 0; look < 3; look++) {
      for (const way of ['sit', 'straddle', 'stand', 'slide', 'hold', 'up']) {
        assert.ok(shapes[seatShape(animal, look, way)], `${animal} ${seatShape(animal, look, way)}`);
      }
    }
  }
});

test('a rabbit keeps the same paint all day, out of those that stand out', () => {
  assert.equal(paintOf('rabbit', 2, 6), paintOf('rabbit', 2, 6));
  for (let n = 0; n < 40; n++) {
    assert.ok([0, 4].includes(paintOf('rabbit', 2, n)));
    assert.notEqual(paintOf('duck', 2, n), 1);
    assert.ok([0, 2, 4, 5].includes(paintOf('mole', 1, n)), 'no blue or purple scarf on a blue mole');
  }
});
