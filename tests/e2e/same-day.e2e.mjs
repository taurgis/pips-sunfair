/**
 * The same park gives the same day on every device (docs/plan.md, rule 6): twelve parks are worked out in Node and
 * again in each browser engine, and every number of the two days has to be the same.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from 'playwright';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('../../', import.meta.url));
const PARKS = Array.from({ length: 12 }, (_, n) => ({
  seed: n, day: 1 + n * 3, rides: 2 + (n % 6), things: { icecream: 1 + (n % 3), ...(n % 2 ? { fries: 2 } : {}) }, water: n % 2 === 1,
}));

/**
 * Runs in Node and in the page alike, so it takes all it needs from its arguments. One number for a whole day: every
 * byte of its typed arrays and every other value in it.
 */
async function fingerprints([parks, at]) {
  const { planDay, pack } = await import(`${at}src/core/day/index.js`);
  const { makePark } = await import(`${at}tools/clip/parks.mjs`);
  return parks.map((wanted) => {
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
    take(pack(planDay(makePark(wanted)).result()));
    return `${hash} of ${size}`;
  });
}

const BROWSERS = [
  { name: 'Chromium', launch: () => chromium.launch({ executablePath: process.env.PIP_CHROMIUM || undefined }) },
  { name: 'WebKit', launch: () => webkit.launch() },
];

for (const { name, launch } of BROWSERS) {
  const skip = name === 'WebKit' && !process.env.CI && 'WebKit is only installed on GitHub';
  test(`twelve parks give the same day in ${name} as in Node`, { timeout: 420_000, skip }, async () => {
    const here = await fingerprints([PARKS, new URL('../../', import.meta.url).href]);
    // Not port 4190: WebKit refuses it.
    const server = await createServer({
      configFile: false, root, logLevel: 'error', server: { port: 4193, strictPort: false }, optimizeDeps: { noDiscovery: true, include: [] },
    });
    await server.listen();
    const browser = await launch();
    try {
      const page = await browser.newPage();
      // Any file of the source will do to stand on: a page of the game would start the game beside the test.
      await page.goto(`${server.resolvedUrls.local[0]}src/core/day/constants.js`);
      assert.deepEqual(await page.evaluate(fingerprints, [PARKS, '/']), here);
      assert.equal(new Set(here).size, PARKS.length, 'twelve different days were compared');
    } finally {
      await browser.close();
      await server.close();
    }
  });
}
