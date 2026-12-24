import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { decode } from '../../../tools/bake/png.mjs';
import { readShape } from '../../../tools/bake/shapes.mjs';
import { shelves } from '../../../tools/pack/shelves.mjs';
import { bakedSets, bytesOf, sheetsOf } from '../../../tools/pack/sheets.mjs';
import { root } from '../../helpers/files.mjs';

const MB = 1048576;
const sets = bakedSets(join(root, 'art/baked'));
const sheets = new Map([...sets].map(([set, baked]) => [set, sheetsOf(set, baked)]));
const size = (set) => bytesOf(sheets.get(set)?.sheet ?? { pages: [], shades: [] }) / MB;

test('boxes on a page do not lie over each other', () => {
  const boxes = Array.from({ length: 300 }, (_, i) => ({ w: 1 + ((i * 37) % 97), h: 1 + ((i * 53) % 71) }));
  const { places, pages } = shelves(boxes);
  const taken = pages.map((p) => new Uint8Array(p.w * p.h));
  boxes.forEach(({ w, h }, i) => {
    const { page, x, y } = places[i];
    assert.ok(x + w <= pages[page].w && y + h <= pages[page].h);
    for (let v = y; v < y + h; v++) {
      for (let u = x; u < x + w; u++) assert.equal(taken[page][v * pages[page].w + u]++, 0);
    }
  });
});

test('a sheet holds the pixels of the strip where its cuts say', () => {
  const baked = sets.get('common');
  const { sheet, files } = sheets.get('common');
  const pages = new Map(files.filter(([file]) => file.endsWith('.png')).map(([file, bytes]) => [file, decode(bytes)]));
  for (const { json, png } of baked) {
    if (!png) continue; // a live model has no pictures
    const strip = decode(png);
    for (const [frame, three] of Object.entries(json.frames)) {
      three.forEach((from, level) => {
        const to = sheet.models[json.name].frames[frame][level];
        const page = pages.get(sheet.pages[to.page].file);
        for (let v = 0; v < from.h; v++) {
          const a = strip.data.subarray(((from.y + v) * strip.width + from.x) * 3, ((from.y + v) * strip.width + from.x + from.w) * 3);
          const b = page.data.subarray(((to.y + v) * page.width + to.x) * 3, ((to.y + v) * page.width + to.x + to.w) * 3);
          assert.deepEqual(b, a, `${json.name} ${frame} ${level}`);
        }
      });
    }
  }
});

test('the shapes of a set lie in one file, each where the sheet says', () => {
  for (const [set, baked] of sets) {
    const { sheet, files } = sheets.get(set);
    const shaped = baked.filter((b) => b.shape);
    if (!shaped.length) {
      assert.equal(sheet.shapes, undefined, set);
      continue;
    }
    const bytes = files.find(([file]) => file === sheet.shapes.file)[1];
    assert.equal(Object.keys(sheet.shapes.at).length, shaped.length, set);
    for (const { json, shape } of shaped) {
      const [from, length] = sheet.shapes.at[json.name];
      assert.equal((from % 4) + (length % 4), 0, json.name);
      assert.ok(bytes.subarray(from, from + length).equals(shape), json.name);
      assert.equal(readShape(bytes.subarray(from, from + length)).head.name, json.name);
    }
  }
});

// The shares of docs/architecture.md section 8, in MB. A package that adds a set adds its share here.
test('each set keeps to its share of the picture memory', () => {
  const awake = [...sets.keys()].filter((s) => s.endsWith('-awake'));
  const asleep = [...sets.keys()].filter((s) => s.endsWith('-asleep'));
  assert.ok(size('common') <= 4, `common ${size('common')}`);
  assert.ok(size('land') <= 5, `land ${size('land')}`);
  assert.ok(size('visitors') <= 8, `visitors ${size('visitors')}`);
  assert.ok(size('coaster') <= 4, `coaster ${size('coaster')}`);
  for (const set of ['meadow', 'garden', 'beach', 'forest']) assert.ok(size(set) <= 10, `${set} ${size(set)}`);
  for (const set of awake) assert.ok(size(set) <= 8, `${set} ${size(set)}`);
  // The elephant: only what stands still is a picture, the rest is drawn live.
  assert.ok(size('elephant-awake') <= 4, `elephant awake ${size('elephant-awake')}`);
  assert.ok(size('elephant-asleep') <= 1.5, `elephant asleep ${size('elephant-asleep')}`);
  const sleeping = asleep.reduce((sum, set) => sum + size(set), 0);
  assert.ok(sleeping <= 5, `the sleeping giants ${sleeping}`);
  // A theme has a set of its own, `theme-<name>`. At most three are in memory at once: 3 MB together, 1 each.
  for (const set of [...sets.keys()].filter((s) => s.startsWith('theme-'))) assert.ok(size(set) <= 1, `${set} ${size(set)}`);
});
