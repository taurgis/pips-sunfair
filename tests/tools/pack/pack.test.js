import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { decode } from '../../../tools/bake/png.mjs';
import { readShape } from '../../../tools/bake/shapes.mjs';
import { unpackShape } from '../../../src/shared/shapes-packed.js';
import { shelves } from '../../../tools/pack/shelves.mjs';
import { bakedSets, bytesOf, sheetsOf } from '../../../tools/pack/sheets.mjs';
import { LATER_SETS, OLD_FORM, ON_DEMAND } from '../../../tools/pack/later.mjs';
import { root } from '../../helpers/files.mjs';
import { partOnly } from '../../helpers/part.mjs';

const MB = 1048576;
const all = bakedSets(join(root, 'art/baked'));
// Packing every set takes ten seconds: `npm run quick` packs these only, and verify all.
const SOME = ['common', 'meadow', 'garden', 'pip', 'coaster', 'elephant-asleep'];
const sets = partOnly(import.meta.url) ? new Map([...all].filter(([set]) => SOME.includes(set))) : all;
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

/** The bytes of one size of a shape: its points and its indices. */
const sizesOf = ({ head, data }) => Object.values(head.shapes).flatMap(({ lods }) => lods.flatMap(([pointsAt, count, cornersAt, used]) =>
  [data.subarray(pointsAt, pointsAt + count * 12), data.subarray(cornersAt, cornersAt + used * 2)]));
/** A shape without the places of its sizes, which differ once a size is written only once. */
const about = ({ head }) => ({
  ...head,
  shapes: Object.fromEntries(Object.entries(head.shapes).map(([name, { lods, ...rest }]) =>
    [name, { ...rest, counts: lods.map((l) => [l[1], l[3]]) }])),
});

test('the shapes of a set lie in one file, each where the sheet says, and unpack to the baked numbers', () => {
  for (const [set, baked] of sets) {
    const { sheet, files } = sheets.get(set);
    const shaped = baked.filter((b) => b.shape);
    if (!shaped.length) {
      assert.equal(sheet.packed, undefined, set);
      continue;
    }
    const bytes = files.find(([file]) => file === sheet.packed.file)[1];
    assert.equal(sheet.packed.file, `${set}.shapes2.bin`);
    assert.equal(Object.keys(sheet.packed.at).length, shaped.length, set);
    for (const { json, shape } of shaped) {
      const [from, length] = sheet.packed.at[json.name];
      assert.equal((from % 4) + (length % 4), 0, json.name);
      const sent = Buffer.from(bytes.subarray(from, from + length));
      assert.equal(sent.toString('latin1', 0, 4), 'PSH2', json.name);
      const read = readShape(Buffer.from(unpackShape(sent).buffer, sent.byteOffset, sent.length));
      const was = readShape(shape);
      assert.deepEqual(about(read), about(was), json.name);
      const [now, then] = [sizesOf(read), sizesOf(was)];
      assert.ok(now.length === then.length && now.every((part, i) => part.equals(then[i])), json.name);
    }
  }
});

test('the sets that a version from before may ask for are also sent as they were, under the old name', () => {
  for (const [set, baked] of sets) {
    const { sheet, files } = sheets.get(set);
    if (!OLD_FORM.includes(set)) {
      assert.equal(sheet.shapes, undefined, set);
      continue;
    }
    assert.equal(sheet.shapes.file, `${set}.shapes.bin`);
    const bytes = files.find(([file]) => file === sheet.shapes.file)[1];
    for (const { json, shape } of baked.filter((b) => b.shape)) {
      const [from, length] = sheet.shapes.at[json.name];
      assert.ok(bytes.subarray(from, from + length).equals(shape), json.name);
      // The reader of today leaves such a file as it is.
      assert.ok(Buffer.from(unpackShape(Uint8Array.from(shape))).equals(shape), json.name);
    }
  }
});

