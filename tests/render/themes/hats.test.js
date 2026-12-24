/** A hat of a theme goes through no ear: every picture and ride shape of a visitor who can wear one, in every theme. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import christmas from '../../../art/models/themes/christmas.js';
import halloween from '../../../art/models/themes/halloween.js';
import { visitor } from '../../../art/models/animals/visitor.js';
import { group } from '../../../art/kit/index.js';
import { headOf } from '../../../tools/bake/points.mjs';
import { takeApart } from '../../../tools/bake/triangles.mjs';
import { hatAt, HEADS } from '../../../src/render/themes/hats.js';
import { bounds, winding } from './solid.js';

const hats = [...christmas, ...halloween].filter((piece) => piece.name.endsWith('-hat'))
  .map((piece) => [piece.name, takeApart(piece.frames.e()).position]);

const key = (t, i) => Array.from({ length: 9 }, (_, k) => t[i + k].toFixed(5)).join();

/** The triangles of the ears: what is there with them and not without. */
function earsOf(full, without) {
  const rest = new Set();
  for (let i = 0; i < without.length; i += 9) rest.add(key(without, i));
  const ears = [];
  for (let i = 0; i < full.length; i += 9) if (!rest.has(key(full, i))) ears.push(...full.slice(i, i + 9));
  return new Float64Array(ears);
}

/** How many corners of `a` lie within `b`. */
function within(a, b) {
  const { low, high } = bounds(b);
  let count = 0;
  for (let i = 0; i < a.length; i += 3) {
    const p = [a[i], a[i + 1], a[i + 2]];
    if (p.every((v, k) => v > low[k] && v < high[k]) && Math.abs(winding(b, p)) > 0.5) count++;
  }
  return count;
}

const unique = (t) => {
  const seen = new Map();
  for (let i = 0; i < t.length; i += 3) seen.set(`${t[i].toFixed(4)},${t[i + 1].toFixed(4)},${t[i + 2].toFixed(4)}`, [t[i], t[i + 1], t[i + 2]]);
  return new Float64Array([...seen.values()].flat());
};

/** One look with a hat (ears are the same on all), one way of each posture and the ride shapes. No slide: no hats. */
const chosen = (frames) => Object.keys(frames).filter((name) => name[0] === '1' && !name.includes('slide')
  && !/\.[123]$|\.[123]\.\d$/.test(name));

for (const animal of Object.keys(HEADS)) {
  test(`${animal}: a hat goes through no ear`, async () => {
    const form = (await import(`../../../art/models/animals/${animal}.js`))[animal];
    if (!form.ear) return;
    const whole = visitor(form);
    const bare = visitor({ ...form, ear: { ...form.ear, shape: () => group() } });
    const bad = [];
    for (const set of ['frames', 'shapes']) {
      for (const name of chosen(whole[set])) {
        const model = takeApart(whole[set][name]());
        const head = headOf(model.markers);
        const ears = unique(earsOf(model.position, takeApart(bare[set][name]()).position));
        assert.ok(ears.length, `${name} has ears`);
        const [x, y, height] = hatAt(head, HEADS[animal], []);
        const bareEars = earsOf(model.position, takeApart(bare[set][name]()).position);
        for (const [theme, hat] of hats) {
          const placed = hat.map((v, i) => v + [x, height, y][i % 3]);
          const cut = within(ears, placed) + within(unique(placed), bareEars);
          if (cut) bad.push(`${theme}, ${name}: ${cut}`);
        }
      }
    }
    assert.deepEqual(bad, []);
  });
}
