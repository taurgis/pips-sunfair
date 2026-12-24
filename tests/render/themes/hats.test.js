/** A hat of a theme goes through no ear: every picture and ride shape of a visitor who can wear one. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import pieces from '../../../art/models/themes/christmas.js';
import { visitor } from '../../../art/models/animals/visitor.js';
import { group } from '../../../art/kit/index.js';
import { headOf } from '../../../tools/bake/points.mjs';
import { takeApart } from '../../../tools/bake/triangles.mjs';
import { hatAt, HEADS } from '../../../src/render/themes/hats.js';

const hat = takeApart(pieces.find((piece) => piece.name === 'christmas-hat').frames.e()).position;

const key = (t, i) => Array.from({ length: 9 }, (_, k) => t[i + k].toFixed(5)).join();

/** The triangles of the ears: what is there with them and not without. */
function earsOf(full, without) {
  const rest = new Set();
  for (let i = 0; i < without.length; i += 9) rest.add(key(without, i));
  const ears = [];
  for (let i = 0; i < full.length; i += 9) if (!rest.has(key(full, i))) ears.push(...full.slice(i, i + 9));
  return new Float64Array(ears);
}

/** How often the closed surfaces of `t` go round the point p: 0 outside, 1 or more inside. */
function winding(t, p) {
  let sum = 0;
  for (let i = 0; i < t.length; i += 9) {
    const [a, b, c] = [0, 3, 6].map((k) => [t[i + k] - p[0], t[i + k + 1] - p[1], t[i + k + 2] - p[2]]);
    const [la, lb, lc] = [a, b, c].map((v) => Math.hypot(...v));
    const det = a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
    const dots = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
    sum += Math.atan2(det, la * lb * lc + dots(a, b) * lc + dots(b, c) * la + dots(c, a) * lb);
  }
  return sum / (2 * Math.PI);
}

/** How many corners of `a` lie within `b`. */
function within(a, b) {
  const low = [Infinity, Infinity, Infinity];
  const high = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < b.length; i++) {
    low[i % 3] = Math.min(low[i % 3], b[i]);
    high[i % 3] = Math.max(high[i % 3], b[i]);
  }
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
        const placed = hat.map((v, i) => v + [x, height, y][i % 3]);
        const cut = within(ears, placed) + within(unique(placed), earsOf(model.position, takeApart(bare[set][name]()).position));
        if (cut) bad.push(`${name}: ${cut}`);
      }
    }
    assert.deepEqual(bad, []);
  });
}
