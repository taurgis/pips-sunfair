import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { RIDES, THINGS } from '../../../src/shared/catalog/index.js';
import { root } from '../../helpers/files.mjs';

const filesOf = (folder) => readdirSync(join(root, 'src/shared/catalog', folder)).filter((name) => name !== 'index.js')
  .map((name) => name.slice(0, -3)).sort();
const far = ([a, b], [c, d]) => Math.sqrt((a - c) * (a - c) + (b - d) * (b - d));

test('every file is in the index, under its own name', () => {
  for (const [folder, index] of [['rides', RIDES], ['things', THINGS]]) {
    assert.deepEqual(Object.keys(index).sort(), filesOf(folder));
    for (const [kind, spec] of Object.entries(index)) assert.equal(spec.kind, kind);
  }
});

test('the yard of every ride: one and a half rounds, places apart, in front of the ride and inside the lot', () => {
  for (const { kind, w, h, front, seats, line, door, exit } of Object.values(RIDES)) {
    assert.ok(line.length >= Math.ceil(seats * 1.5), `${kind}: ${line.length} places for ${seats} seats`);
    line.forEach((place, i) => {
      const [x, y] = place;
      // Below the last row a strip is left to walk in.
      assert.ok(y >= front + 0.2 && y <= h - 0.42 + 1e-9, `${kind}: place ${i} at y ${y}`);
      assert.ok(x >= 0.51 - 1e-9 && x <= w - 0.15 + 1e-9, `${kind}: place ${i} at x ${x}`);
      for (let j = i + 1; j < line.length; j++) assert.ok(far(place, line[j]) >= 0.39 - 1e-9, `${kind}: ${i} and ${j}`);
      if (!i) return;
      const [u, v] = line[i - 1];
      assert.ok(u === x || v === y, `${kind}: step ${i} is aslant`);
      assert.ok(far(place, line[i - 1]) <= 0.39 + 1e-9, `${kind}: step ${i} is too long`);
    });
    assert.ok(far(door, line[0]) <= 0.25, `${kind}: the door`);
    assert.ok(line.every(([x]) => x - exit[0] >= 0.35 - 1e-9), `${kind}: the way out`);
  }
});

test('stalls have a friend and are two tiles; what may be put down without end has none', () => {
  for (const spec of Object.values(THINGS)) {
    assert.ok(Boolean(spec.friend) !== Boolean(spec.free), spec.kind);
    if (spec.friend) assert.ok(spec.serves && spec.spots === 4, spec.kind);
  }
});
