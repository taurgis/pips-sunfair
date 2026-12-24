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

test('a shadow is one bit a pixel, where its cut says', () => {
  let shadows = 0;
  for (const [set, baked] of sets) {
    const { sheet, files } = sheets.get(set);
    const pages = sheet.shades.map((page) => decode(files.find(([file]) => file === page.file)[1]));
    pages.forEach((page, i) => assert.equal(page.width * 8, sheet.shades[i].w, set));
    for (const { json, png } of baked) {
      if (!json.casts) continue;
      const strip = decode(png);
      json.casts.forEach((from, step) => {
        const to = sheet.models[json.name].casts[step];
        const page = pages[to.page];
        for (let v = 0; v < from.h; v++) {
          for (let u = 0; u < from.w; u++) {
            const wanted = strip.data[((from.y + v) * strip.width + from.x + u) * 3] ? 1 : 0;
            const x = to.x + u;
            const eight = page.data[((to.y + v) * page.width + (x >> 3)) * page.channels];
            if (((eight >> (x & 7)) & 1) !== wanted) assert.fail(`${json.name} ${step} at ${u},${v}`);
            shadows += wanted;
          }
        }
      });
    }
  }
  assert.ok(shadows > 1000, `${shadows}`);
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

// "Who may use how much picture memory" (docs/architecture.md section 8), in MB. A new set adds its share here and there.
// Where a set still holds work of the sketch, `now` is its limit, just above what it takes today: the package that
// finishes the set takes `now` away. The sleeping and the waking giants of later areas are counted below.
const SHARES = {
  common: { share: 3.5 },
  land: { share: 4.5 },
  pip: { share: 2 },
  visitors: { share: 7.5 },
  meadow: { share: 4 },
  garden: { share: 5, now: 5.1 },
  coaster: { share: 2 },
  'elephant-asleep': { share: 1 },
  'elephant-awake': { share: 2 },
  'giraffe-awake': { share: 2.5 },
  'goat-awake': { share: 2.5 },
  'octopus-awake': { share: 2.5 },
  'turtle-awake': { share: 2.5 },
  train: { share: 1 },
  secrets: { share: 1 },
  beach: { share: 4 },
  forest: { share: 4 },
  rocks: { share: 4 },
  snow: { share: 4 },
};
const asleep = (set) => set.endsWith('-asleep') && set !== 'elephant-asleep';

test('each set keeps to its share of the picture memory', () => {
  for (const set of sets.keys()) {
    if (asleep(set) || set.startsWith('theme-')) continue;
    const line = SHARES[set];
    assert.ok(line, `${set} has no share`);
    assert.ok(size(set) <= (line.now ?? line.share), `${set} ${size(set)}`);
  }
  const sum = (names) => names.reduce((total, set) => total + size(set), 0);
  const sleeping = sum([...sets.keys()].filter(asleep));
  assert.ok(sleeping <= 2.5, `the other giants asleep ${sleeping}`);
  // At most three themes are in memory at once: 3 MB together, 1 each.
  for (const set of [...sets.keys()].filter((s) => s.startsWith('theme-'))) assert.ok(size(set) <= 1, `${set} ${size(set)}`);
});

// The files of all shapes. What they take on the graphics chip is another limit, which the painter holds
// (docs/architecture.md section 8).
test('the files of the shapes keep to their limit', () => {
  const bytes = [...sets.values()].flat().reduce((total, b) => total + (b.shape?.length ?? 0), 0);
  assert.ok(bytes / MB <= 8, `shapes ${bytes / MB}`);
});
