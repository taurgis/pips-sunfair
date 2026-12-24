/**
 * @file Green and decoration: enough to put down, each with room round it, shade givers that are told apart by their
 * shape alone, and places for a theme to hang something.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { THINGS } from '../../../../src/shared/catalog/index.js';
import { WILD } from '../../../../src/shared/catalog/land.js';
import { loadModels } from '../../../../tools/bake/models.mjs';
import { takeApart } from '../../../../tools/bake/triangles.mjs';
import { root } from '../../../helpers/files.mjs';

const models = await loadModels();
/** What package T2 makes: the things whose model lies in its two folders. */
const mine = Object.values(THINGS).map((spec) => ({ spec, model: models.get(spec.kind) }))
  .filter(({ model }) => /art[\\/]models[\\/](green|decor)[\\/]/.test(model?.file ?? ''));
const baked = (model) => JSON.parse(readFileSync(`${root}/art/baked/${model.set}/${model.name}.json`, 'utf8'));

/** The part of the ground that something higher than a visitor covers, seen from above, in tiles. */
function roof(mesh) {
  const CELL = 1 / 32, covered = new Set(), p = mesh.position;
  for (let t = 0; t < p.length; t += 9) {
    const corners = [0, 3, 6].map((c) => [p[t + c], p[t + c + 1], p[t + c + 2]]);
    if (corners.some(([, height]) => height < 0.65)) continue;
    for (let a = 0; a <= 6; a++) {
      for (let b = 0; a + b <= 6; b++) {
        const part = [(6 - a - b) / 6, a / 6, b / 6];
        const at = (k) => corners.reduce((sum, corner, i) => sum + corner[k] * part[i], 0);
        covered.add(`${Math.floor(at(0) / CELL)},${Math.floor(at(2) / CELL)}`);
      }
    }
  }
  return covered.size * CELL * CELL;
}

test('there are at least 25 things of green and decoration to put down, and each is free', () => {
  assert.ok(mine.length >= 25, `${mine.length}`);
  for (const { spec } of mine) assert.ok(spec.free, spec.kind);
});

test('a thing keeps to its tile, and what also grows by itself to the width that the park reckons with', () => {
  for (const { spec, model } of mine) {
    const { outline } = baked(model);
    const wild = WILD[spec.kind];
    if (wild) {
      const radius = Math.max(...outline.map(([x, y]) => Math.hypot(x, y)));
      assert.ok(radius <= wild.wide + 0.1, `${spec.kind}: radius ${radius.toFixed(2)}`);
    } else {
      const side = Math.max(...outline.map(([x, y]) => Math.max(Math.abs(x), Math.abs(y))));
      assert.ok(side <= 0.55 + 1e-9, `${spec.kind}: reaches ${side}`);
    }
  }
});

test('what gives shade has a roof over a visitor, and what gives none has hardly one', () => {
  for (const { spec, model } of mine) {
    const over = roof(takeApart(model.frames.e ? model.frames.e() : Object.values(model.frames)[0]()));
    if (spec.helps?.includes('hot')) assert.ok(over >= 0.4, `${spec.kind}: ${over.toFixed(2)} of shade`);
    else assert.ok(over <= 0.32, `${spec.kind}: ${over.toFixed(2)} over a visitor`);
  }
});

test('trees, lamps, fences and the bandstand have places to hang decoration', () => {
  const dressed = ['tree', 'tree2', 'pink', 'willow', 'stonepine', 'spruce', 'lantern', 'lights', 'fence', 'bandstand'];
  for (const kind of dressed) {
    const { hang } = baked(models.get(kind));
    assert.ok(hang && Object.values(hang).some((list) => list.length), kind);
  }
});

test('a fence and a hedge have a piece for every turn, and each side of it reaches the edge of the tile', () => {
  const ways = { n: [2, -1], e: [0, 1], s: [2, 1], w: [0, -1] };
  const pieces = { e: 'we', n: 'ns', ne: 'ne', se: 'se', sw: 'sw', nw: 'nw', x: 'nesw' };
  for (const kind of ['fence', 'hedge']) {
    const { frames } = models.get(kind);
    assert.deepEqual(Object.keys(frames), Object.keys(pieces), kind);
    for (const [frame, sides] of Object.entries(pieces)) {
      const { position } = takeApart(frames[frame]());
      for (const [side, [axis, sign]] of Object.entries(ways)) {
        let far = 0;
        for (let i = axis; i < position.length; i += 3) far = Math.max(far, position[i] * sign);
        if (sides.includes(side)) assert.ok(far >= 0.45 && far <= 0.52, `${kind} ${frame}: ${side} reaches ${far.toFixed(2)}`);
        else assert.ok(far <= 0.22, `${kind} ${frame}: nothing should reach ${side}, ${far.toFixed(2)}`);
      }
    }
  }
});
