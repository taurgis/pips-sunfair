import test from 'node:test';
import assert from 'node:assert/strict';
import { ALONG_PROGRAMS, LAND_UNDER } from '../../../src/render/along/shaders.js';
import { loadModels } from '../../../tools/bake/models.mjs';
import { takeApart } from '../../../tools/bake/triangles.mjs';

/** So far apart two flat things must lie, in tiles, or the card of a device cannot tell which is on top. */
const APART = 0.015;

test('riding along, the land is drawn under 0, where its number says', () => {
  assert.ok(ALONG_PROGRAMS.land[0].includes(`vec4(vW.x, ${-LAND_UNDER}, vW.y, 1.0)`));
  assert.ok(LAND_UNDER >= APART);
});

test('no top of a floor could change places with the land', async () => {
  const near = [];
  const looked = [];
  for (const [name, { live, frames }] of await loadModels()) {
    // What moves is placed by its ride, not by the ground.
    const [first] = live ? [] : Object.values(frames ?? {});
    const object = first?.();
    if (!object?.isObject3D) continue; // a picture that is drawn flat has no faces
    object.updateMatrixWorld(true);
    const floors = [];
    object.traverse((part) => part.userData.floor && floors.push(part));
    for (const floor of floors) {
      const { position, flags } = takeApart(floor);
      looked.push(name);
      for (let t = 0; t < flags.length; t++) {
        const [ax, ah, ay, bx, bh, by, cx, ch, cy] = position.slice(t * 9, t * 9 + 9);
        const flat = Math.abs(ah - bh) < 1e-4 && Math.abs(ah - ch) < 1e-4;
        // Only a face that looks up can be seen from above.
        const up = (by - ay) * (cx - ax) - (bx - ax) * (cy - ay) > 1e-6;
        if (flat && up && Math.abs(ah + LAND_UNDER) < APART) near.push(`${name} at ${ah.toFixed(4)}`);
      }
    }
  }
  assert.ok(looked.includes('chair-swing') && looked.length > 10, `${looked}`);
  assert.deepEqual([...new Set(near)], []);
});

test('far off, the small things of the ground fade, dry and wet, and the eyes near by see them all', () => {
  for (const name of ['land', 'landWet']) {
    const text = ALONG_PROGRAMS[name][1];
    // Nothing fades where one pixel of the ride covers one or two of the park.
    assert.ok(text.includes('far_ = smoothstep(1.5, 3.5,'), name);
    assert.ok(text.split('far_').length > 12, name);
  }
});
