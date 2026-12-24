/** @file Hedgehog, penguin, mouse and mole keep to the same numbers as rabbit and duck, and to the room that rides give. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { armOf, figure, legOf, LOOKS, stance } from '../../art/models/animals/form.js';
import { armsUp, hold, sit, straddle } from '../../art/models/animals/poses.js';
import { hedgehog } from '../../art/models/animals/hedgehog.js';
import { penguin } from '../../art/models/animals/penguin.js';
import { mouse } from '../../art/models/animals/mouse.js';
import { mole } from '../../art/models/animals/mole.js';
import { BESIDE, ROUND, STRADDLE } from '../../src/shared/seats.js';
import { takeApart } from '../../tools/bake/triangles.mjs';

const FOUR = [hedgehog, penguin, mouse, mole];
const long = (a, b) => Math.hypot(...a.map((v, k) => v - b[k]));

/** The corners of a figure. */
function corners(object) {
  object.updateMatrixWorld(true);
  const { position } = takeApart(object);
  return Array.from({ length: position.length / 3 }, (_, i) => position.slice(i * 3, i * 3 + 3));
}

test('no leg is drawn out or falls short, standing, sitting and astride, and astride both paws are on the pole', () => {
  for (const animal of FOUR) {
    for (const make of [stance, sit, straddle]) {
      const pose = make(animal);
      for (const i of [0, 1]) {
        const leg = legOf(animal, pose, i);
        assert.ok(Math.abs(long(leg.hip, leg.joint) - animal.leg.upper) < 1e-6, animal.name);
        assert.ok(Math.abs(long(leg.joint, leg.ankle) - animal.leg.lower) < 1e-6, animal.name);
        assert.ok(long(leg.ankle, leg.wanted) < 1e-6, `${animal.name} ${make.name}: foot short`);
      }
    }
    const pose = straddle(animal);
    for (const [i, s] of [[0, -1], [1, 1]]) {
      const { aside, up, ahead } = STRADDLE.paw;
      assert.ok(long(armOf(animal, pose, i).paw, [aside * s, up, ahead]) < 1e-6, `${animal.name}: paw`);
      assert.ok(Math.abs(legOf(animal, pose, i).ankle[0]) >= STRADDLE.foot.aside, `${animal.name}: foot in the horse`);
    }
  }
});

test('astride the head stays behind the pole', () => {
  for (const animal of FOUR) {
    for (const look of LOOKS) {
      const skull = figure(animal, straddle(animal), look).getObjectByName('skull');
      const nose = Math.max(...corners(skull.parent).map((p) => p[2]));
      assert.ok(nose <= STRADDLE.reach - STRADDLE.pole, `${animal.name} ${look}: head at ${nose.toFixed(3)}`);
    }
  }
});

test('a body on the ground is at most 0.30 wide: head and ears may stand a little wider', () => {
  for (const animal of FOUR) {
    for (const look of LOOKS) {
      const f = figure(animal, stance(), look);
      f.getObjectByName('skull').parent.removeFromParent();
      for (const [x, height, z] of corners(f)) {
        assert.ok(Math.abs(x) <= 0.1501, `${animal.name} ${look}: ${x.toFixed(3)} aside`);
        if (height >= animal.hip.y * 0.5) assert.ok(z <= 0.176, `${animal.name} ${look}: ${z.toFixed(3)} ahead`);
      }
    }
  }
});

test('on a round bench nothing low down, tail and back pack too, is further back than the bench allows', () => {
  for (const animal of FOUR) {
    for (const look of LOOKS) {
      for (const [, height, z] of corners(figure(animal, sit(animal), look))) {
        if (height < 0.3) assert.ok(-z <= ROUND.back + 0.01, `${animal.name} ${look}: ${(-z).toFixed(3)} behind`);
      }
    }
  }
});

test('two side by side do not touch: nobody in a seat is wider than the room between their middles', () => {
  // a seated figure is drawn at 0.95 of the model (src/shared/seats.js)
  for (const animal of FOUR) {
    for (const make of [sit, hold, armsUp]) {
      for (const look of LOOKS) {
        const wide = 2 * 0.95 * Math.max(...corners(figure(animal, make(animal), look)).map(([x]) => Math.abs(x)));
        assert.ok(wide <= BESIDE, `${animal.name} ${make.name} ${look}: ${wide.toFixed(3)} wide`);
      }
    }
  }
});
