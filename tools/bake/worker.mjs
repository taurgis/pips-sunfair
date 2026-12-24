/** @file One of the helpers of a full bake: takes names, writes their files. */
import { parentPort } from 'node:worker_threads';
import { loadModels } from './models.mjs';
import { write } from './write.mjs';

const models = await loadModels();
parentPort.on('message', (name) => {
  try {
    parentPort.postMessage({ name, size: write(models.get(name)) });
  } catch (error) {
    parentPort.postMessage({ name, error: error.stack });
  }
});
