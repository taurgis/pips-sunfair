#!/usr/bin/env node
/**
 * @file `npm run bake [name ...]` bakes these models, or all. `npm run bake -- --check` finds pictures that are out of
 * date, missing or left over, without drawing anything.
 */
import { once } from 'node:events';
import { existsSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { Worker } from 'node:worker_threads';
import { loadModels, ROOT } from './models.mjs';
import { sourceOf } from './one.mjs';
import { folder, write } from './write.mjs';

const args = process.argv.slice(2);
const check = args.includes('--check');
const names = args.filter((a) => !a.startsWith('--'));
const models = await loadModels();
const unknown = names.filter((n) => !models.has(n));
if (unknown.length) {
  console.error(`no such model: ${unknown.join(', ')}`);
  process.exit(1);
}
const wanted = names.length ? names : [...models.keys()];

/** Baked files that no model made. */
function leftovers() {
  const root = `${ROOT}art/baked`;
  if (!existsSync(root)) return [];
  const sets = readdirSync(root).filter((s) => statSync(`${root}/${s}`).isDirectory());
  return sets.flatMap((set) =>
    readdirSync(`${root}/${set}`)
      .filter((file) => models.get(file.slice(0, file.indexOf('.')))?.set !== set)
      .map((file) => `${root}/${set}/${file}`),
  );
}

function stale(name) {
  const model = models.get(name);
  const file = `${folder(model)}/${name}.json`;
  const files = model.flat ? ['json', 'png'] : ['json', 'png', 'shape.bin'];
  if (!files.every((end) => existsSync(`${folder(model)}/${name}.${end}`))) return 'not baked';
  return JSON.parse(readFileSync(file, 'utf8')).source === sourceOf(model) ? null : 'out of date';
}

/** Many models at once: each helper takes the next name when it is free. */
async function inParallel(list) {
  const queue = [...list];
  const failed = [];
  const helper = async () => {
    const worker = new Worker(new URL('./worker.mjs', import.meta.url));
    while (queue.length) {
      worker.postMessage(queue.shift());
      const [{ name, error }] = await once(worker, 'message');
      if (error) failed.push(`${name}: ${error}`);
    }
    await worker.terminate();
  };
  await Promise.all(Array.from({ length: Math.min(list.length, availableParallelism()) }, helper));
  return failed;
}

const started = Date.now();
if (check) {
  const wrong = wanted.map((n) => [n, stale(n)]).filter(([, why]) => why);
  const extra = names.length ? [] : leftovers();
  for (const [name, why] of wrong) console.error(`${name}: ${why} (npm run bake ${name})`);
  for (const file of extra) console.error(`${file.slice(ROOT.length)}: no model makes this (npm run bake removes it)`);
  if (wrong.length || extra.length) process.exit(1);
  console.log(`bake: ${wanted.length} models up to date (${((Date.now() - started) / 1000).toFixed(1)} s)`);
} else {
  let failed = [];
  if (wanted.length > 3) failed = await inParallel(wanted);
  else for (const name of wanted) write(models.get(name));
  if (!names.length) for (const file of leftovers()) rmSync(file);
  for (const line of failed) console.error(line);
  console.log(`bake: ${wanted.length - failed.length} models in ${((Date.now() - started) / 1000).toFixed(1)} s`);
  if (failed.length) process.exit(1);
}
