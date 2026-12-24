/** @file The sheets of one set: the pictures of all its models on as few pages as possible, and their shapes in one file. */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { decode, encode } from '../bake/png.mjs';
import { shelves } from './shelves.mjs';

/** Every picture of a model: its cuts, where each is listed. `shade` pictures have one channel. */
function cutsOf(model) {
  const colour = [...Object.values(model.frames), ...(model.floor ? [model.floor] : [])].flat();
  return { colour, shade: model.casts ?? [] };
}

/**
 * Puts the pictures of one kind on pages.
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
  const data = pages.map((p) => new Uint8Array(p.w * p.h * channels));
  list.forEach(({ cut, strip }, i) => {
    const { page, x, y } = places[i];
    for (let v = 0; v < cut.h; v++) {
      const from = ((cut.y + v) * strip.width + cut.x) * 3;
      const to = ((y + v) * pages[page].w + x) * channels;
      if (channels === 3) data[page].set(strip.data.subarray(from, from + cut.w * 3), to);
      else for (let u = 0; u < cut.w; u++) data[page][to + u] = strip.data[from + u * 3] ? 255 : 0;
    }
  });
  const at = new Map(list.map((e, i) => [e.key, places[i]]));
  return { pages: pages.map((p, i) => ({ ...p, png: encode(data[i], p.w, p.h, channels) })), placeOf: (entry) => at.get(entry.key) };
}

/** What the pictures of a sheet take on the graphics chip: four bytes a pixel of colours, one of shadows. */
export const bytesOf = (sheet) => sheet.pages.reduce((sum, p) => sum + p.w * p.h * 4, 0) + sheet.shades.reduce((sum, p) => sum + p.w * p.h, 0);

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
  const shapes = shapesOf(set, baked);
  if (shapes) {
    const { bytes, ...list } = shapes;
    sheet.shapes = list;
    files.push([list.file, bytes]);
  }
  return { sheet, files };
}

/** The `.shape.bin` files of a set, one after the other in one file, and where each begins. Each is whole fours of bytes. */
function shapesOf(set, baked) {
  const list = baked.filter((b) => b.shape);
  if (!list.length) return null;
  const at = {};
  let from = 0;
  for (const { json, shape } of list) {
    at[json.name] = [from, shape.length];
    from += shape.length;
  }
  return { file: `${set}.shapes.bin`, at, bytes: Buffer.concat(list.map((b) => b.shape)) };
}
