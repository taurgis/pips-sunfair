/** @file Bakes one model and puts its files in art/baked/<set>/. */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { ROOT } from './models.mjs';
import { bake } from './one.mjs';

export const folder = (model) => `${ROOT}art/baked/${model.set}`;

/** The endings of the files that a model has. */
export const endsOf = (model) => (model.flat ? ['json', 'png'] : model.live ? ['json', 'shape.bin'] : ['json', 'png', 'shape.bin']);

/** One frame or point on a line, so that a change reads well. */
const text = (json) => {
  const lines = Object.entries(json).map(([key, value]) => {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return `  ${JSON.stringify(key)}: ${JSON.stringify(value)}`;
    const inner = Object.entries(value).map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)}`);
    return `  ${JSON.stringify(key)}: {\n${inner.join(',\n')}\n  }`;
  });
  return `{\n${lines.join(',\n')}\n}\n`;
};

/** @returns the size of the strip */
export function write(model) {
  const { json, png, shape, size } = bake(model);
  mkdirSync(folder(model), { recursive: true });
  const picture = `${folder(model)}/${model.name}.png`;
  if (png) writeFileSync(picture, png);
  else rmSync(picture, { force: true });
  if (shape) writeFileSync(`${folder(model)}/${model.name}.shape.bin`, shape);
  writeFileSync(`${folder(model)}/${model.name}.json`, text(json));
  return size;
}
