/**
 * @file `npm run clip`: does anybody walk through anybody or anything? Every count has to be zero. The parks
 * are in jobs.mjs, shared out over the processors. `npm run clip -- fairs` measures one part alone.
 */
import { availableParallelism } from 'node:os';
import { isMainThread, parentPort, Worker } from 'node:worker_threads';
import { JOBS, run } from './jobs.mjs';

if (isMainThread) await main();
else parentPort?.on('message', (n) => parentPort?.postMessage({ n, found: run(JOBS[n]) }));

/** Hands the jobs out to the workers, one at a time each. @returns {Promise<any[]>} what each job found */
async function share(wanted) {
  const found = [];
  let next = 0;
  /* One worker asks for the next job until none is left. */
  const serve = (worker) => new Promise((done, failed) => {
    const hand = () => {
      if (next < wanted.length) {
        worker.postMessage(wanted[next++]);
        return;
      }
      worker.terminate();
      done(undefined);
    };
    worker.on('message', (message) => {
      found[message.n] = message.found;
      hand();
    });
    worker.on('error', failed);
    hand();
  });
  await Promise.all(Array.from({ length: Math.min(availableParallelism(), wanted.length) }, () => serve(new Worker(new URL(import.meta.url)))));
  return found;
}

async function main() {
  const only = process.argv[2];
  const started = Date.now();
  const all = await share(JOBS.map((job, n) => n).filter((n) => !only || JOBS[n].part === only));
  const sum = { parks: 0, visitors: 0, looks: 0, near: 0, inside: 0, step: 0, line: 0, changed: 0, closest: 9 };
  const examples = [];
  for (const found of all.filter(Boolean)) {
    for (const key of ['parks', 'visitors', 'looks', 'near', 'inside', 'step', 'line', 'changed']) sum[key] += found[key];
    sum.closest = Math.min(sum.closest, found.closest);
    examples.push(...found.examples);
  }
  console.log(`clip: ${sum.parks} days, ${sum.visitors} visitors, ${sum.looks} looks in ${Math.round((Date.now() - started) / 1000)} s`);
  console.log(`  two bodies nearer than 0.295 tile: ${sum.near} (closest ${sum.closest.toFixed(3)})`);
  console.log(`  inside a ride, stall, tree or thing: ${sum.inside}`);
  console.log(`  further than a step in a tick: ${sum.step}`);
  console.log(`  overtaking in a line: ${sum.line}`);
  console.log(`  different before a change: ${sum.changed}`);
  for (const text of examples.slice(0, 20)) console.log(`    ${text}`);
  if (sum.near || sum.inside || sum.step || sum.line || sum.changed) process.exit(1);
}
