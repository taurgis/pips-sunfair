/** 420 visitors: the whole day in a worker, on the page in one go, and on the page in steps of 4 ms a picture. */
import { plan } from '../docs/reference/park/site/js/big-rules.js';
import { dayInput, makePark } from './sketch.js';
import { ms, nextFrame, paced } from './frames.js';

async function inWorker(park) {
  const worker = new Worker(new URL('./day-worker.js', import.meta.url));
  try {
    const got = { answer: null };
    const before = performance.now();
    worker.onerror = (event) => {
      got.answer = { error: event.message || 'the worker did not start' };
    };
    worker.onmessage = ({ data }) => {
      got.answer = { ...data, round: performance.now() - before };
    };
    worker.postMessage(dayInput(park));
    let longest = 0, last = performance.now();
    while (!got.answer) {
      const now = await nextFrame();
      longest = Math.max(longest, now - last);
      last = now;
      if (now - before > 60000) throw new Error('the worker gave no answer in a minute');
    }
    if (got.answer.error) throw new Error(got.answer.error);
    return { ...got.answer, longest };
  } finally {
    worker.terminate();
  }
}

export async function daySection({ note }) {
  const park = makePark();
  await paced(10, () => {});
  try {
    const w = await inWorker(park);
    note(`in a worker (no modules): ${ms(w.ms)} for ${w.result.guests.length} visitors, ${ms(w.round)} there and back, `
      + `longest gap between pictures meanwhile ${ms(w.longest)}`);
  } catch (error) {
    note(`in a worker: ERROR ${error.message}`);
  }
  await paced(2, () => {});
  const { input, options } = dayInput(park);
  const before = performance.now();
  const result = plan(input, options).end();
  note(`on the page in one go: ${ms(performance.now() - before)} for ${result.guests.length} visitors`);
  const maker = plan(input, options);
  let more = true, steps = 0, longest = 0, work = 0;
  const start = performance.now();
  while (more) {
    await nextFrame();
    const from = performance.now();
    while (more && performance.now() - from < 4) more = maker.step();
    const took = performance.now() - from;
    work += took;
    longest = Math.max(longest, took);
    steps++;
  }
  note(`on the page in steps of 4 ms: ${steps} pictures, ${ms(performance.now() - start)} until ready, ${ms(work)} of work, `
    + `longest step ${ms(longest)}`);
}
