/** @file What the gallery shows: every baked model, its pictures and shapes. Read from art/, never changed. */
import { isModel } from '../bake/is-model.mjs';

const found = import.meta.glob('../../art/baked/*/*.json', { eager: true, import: 'default' });
const strips = import.meta.glob('../../art/baked/*/*.png', { eager: true, query: '?url', import: 'default' });
const shapes = import.meta.glob('../../art/baked/*/*.shape.bin', { eager: true, query: '?url', import: 'default' });

const beside = (path, end) => path.replace(/\.json$/, end);

/** name → `{ json, strip, shape }`, the last two as addresses. */
export const BAKED = new Map(
  Object.entries(found)
    .map(([path, json]) => [json.name, { json, strip: strips[beside(path, '.png')], shape: shapes[beside(path, '.shape.bin')] }])
    .sort(([a], [b]) => a.localeCompare(b)),
);

/** set → the names in it. */
export const SETS = new Map();
for (const [name, { json }] of BAKED) SETS.set(json.set, [...(SETS.get(json.set) ?? []), name]);

/** The model files, for what only the shapes in space can tell: the other three sides. Loaded when asked for. */
export async function models() {
  const made = await Promise.all(Object.values(import.meta.glob('../../art/models/**/*.js')).map((load) => load()));
  const list = made.flatMap((m) => [m.default ?? []].flat()).filter(isModel);
  return new Map(list.map((m) => [m.name, { frames: {}, ...m }]));
}

/** The frame that stands still. */
export const stillOf = (json) => (json.frames.e ? 'e' : Object.keys(json.frames)[0]);

/**
 * What a model takes on the graphics chip as the game packs it: four bytes for a pixel of a picture, one for a shadow.
 */
export function bytesOf(json) {
  const area = (cuts) => cuts.reduce((sum, c) => sum + c.w * c.h, 0);
  const pictures = [...Object.values(json.frames).flat(), ...(json.floor ?? [])];
  return { pictures: area(pictures) * 4, shadows: area(json.casts ?? []) };
}
