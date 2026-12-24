/** @file Walking and the postures on one's feet: feet stand still on the ground, no limb is drawn out, nothing goes wrong. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { armOf, figure, legOf } from '../../art/models/animals/form.js';
import { GESTURES } from '../../art/models/animals/gestures.js';
import { duck } from '../../art/models/animals/duck.js';
import { hedgehog } from '../../art/models/animals/hedgehog.js';
import { mole } from '../../art/models/animals/mole.js';
import { mouse } from '../../art/models/animals/mouse.js';
import { penguin } from '../../art/models/animals/penguin.js';
import { sit, slide } from '../../art/models/animals/poses.js';
import { rabbit } from '../../art/models/animals/rabbit.js';
import { pictureAt, posture, POSTURES, WALK } from '../../src/render/crowd/looks.js';
import { ANIMALS } from '../../src/shared/animals.js';
import { takeApart } from '../../tools/bake/triangles.mjs';

const BUILT = [rabbit, duck, hedgehog, penguin, mouse, mole];
const long = (a, b) => Math.hypot(...a.map((v, k) => v - b[k]));

/** Every pose that is drawn on one's feet, with a name. */
function poses(animal) {
  const { frames } = WALK[animal.name];
  const walk = Array.from({ length: frames }, (_, f) => [`walk ${f}`, animal.walk(f / frames)]);
  const rest = Object.entries(POSTURES).flatMap(([name, { count }]) => Array.from({ length: count }, (_, n) => [`${name} ${n}`, GESTURES[name](animal, n)]));
  return [...walk, ...rest];
}

test('a foot on the ground stays where it was put, within 0.03 tile, however far somebody walks', () => {
  for (const animal of BUILT) {
    const { stride, frames } = WALK[animal.name];
    for (const i of [0, 1]) {
      let put = null;
      let worst = 0;
      let steps = 0;
      for (let far = 0; far < 4; far += 0.004) {
        // what is drawn: the nearest of the pictures of a round
        const pose = animal.walk((Math.round((far / stride) * frames) % frames) / frames);
        if (pose.feet.up[i] > 0.0001 && pose.feet.point[i] === 0) {
          put = null;
          continue;
        }
        const { ankle } = legOf(animal, pose, i);
        // while the heel is up, the toes are what stands
        const stands = pose.feet.up[i] <= (animal.toe ?? 0) * Math.sin(pose.feet.point[i]) + 0.0001;
        if (!stands) {
          put = null;
          continue;
        }
        const at = far + ankle[2] - (animal.toe ?? 0) * (1 - Math.cos(pose.feet.point[i]));
        if (put === null) {
          put = at;
          steps++;
        }
        worst = Math.max(worst, Math.abs(at - put));
      }
      assert.ok(steps >= 6, `${animal.name} ${i}: ${steps} steps`);
      assert.ok(worst <= 0.03, `${animal.name} ${i}: a foot slides ${worst.toFixed(3)}`);
    }
  }
});

test('in every picture the legs reach their place without being drawn out, and nothing goes under the ground', () => {
  for (const animal of BUILT) {
    for (const [name, pose] of poses(animal)) {
      for (const i of [0, 1]) {
        const leg = legOf(animal, pose, i);
        assert.ok(long(leg.ankle, leg.wanted) < 1e-6, `${animal.name} ${name}: leg ${i} is ${long(leg.ankle, leg.wanted).toFixed(3)} short`);
        if (pose.paws?.[i]) {
          const arm = armOf(animal, pose, i);
          assert.ok(long(arm.paw, arm.wanted) < 1e-6, `${animal.name} ${name}: arm ${i} is ${long(arm.paw, arm.wanted).toFixed(3)} short`);
        }
      }
      const { position } = takeApart(figure(animal, pose, 'cap'));
      let low = 1;
      let wide = 0;
      for (let k = 0; k < position.length; k += 3) {
        low = Math.min(low, position[k + 1]);
        // the body, not the raised arms, the ears or the head
        if (position[k + 1] < animal.hip.y + 0.06) wide = Math.max(wide, Math.abs(position[k]));
      }
      assert.ok(low >= -0.012, `${animal.name} ${name}: ${low.toFixed(3)} under the ground`);
      assert.ok(wide <= 0.176, `${animal.name} ${name}: ${wide.toFixed(3)} from the middle`);
    }
  }
});

test('no arm that holds something or is raised goes through the head', () => {
  for (const animal of BUILT) {
    for (const [name, pose] of poses(animal)) {
      if (!pose.paws) continue;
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
            assert.ok(far >= 1, `${animal.name} ${name}: the middle of an arm is inside the head (${far.toFixed(2)})`);
          }
        }
      }
    }
  }
});