// "Who may use how much picture memory" (docs/architecture.md section 8), in MB. A new set adds its share here and there.
// Where a set still holds work of the sketch, `now` is its limit, just above what it takes today: the package that
// finishes the set takes `now` away. The sleeping and the waking giants of later areas are counted below.
const SHARES = {
  common: { share: 3.5 },
  land: { share: 4.5 },
  pip: { share: 1.45 },
  'pip-low': { share: 1.05 },
  visitors: { share: 5 },
  meadow: { share: 2.5 },
  garden: { share: 2 },
  'chair-swing': { share: 1 },
  'story-corner': { share: 1 },
  'swing-boat': { share: 1 },
  'lily-boats': { share: 1 },
  'moon-ferry': { share: 1 },
  coaster: { share: 1 },
  'elephant-asleep': { share: 1 },
  'elephant-awake': { share: 2 },
  'giraffe-awake': { share: 2.5 },
  'goat-awake': { share: 2.5 },
  'octopus-awake': { share: 2.5 },
  'turtle-awake': { share: 2.5 },
  train: { share: 0.25 },
  // Shapes only: the finer figures beside the child on a ride.
  near: { share: 0 },
  secrets: { share: 1 },
  beach: { share: 3 },
  forest: { share: 4 },
  rocks: { share: 2 },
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
  // At most three themes are in memory at once: 1.5 MB together, 0.5 each.
  for (const set of [...sets.keys()].filter((s) => s.startsWith('theme-'))) assert.ok(size(set) <= 0.5, `${set} ${size(set)}`);
});

// What the pictures and shapes cost is mostly the download: GitHub Pages sends each file compressed. What they take on
// the graphics chip is another limit (docs/architecture.md section 8).
/** The five largest sets by `bytes` of a set, for whoever turns a limit red. */
const largest = (bytes) =>
  [...sets.keys()].map((set) => [set, bytes(set)]).sort((a, b) => b[1] - a[1]).slice(0, 5)
    .map(([set, n]) => `${set} ${(n / MB).toFixed(2)}`).join(', ');
/** Of the sets that are downloaded on the first visit. */
const total = (bytes) => [...sets.keys()].filter((set) => !LATER_SETS.includes(set) && !ON_DEMAND.includes(set))
  .reduce((sum, set) => sum + bytes(set), 0) / MB;
/** And of the sets that are fetched later and then kept. */
const later = (bytes) => ON_DEMAND.reduce((sum, set) => sum + (sets.has(set) ? bytes(set) : 0), 0) / MB;

test('what stays out of the download is what no park of this version draws', () => {
  assert.deepEqual([...LATER_SETS].sort(), ['beach', 'forest', 'giraffe-awake', 'goat-awake', 'octopus-awake', 'rocks', 'snow', 'turtle-awake']);
});

/** The files of a set that this version asks for: not the old form of its shapes, which is for a version from before. */
const asked = (set) => sheets.get(set).files.filter(([file]) => !file.endsWith('.shapes.bin'));

// The sets `near` (the finer figures beside the child on a ride) among them. What is sent has its limit in the next test.
test('the files of the shapes keep to their limit', () => {
  const shapes = (set) => asked(set).filter(([file]) => file.endsWith('.shapes2.bin')).reduce((sum, [, bytes]) => sum + bytes.length, 0);
  assert.ok(total(shapes) <= 10.5, `shapes ${total(shapes).toFixed(2)} MB of 10.5, the largest: ${largest(shapes)}`);
});

test('pictures and shapes together keep to their limit as they are sent', () => {
  const sent = new Map([...sheets.keys()].map((set) => [set, asked(set).reduce((sum, [, bytes]) => sum + gzipSync(bytes).length, 0)]));
  const of = (set) => sent.get(set);
  assert.ok(total(of) <= 6.3, `sent ${total(of).toFixed(2)} MB of 6.3, the largest: ${largest(of)}`);
  // What is fetched later and kept has a limit of its own, so that it does not grow unseen.
  assert.ok(total(of) + later(of) <= 7, `kept ${(total(of) + later(of)).toFixed(2)} MB of 7`);
});
