/**
 * @file `node tools/train/time.mjs [slowed]`: what the train costs in Chromium with the processor slowed, twelve times
 * unless told otherwise (docs/plan.md): the steps and the whole of laying rails under a finger, and a new day of the
 * fullest parks with and without trains. It prints; it holds nothing to a limit.
 */
import { register } from 'node:module';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';

register('../../tests/helpers/vite-stubs.mjs', import.meta.url);
const { packPark } = await import('../../src/core/park/index.js');
const { version1 } = await import('../../tests/app/full-island.js');
const { parkWith, strokeOf } = await import('../../tests/core/train/strokes.js');

const slowed = Number(process.argv[2] ?? 12);
const root = fileURLToPath(new URL('../../', import.meta.url));
const full = version1();
const without = (input) => ({ ...input, trains: undefined });
const days = [
  ['fullest island of version 1, three trains', full.dayInput()],
  ['the same without trains', without(full.dayInput())],
];
/* The strokes are made with sines: here, once. */
const strokes = [2, 8, 16].flatMap((rides) => [1, 2, 3, 4, 5, 6].map((seed) => ({
  rides, park: packPark({ ...parkWith(seed, rides).state, day: 8 }), line: strokeOf(seed),
})));

/** Runs in the page. */
async function measure([days, strokes, at]) {
  const { planDay } = await import(`${at}src/core/day/index.js`);
  const { createPark, readPark } = await import(`${at}src/core/park/index.js`);
  const rest = () => new Promise((done) => { setTimeout(done, 0); });
  const planned = [];
  for (const [name, input] of days) {
    const took = [];
    let visitors = 0;
    for (let n = 0; n < 4; n++) {
      await rest();
      const began = performance.now();
      visitors = planDay(input).result().count;
      took.push(performance.now() - began);
    }
    planned.push({ name, visitors, first: took[0], warm: Math.min(...took.slice(1)) });
  }
  const laid = new Map();
  for (const { rides, park, line } of strokes) {
    const row = laid.get(rides) ?? { steps: [], again: [], whole: [], given: 0, first: [] };
    laid.set(rides, row);
    await rest();
    const steps = createPark(readPark(park)).trying({ do: 'train', line });
    const began = performance.now();
    let shown = 0;
    for (;;) {
      const before = performance.now();
      const step = steps.next();
      row.steps.push(performance.now() - before);
      if (step.done) {
        if (step.value.ok) row.given++;
        break;
      }
      if (!shown && step.value?.rough) shown = performance.now() - began;
    }
    row.whole.push(performance.now() - began);
    if (shown) row.first.push(shown);
  }
  /* Once more, as for a child's next stroke: by then the browser has made the code fast. */
  for (const { rides, park, line } of strokes) {
    const steps = createPark(readPark(park)).trying({ do: 'train', line });
    await rest();
    for (let step = {}; !step.done;) {
      const before = performance.now();
      step = steps.next();
      laid.get(rides).again.push(performance.now() - before);
    }
  }
  return { planned, laid: [...laid] };
}

const server = await createServer({
  configFile: false, root, logLevel: 'error', server: { port: 4195, strictPort: false }, optimizeDeps: { noDiscovery: true, include: [] },
});
await server.listen();
const browser = await chromium.launch({ executablePath: process.env.PIP_CHROMIUM || undefined });
try {
  const page = await browser.newPage();
  await page.goto(`${server.resolvedUrls.local[0]}src/core/day/constants.js`);
  await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: slowed });
  const { planned, laid } = await page.evaluate(measure, [JSON.parse(JSON.stringify(days)), strokes, '/']);
  const ms = (value) => `${value < 10 ? value.toFixed(1) : Math.round(value)} ms`;
  const part = (list, share) => [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(share * list.length))];
  console.log(`Chromium, processor slowed ${slowed} times`);
  for (const day of planned) console.log(`  a new day, ${day.name}, ${day.visitors} visitors: ${ms(day.first)} the first time, ${ms(day.warm)} after that`);
  for (const [rides, { steps, again, whole, given, first }] of laid) {
    const worst = `${ms(part(steps, 1))} at most (${ms(part(again, 1))} on a second go)`;
    const step = `a step ${ms(part(steps, 0.5))} middle, ${ms(part(steps, 0.95))} for 95 of 100, ${worst}`;
    const line = `first rails ${ms(part(first, 0.5))}; the whole ${ms(part(whole, 0.5))} middle, ${ms(part(whole, 1))} at most`;
    console.log(`  rails, ${rides} rides, ${whole.length} strokes (${given} give rails): ${step}; ${line}`);
  }
} finally {
  await browser.close();
  await server.close();
}