test('thrown arms and spread wings stand clear of the head, high and to both sides', () => {
  for (const animal of BUILT) {
    for (const n of [0, 1]) {
      const pose = GESTURES.cheer(animal, n);
      const f = figure(animal, pose, 'scarf');
      f.updateMatrixWorld(true);
      const skull = f.getObjectByName('skull');
      const { c, r } = animal.face;
      for (const [i, s] of [[0, -1], [1, 1]]) {
        const { position } = takeApart(f.getObjectByName(`arm${i}`));
        let out = 0;
        for (let k = 0; k < position.length; k += 3) {
          const [x, height, z] = position.slice(k, k + 3);
          out = Math.max(out, x * s);
          const at = skull.worldToLocal(new Vector3(x, height, z));
          const far = Math.hypot((at.x - c[0]) / r[0], (at.y - c[1]) / r[1], (at.z - c[2]) / r[2]);
          assert.ok(far >= 0.93, `${animal.name} cheer ${n}: an arm is in the head (${far.toFixed(2)})`);
        }
        assert.ok(out >= animal.face.r[0] + 0.04, `${animal.name} cheer ${n}: the arm does not stand out (${out.toFixed(3)})`);
      }
    }
  }
});

test('down a slide all six lie back with their legs ahead, on the leaf and not through it', () => {
  for (const animal of [rabbit, duck, hedgehog, penguin, mouse, mole]) {
    const pose = slide(animal);
    for (const i of [0, 1]) {
      const leg = legOf(animal, pose, i);
      assert.ok(long(leg.ankle, leg.wanted) < 1e-6, `${animal.name}: leg ${i} is ${long(leg.ankle, leg.wanted).toFixed(3)} short`);
      assert.ok(leg.ankle[2] - leg.hip[2] > 0.12, `${animal.name}: leg ${i} does not lie ahead`);
    }
    const lowest = (p) => Math.min(...takeApart(figure(animal, p, 'cap')).position.filter((_, k) => k % 3 === 1));
    // lying back presses hardly further into the leaf than sitting on a bench presses into the bench
    assert.ok(lowest(pose) >= lowest(sit(animal)) - 0.012, `${animal.name}: ${lowest(pose).toFixed(3)} through the leaf`);
    const { position } = takeApart(figure(animal, pose, 'cap'));
    const wide = position.reduce((most, v, k) => (k % 3 === 0 && position[k + 1] < 0.08 ? Math.max(most, Math.abs(v)) : most), 0);
    assert.ok(wide <= 0.176, `${animal.name}: ${wide.toFixed(3)} from the middle`);
  }
});

test('every moment of a day asks for a picture that is there', () => {
  const needs = [null, 'glad', 'hungry', 'thirsty', 'toilet', 'paper', 'hot', 'wet', 'waiting', 'afraid'];
  for (const animal of ANIMALS) {
    const { frames } = JSON.parse(readFileSync(new URL(`../../art/baked/visitors/${animal}.json`, import.meta.url)));
    for (const doing of ['walk', 'wait', 'queue', 'stall', 'look', 'sit', 'play']) {
      for (const mood of needs) {
        for (let turn = 0; turn < 1; turn += 0.125) {
          for (let t = 0; t < 6; t += 0.3) {
            const where = { x: 0, y: 0, turn, far: t * 0.5, doing, k: 0, why: null, mood, ride: -1, seat: -1, round: -1 };
            for (const moving of [false, true]) {
              for (const look of [0, 1, 2]) {
                const name = pictureAt(animal, look, where, t, 3, { moving });
                assert.ok(frames[name], `${animal} ${doing} ${mood} ${name}`);
              }
            }
          }
        }
      }
    }
    for (const name of Object.keys(POSTURES)) assert.ok(frames[posture(animal, 0, name, 0.25, 1)], `${animal} ${name}`);
  }
});

test('in calm motion a posture stays on one picture, and a walk is still a walk', () => {
  const where = { x: 0, y: 0, turn: 0, far: 0, doing: 'wait', k: 0, why: null, mood: 'toilet', ride: -1, seat: -1, round: -1 };
  const seen = (calm) => new Set(Array.from({ length: 40 }, (_, t) => pictureAt('rabbit', 0, where, t / 5, 1, { moving: false, calm })));
  assert.equal(seen(true).size, 1);
  assert.equal(seen(false).size, 2);
  assert.equal(pictureAt('rabbit', 0, { ...where, far: 0.25 }, 3, 1, { moving: true, calm: true }), '0.walk.0.8');
});
