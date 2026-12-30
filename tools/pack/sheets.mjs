/** @file The sheets of one set: the pictures of all its models on as few pages as possible, and their shapes in one file. */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { decode, encode } from '../bake/png.mjs';
import { OLD_FORM } from './later.mjs';
import { packShape } from './shapes-packed.mjs';
import { shelves } from './shelves.mjs';

/** Every picture of a model: its cuts, where each is listed. `shade` pictures have one channel. */
function cutsOf(model) {
  const colour = [...Object.values(model.frames), ...(model.floor ? [model.floor] : [])].flat();
  return { colour, shade: model.casts ?? [] };
}

/** How many pixels of a shadow share a byte of its page. */
const BITS = 8;

/**
 * Puts the pictures of one kind on pages. Those of one channel are shadows: a bit a pixel, in a file an eighth as wide,
 * written as red, green and blue alike so that a browser leaves the numbers as they are.
 * @param {{ cut: import('../../src/contracts/picture.js').Cut, strip: ReturnType<typeof decode> }[]} wanted
 * @param {1|3} channels
 */
function lay(wanted, channels) {
  const unique = new Map();
  for (const entry of wanted) {
    entry.key = `${entry.name}:${entry.cut.x},${entry.cut.y}`;
    if (!unique.has(entry.key)) unique.set(entry.key, entry);
  }
  const list = [...unique.values()];
  if (!list.length) return { pages: [], placeOf: () => null };
  const { places, pages } = shelves(list.map((e) => e.cut));
  const wide = (p) => (channels === 3 ? p.w : p.w / BITS);
  const data = pages.map((p) => new Uint8Array(wide(p) * p.h * 3));
  list.forEach(({ cut, strip }, i) => {
    const { page, x, y } = places[i];
    for (let v = 0; v < cut.h; v++) {
      const from = ((cut.y + v) * strip.width + cut.x) * 3;
      const row = (y + v) * wide(pages[page]) * 3;
      if (channels === 3) data[page].set(strip.data.subarray(from, from + cut.w * 3), row + x * 3);
      else {
        for (let u = 0; u < cut.w; u++) {
          if (!strip.data[from + u * 3]) continue;
          const at = row + Math.floor((x + u) / BITS) * 3;
          for (let k = 0; k < 3; k++) data[page][at + k] |= 1 << ((x + u) % BITS);
        }
      }
    }
  });
  const at = new Map(list.map((e, i) => [e.key, places[i]]));
  return { pages: pages.map((p, i) => ({ ...p, png: encode(data[i], wide(p), p.h, 3, true) })), placeOf: (entry) => at.get(entry.key) };
}

/** What the pictures of a sheet take on the graphics chip: four bytes a pixel of colours, one bit of shadows. */
export const bytesOf = (sheet) =>
  sheet.pages.reduce((sum, p) => sum + p.w * p.h * 4, 0) + sheet.shades.reduce((sum, p) => sum + (p.w / BITS) * p.h, 0);

/** The sets of art/baked, each with its models. */
export function bakedSets(from) {
  if (!existsSync(from)) return new Map();
  const sets = readdirSync(from).filter((s) => statSync(`${from}/${s}`).isDirectory()).sort();
  return new Map(
    sets.map((set) => {
      const jsons = readdirSync(`${from}/${set}`).filter((f) => f.endsWith('.json')).sort();
      const beside = (f, end) => {
        const path = `${from}/${set}/${f.replace(/json$/, end)}`;
        return existsSync(path) ? readFileSync(path) : undefined;
      };
      const read = (f) => ({
        json: JSON.parse(readFileSync(`${from}/${set}/${f}`, 'utf8')),
        png: beside(f, 'png'),
        shape: beside(f, 'shape.bin'),
      });
      return [set, jsons.map(read)];
    }),
  );
}

/**
 * @param {string} set
 * @param {{ json: any, png?: Buffer, shape?: Buffer }[]} baked the models of this set
 * @returns `sheet`: a `SetSheet` (src/contracts/picture.js); `files`: name and bytes of its pages and of its shapes
 */
export function sheetsOf(set, baked) {
  const models = {};
  const wanted = { colour: [], shade: [] };
  for (const { json, png } of baked) {
    const model = structuredClone(json);
    models[model.name] = model;
    if (!png) continue; // a live model: shapes only
    const strip = decode(png);
    const cuts = cutsOf(model);
    for (const kind of ['colour', 'shade']) wanted[kind].push(...cuts[kind].map((cut) => ({ name: model.name, cut, strip })));
  }
  const files = [];
  const sheet = { set, pages: [], shades: [], models };
  for (const [kind, list, channels] of [['colour', sheet.pages, 3], ['shade', sheet.shades, 1]]) {
    const { pages, placeOf } = lay(wanted[kind], channels);
    const places = wanted[kind].map((entry) => placeOf(entry));
    pages.forEach(({ w, h, png }, i) => {
      const file = `${set}${kind === 'shade' ? '-shade' : ''}-${i}.png`;
      list.push({ file, w, h });
      files.push([file, png]);
    });
    wanted[kind].forEach(({ cut }, i) => Object.assign(cut, places[i]));
  }
  const shapes = baked.filter((b) => b.shape);
  const add = (key, file, form) => {
    const { list, bytes } = inOneFile(file, shapes.map(({ json, shape }) => [json.name, form(shape)]));
    sheet[key] = list;
    files.push([file, bytes]);
  };
  if (shapes.length) {
    add('packed', `${set}.shapes2.bin`, packShape);
    // A name of its own for the new form, so that an old version never takes one for the other.
    if (OLD_FORM.includes(set)) add('shapes', `${set}.shapes.bin`, (shape) => shape);
  }
  return { sheet, files };
}

/** The shapes of a set one after the other in one file, and where each begins. Each is whole fours of bytes. */
function inOneFile(file, models) {
  const at = {};
  let from = 0;
  for (const [name, bytes] of models) {
    at[name] = [from, bytes.length];
    from += bytes.length;
  }
  return { list: { file, at }, bytes: Buffer.concat(models.map(([, bytes]) => bytes)) };
}
