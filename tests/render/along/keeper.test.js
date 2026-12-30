/** Who works a ride, seen from the seat: joints where the figure has them, a wave without a jump, and a finer shape for all. */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as THREE from 'three';
import { keeperShape } from '../../../art/models/friends/booth.js';
import { ferryMoleShape } from '../../../art/models/friends/ferry-mole.js';
import { ARM, createKeepers, HEAD, KEEPER_PIECES, KEEPERS, LANTERN } from '../../../src/render/along/keeper.js';
import { stanceOf } from '../../../src/render/along/names.js';
import { FACES, FINER } from '../../../src/render/along/who.js';

const FIGURES = { 'booth-friend': keeperShape, 'ferry-mole': ferryMoleShape };
const at = { x: 10, h: 1.5, y: 12, turn: 0.25 };
const eye = { x: 12, h: 2.2, y: 12.6 };

/** Where a point of the shape comes with piece `part`. */
const moved = (poses, part, [x, y, z]) => [0, 1, 2].map((r) => {
  const k = part * 12 + r * 4;
  return poses[k] * x + poses[k + 1] * y + poses[k + 2] * z + poses[k + 3];
});
const apart = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));

for (const [model, make] of Object.entries(FIGURES)) {
  test(`${model} turns the arm and the head where the figure has its shoulder and neck`, () => {
    const figure = make();
    figure.updateMatrixWorld(true);
    const { shoulder, neck } = KEEPERS[model];
    for (const [name, joint, part] of [['arm1', shoulder, ARM], ['skull', neck, HEAD]]) {
      const found = figure.getObjectByName(name);
      assert.equal(found.userData.part, part);
      const place = found.getWorldPosition(new THREE.Vector3()).toArray();
      const pivot = found.parent.getWorldPosition(new THREE.Vector3()).toArray();
      assert.ok(Math.min(apart(place, joint), apart(pivot, joint)) < 0.03, `${name}: ${place.map((v) => v.toFixed(3))} is not at ${joint}`);
    }
  });

  test(`${model} waves without a jump, stays in one piece, and the calm version stands still`, () => {
    const keepers = createKeepers();
    const { shoulder, neck, hand } = KEEPERS[model];
    let before = null;
    let highest = 0;
    for (let i = 0; i < 360; i++) {
      const poses = Float32Array.from(keepers.pose(model, at, i > 60 && i < 240, eye, 50 + i / 60, false));
      assert.equal(poses.length, KEEPER_PIECES * 12);
      assert.ok(apart(moved(poses, ARM, shoulder), moved(poses, 0, shoulder)) < 1e-4, 'the arm stays at the shoulder');
      assert.ok(apart(moved(poses, HEAD, neck), moved(poses, 0, neck)) < 1e-4, 'the head stays on the neck');
      assert.ok(apart(moved(poses, LANTERN, hand), moved(poses, ARM, hand)) < 1e-4, 'what hangs from the hand stays in it');
      const now = moved(poses, ARM, hand);
      if (before) assert.ok(apart(now, before) < 0.03, `the hand jumps ${apart(now, before).toFixed(3)} at ${i}`);
      highest = Math.max(highest, now[1] - moved(poses, 0, shoulder)[1]);
      before = now;
    }
    assert.ok(highest > 0, 'the hand comes above the shoulder');
    const calm = createKeepers();
    const still = Float32Array.from(calm.pose(model, at, true, eye, 50, true));
    for (let i = 1; i < 120; i++) assert.deepEqual(Float32Array.from(calm.pose(model, at, true, eye, 50 + i / 60, true)), still);
  });
}

test('the head turns to who rides by, never further than a neck goes', () => {
  const keepers = createKeepers();
  const facing = at.turn * Math.PI * 2;
  for (const off of [-3, -1.8, -0.8, 0, 0.4, 0.8, 1.8, 3]) {
    const by = { x: at.x + 2 * Math.sin(facing + off), h: at.h + 0.4, y: at.y + 2 * Math.cos(facing + off) };
    let poses;
    for (let i = 0; i < 180; i++) poses = keepers.pose('booth-friend', at, false, by, 10 + off + i / 60, false);
    const way = Math.atan2(poses[HEAD * 12 + 2], poses[HEAD * 12 + 10]) - facing;
    const turned = Math.atan2(Math.sin(way), Math.cos(way));
    assert.ok(turned > -1.15 && turned < 0.6, `${turned}: less far to the arm that lies there`);
    if (off > -1 && off < 0.5) assert.ok(Math.abs(turned - off) < 0.12, `${turned} for ${off}`);
  }
});

test('everybody with a face has a finer shape for close by, and friends stand and walk as in the park', () => {
  for (const model of FACES) {
    for (const near of FINER.get(model)) assert.ok(existsSync(new URL(`../../../art/baked/near/${near}.shape.bin`, import.meta.url)), near);
  }
  const has = (name) => name === 'stand';
  const frames = (set, model) => Object.keys(JSON.parse(readFileSync(new URL(`../../../art/baked/${set}/${model}.json`, import.meta.url), 'utf8')).frames);
  for (const [set, model] of [['common', 'friend-duck'], ['common', 'booth-friend'], ['moon-ferry', 'ferry-mole']]) {
    for (const frame of frames(set, model)) assert.equal(stanceOf(model, frame, has)?.shape, 'stand', `${model} ${frame}`);
  }
  assert.ok(stanceOf('booth-friend', 'w3', has).up && !stanceOf('booth-friend', 'd3', has).up);
  assert.ok(stanceOf('friend-duck', 'walk.1.2', has).walk === 2);
});
