import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadModels } from '../../../tools/bake/models.mjs';
import { bake } from '../../../tools/bake/one.mjs';
import { limitsOf, readShape } from '../../../tools/bake/shapes.mjs';
import { simplify } from '../../../tools/bake/simplify.mjs';
import { folder } from '../../../tools/bake/write.mjs';
import { partOnly } from '../../helpers/part.mjs';

const models = await loadModels();

/** A flat square of `n` by `n` little squares. */
function sheet(n) {
  const points = [];
  const triangles = [];
  for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) points.push(x / n, 0, y / n);
  const at = (x, y) => y * (n + 1) + x;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      for (const v of [
        [at(x, y), at(x, y + 1), at(x + 1, y)],
        [at(x + 1, y), at(x, y + 1), at(x + 1, y + 1)],
      ])
        triangles.push({ v, key: 'a' });
    }
  }
  return { points, triangles };
}

test('a flat square keeps its corners with a few triangles', () => {
  const { points, triangles } = sheet(8);
  const [few] = simplify(points, triangles, [8]);
  assert.ok(few.length <= 8, `${few.length}`);
  const used = few.flatMap((f) => f.v).map((i) => [points[i * 3], points[i * 3 + 2]].join());
  for (const corner of ['0,0', '1,0', '0,1', '1,1']) assert.ok(used.includes(corner), corner);
});

test('every shape has three sizes within the limits of its model, with good points', () => {
  for (const model of models.values()) {
    if (model.flat) continue;
    const { head, data } = readShape(readFileSync(`${folder(model)}/${model.name}.shape.bin`));
    assert.equal(head.name, model.name);
    for (const [key, shape] of Object.entries(head.shapes)) {
      const [most] = limitsOf(Infinity, model.ride, shape.head ? 'body' : model.live && 'live');
      assert.equal(shape.lods.length, 3);
      shape.lods.forEach(([from, count, indices, used], size) => {
        const where = `${model.name} ${key} ${size}`;
        assert.ok(used > 0 && used % 3 === 0, where);
        assert.ok(used / 3 <= most, `${where}: ${used / 3} triangles`);
        if (size) assert.ok(used <= shape.lods[size - 1][3], where);
        for (let i = 0; i < used; i++) assert.ok(data.readUInt16LE(indices + i * 2) < count, where);
        assert.ok(from + count * 12 <= data.length, where);
      });
    }
  }
});

test('the shapes in the repository are what a bake makes now, and the parts have their numbers', () => {
  const committed = (name) => readFileSync(`${folder(models.get(name))}/${name}.shape.bin`);
  // The rabbit alone takes ten seconds: `npm run quick` leaves its bake to verify and reads the committed file.
  for (const name of partOnly(import.meta.url) ? ['pip', 'bench'] : ['rabbit', 'pip', 'bench']) {
    assert.ok(bake(models.get(name)).shape.equals(committed(name)), name);
  }
  const { head, data } = readShape(committed('rabbit'));
  const [from, count] = head.shapes['0.stand'].lods[0];
  const parts = new Set(Array.from({ length: count }, (_, i) => data.readUInt8(from + i * 12 + 6)));
  assert.deepEqual([...parts].sort(), [0, 1, 2]);
});
