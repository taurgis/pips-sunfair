/** The three regular guests as figures: their feet hold, nothing goes under the ground or through a head, and every picture is there. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { armOf, figure, legOf } from '../../art/models/animals/form.js';
import { guestMole } from '../../art/models/animals/guest-mole.js';
import { guestMouse } from '../../art/models/animals/guest-mouse.js';
import { guestRabbit } from '../../art/models/animals/guest-rabbit.js';
import { sit, slide } from '../../art/models/animals/poses.js';
import { pictureAt, posture, POSTURES, WALK } from '../../src/render/crowd/looks.js';
import { takeApart } from '../../tools/bake/triangles.mjs';

const THREE_OF_THEM = [guestRabbit, guestMouse, guestMole];
const long = (a, b) => Math.hypot(...a.map((v, k) => v - b[k]));
const baked = (name) => JSON.parse(readFileSync(new URL(`../../art/baked/visitors/${name}.json`, import.meta.url)));

/** Every pose that is drawn on their feet: the steps, the postures of everybody and their own. */
function poses(animal) {
  const { frames } = WALK[animal.name];
  const walk = Array.from({ length: frames }, (_, f) => [`walk ${f}`, animal.walk(f / frames)]);
  const rest = Object.entries({ ...POSTURES, ...animal.postures })
    .flatMap(([name, { count }]) => Array.from({ length: count }, (_, n) => [`${name} ${n}`, animal.gestures?.[name]?.(animal, n)]))
    .filter(([, pose]) => pose);
  return [...walk, ...rest];
}

test('a foot of a guest that is on the ground stays where it was put, within 0.03 tile', () => {
  for (const animal of THREE_OF_THEM) {
    const { stride, frames } = WALK[animal.name];
    for (const i of [0, 1]) {
      let put = null;
      let worst = 0;
      let steps = 0;
      for (let far = 0; far < 4; far += 0.004) {
        const pose = animal.walk((Math.round((far / stride) * frames) % frames) / frames);
        const lifted = pose.feet.up[i] > 0.0001 && pose.feet.point[i] === 0;
        const stands = !lifted && pose.feet.up[i] <= (animal.toe ?? 0) * Math.sin(pose.feet.point[i]) + 0.0001;
        if (!stands) {
          put = null;
          continue;
        }
        const at = far + legOf(animal, pose, i).ankle[2] - (animal.toe ?? 0) * (1 - Math.cos(pose.feet.point[i]));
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

test('in every picture the legs reach, nothing goes under the ground and no arm goes through the head', () => {
  for (const animal of THREE_OF_THEM) {
    for (const [name, pose] of poses(animal)) {
      const where = `${animal.name} ${name}`;
      for (const i of [0, 1]) {
        const leg = legOf(animal, pose, i);
        assert.ok(long(leg.ankle, leg.wanted) < 1e-6, `${where}: leg ${i} is short`);
      }
      const f = figure(animal, pose, 'own');
      const { position } = takeApart(f);
      for (let k = 0; k < position.length; k += 3) {
        assert.ok(position[k + 1] >= -0.012, `${where}: ${position[k + 1].toFixed(3)} under the ground`);
        if (position[k + 1] < animal.hip.y + 0.06) assert.ok(Math.abs(position[k]) <= 0.19, `${where}: ${position[k].toFixed(3)} from the middle`);
      }
      if (!pose.paws) continue;
      f.updateMatrixWorld(true);
      const skull = f.getObjectByName('skull');
      const { c, r } = animal.face;
      for (const i of [0, 1].filter((k) => pose.paws[k])) {
        const { shoulder, joint, paw } = armOf(animal, pose, i);
        for (const [a, b] of [[shoulder, joint], [joint, paw]]) {
          for (let k = 0; k <= 10; k++) {
            const at = skull.worldToLocal(new Vector3(...a.map((v, n) => v + (b[n] - v) * (k / 10))));
            const far = Math.hypot((at.x - c[0]) / r[0], (at.y - c[1]) / r[1], (at.z - c[2]) / r[2]);
            assert.ok(far >= 1, `${where}: the middle of an arm is inside the head (${far.toFixed(2)})`);
          }
        }
      }
    }
    for (const pose of [sit(animal), slide(animal)]) {
      for (const i of [0, 1]) assert.ok(long(legOf(animal, pose, i).ankle, legOf(animal, pose, i).wanted) < 1e-6, `${animal.name}: seated`);
    }
  }
});

test('every moment of a day asks for a picture that a guest has', () => {
  for (const { name } of THREE_OF_THEM) {
    const { frames } = baked(name);
    for (const doing of ['walk', 'wait', 'queue', 'stall', 'look', 'sit', 'play', 'wave']) {
      for (const mood of [null, 'glad', 'hungry', 'thirsty', 'toilet', 'paper', 'hot', 'wet', 'waiting', 'afraid']) {
        for (let turn = 0; turn < 1; turn += 0.125) {
          for (let t = 0; t < 6; t += 0.3) {
            const where = { x: 0, y: 0, turn, far: t * 0.5, doing, k: 0, why: null, mood, ride: -1, seat: -1, round: -1 };
            for (const moving of [false, true]) {
              const picture = pictureAt(/** @type {any} */ (name), 0, where, t, 3, { moving });
              assert.ok(frames[picture], `${name} ${doing} ${mood} ${picture}`);
            }
          }
        }
      }
    }
    for (const one of Object.keys(POSTURES)) assert.ok(frames[posture(/** @type {any} */ (name), 0, one, 0.25, 1)], `${name} ${one}`);
  }
});
