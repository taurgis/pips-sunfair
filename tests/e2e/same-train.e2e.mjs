/**
 * The same stroke gives the same rails and the same day on every device (docs/rides/park-train.md): strokes and
 * parks with a train are made in Node, then worked out in Node and again in each browser engine, byte for byte.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from 'playwright';
import { createServer } from 'vite';
import { trainPark } from '../../tools/train/parks.mjs';
import { strokeOf } from '../core/train/strokes.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
/* The strokes are made with sines, which may differ between engines: they are made here, once. */
const STROKES = Array.from({ length: 12 }, (_, seed) => ({ seed, rides: 2 + (seed % 3) * 6, line: strokeOf(seed) }));
const DAYS = [3, 4, 8].flatMap((seed) => trainPark(seed).map((day) => day.input));

/** Runs in Node and in the page alike. The text of every railway, then one number for every day. */
async function fingerprints([strokes, days, at]) {
  const { planDay, pack } = await import(`${at}src/core/day/index.js`);
  const { packPark, createPark } = await import(`${at}src/core/park/index.js`);
  const { parkWith } = await import(`${at}tests/core/train/strokes.js`);
  const rails = strokes.map(({ seed, rides, line }) => {
    const park = createPark({ ...parkWith(seed, rides).state, day: 8 });
    const answer = park.ask({ do: 'train', line }, 100);
    return answer.ok ? packPark(park.state) : `no: ${answer.why}`;
  });
  const hashes = days.map((input) => {
    let hash = 0x811c9dc5;
    let size = 0;
    const byte = (value) => {
      hash = Math.imul(hash ^ value, 0x01000193) >>> 0;
      size++;
    };
    const take = (value) => {
      if (ArrayBuffer.isView(value)) {
        for (const one of new Uint8Array(value.buffer, value.byteOffset, value.byteLength)) byte(one);
      } else if (value && typeof value === 'object') {
        for (const key of Object.keys(value)) {
          take(key);
          take(value[key]);
        }
      } else {
        const text = String(value);
        for (let i = 0; i < text.length; i++) byte(text.charCodeAt(i) & 255);
      }
    };
    take(pack(planDay(input).result()));
    return `${hash} of ${size}`;
  });
  return { rails, hashes };
}

const BROWSERS = [
  { name: 'Chromium', launch: () => chromium.launch({ executablePath: process.env.PIP_CHROMIUM || undefined }) },
  { name: 'WebKit', launch: () => webkit.launch() },
];

for (const { name, launch } of BROWSERS) {
  const skip = name === 'WebKit' && !process.env.CI && 'WebKit is only installed on GitHub';
  test(`rails and days with a train are the same in ${name} as in Node`, { timeout: 420_000, skip }, async () => {
    const here = await fingerprints([STROKES, DAYS, new URL('../../', import.meta.url).href]);
    const server = await createServer({
      configFile: false, root, logLevel: 'error', server: { port: 4194, strictPort: false }, optimizeDeps: { noDiscovery: true, include: [] },
    });
    await server.listen();
    const browser = await launch();
    try {
      const page = await browser.newPage();
      await page.goto(`${server.resolvedUrls.local[0]}src/core/day/constants.js`);
      assert.deepEqual(await page.evaluate(fingerprints, [STROKES, DAYS, '/']), here);
      assert.ok(here.rails.filter((text) => !text.startsWith('no:')).length >= 9, 'most strokes gave rails');
    } finally {
      await browser.close();
      await server.close();
    }
  });
}
