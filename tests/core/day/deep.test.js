import test from 'node:test';
import assert from 'node:assert/strict';
import { visitor } from '../../../art/models/animals/visitor.js';
import { takeApart } from '../../../tools/bake/triangles.mjs';
import { ANIMALS, DEEP } from '../../../src/shared/animals.js';

/** From nose to tail of the one that stands, turned to +z, whatever it wears. A line leaves room for 0.39 at most. */
function deepOf(animal) {
  let low = Infinity;
  let high = -Infinity;
  for (const [name, frame] of Object.entries(visitor(animal).frames)) {
    if (!name.endsWith('.stand.1')) continue;
    const mesh = takeApart(frame());
    for (let i = 2; i < mesh.position.length; i += 3) {
      low = Math.min(low, mesh.position[i]);
      high = Math.max(high, mesh.position[i]);
    }
  }
  return high - low;
}

test('how deep each animal is, is what its model says, and a place in a line has room for it', async () => {
  for (const name of ANIMALS) {
    const model = await import(`../../../art/models/animals/${name}.js`);
    const deep = deepOf(model[name]);
    assert.ok(Math.abs(DEEP[name] - Math.min(0.38, deep)) < 0.012 && DEEP[name] <= 0.38, `${name}: ${deep.toFixed(3)} and ${DEEP[name]}`);
  }
});
