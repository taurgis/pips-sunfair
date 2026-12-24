/** @file Finds the models: every file under art/models whose default export is one model or a list of them. */
import { readdirSync, statSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { relative } from 'node:path';

export const ROOT = fileURLToPath(new URL('../../', import.meta.url));

const files = (dir) =>
  readdirSync(dir)
    .sort()
    .flatMap((name) => (statSync(`${dir}/${name}`).isDirectory() ? files(`${dir}/${name}`) : [`${dir}/${name}`]));

const isModel = (m) => !!m && typeof m.name === 'string' && typeof m.set === 'string' && !!m.frames;

/** All models, by name, each with the file that made it. */
export async function loadModels(dir = `${ROOT}art/models`) {
  const found = new Map();
  for (const file of files(dir).filter((f) => f.endsWith('.js'))) {
    const made = (await import(pathToFileURL(file).href)).default;
    for (const model of [made].flat().filter(isModel)) {
      if (found.has(model.name)) throw new Error(`two models are called ${model.name}`);
      found.set(model.name, { ...model, file: relative(ROOT, file) });
    }
  }
  return found;
}
