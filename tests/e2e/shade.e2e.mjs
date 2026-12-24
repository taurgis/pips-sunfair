/**
 * @file Nobody flickers. A visitor's brightness comes from the shade of the ground under them: a shadow that moves with a
 * step, their own or a neighbour's, must not change it, and walking into the shadow of a tree fades over several steps.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from 'playwright';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('../../', import.meta.url));
// Not 4190: WebKit refuses that port, and a page that is asked from it never loads.
const BROWSERS = {
  chromium: [chromium, { executablePath: process.env.PIP_CHROMIUM || undefined, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }],
  webkit: [webkit, {}],
};

/** In the page: one visitor is drawn alone, beside another and beside a tree, at the largest size, and their light is measured. */
async function lookAtOne() {
  const { painter, light } = window['park'];
  await Promise.all(['common', 'visitors'].map((set) => painter.load(set)));
  painter.map(new Uint8Array(4096).fill(1));
  painter.resize(window.innerWidth, window.innerHeight, 1);
  const camera = { x: 32, y: 40, zoom: 1 };
  let tick = 500;
  const shot = async (items) => {
    for (const [model, frame, x, y, how] of items) painter.put(painter.id(model, frame), x, 0, y, 0, how, 0);
    painter.frame(camera, light(tick), 0);
    const image = await createImageBitmap(document.getElementById('scene'));
    const paper = new OffscreenCanvas(image.width, image.height).getContext('2d');
    paper.drawImage(image, 0, 0);
    return paper.getImageData(0, 0, image.width, image.height).data;
  };
  const same = (a, b, i) => a[i] === b[i] && a[i + 1] === b[i + 1] && a[i + 2] === b[i + 2];
  const bright = (data, pixels) => pixels.reduce((sum, i) => sum + data[i] + data[i + 1] + data[i + 2], 0);
  const SHADED = 1;
  const NO_SHADOW = 8;
  /**
   * How much of the light a figure gets that stands among `others`, 1 in the open: the pixels of it that are seen, taken
   * from the ground they stand on, against the same pixels lit by the open sky. `how`: whether they throw their shadow.
   */
  const share = async ([model, frame, x, y], others = [], how = SHADED | NO_SHADOW, without = null) => {
    without ??= await shot(others);
    const open = await shot([...others, [model, frame, x, y, NO_SHADOW]]);
    const seen = await shot([...others, [model, frame, x, y, how]]);
    const theirs = [];
    for (let i = 0; i < open.length; i += 4) if (!same(open, without, i)) theirs.push(i);
    return theirs.length < 100 ? null : bright(seen, theirs) / bright(open, theirs);
  };
  const ANIMALS = ['rabbit', 'duck', 'hedgehog', 'penguin', 'mouse', 'mole'];

  // Their own shadow, in the steps of a walk, with the sun low in the morning and in the afternoon. (Every frame drawn costs
  // a second or more of a build machine that has no graphics chip, so not every step, and the empty meadow only once.)
  let own = 0;
  for (const when of [200, 1000]) {
    tick = when;
    const meadow = await shot([]);
    for (const animal of ANIMALS) {
      for (const step of [0, 2, 4, 6]) {
        for (let way = 0; way < 4; way++) {
          const frame = `0.walk.${way}.${step}`;
          if (!painter.id(animal, frame)) continue;
          const got = await share([animal, frame, 32, 40], [], SHADED, meadow);
          own = Math.max(own, 1 - (got ?? 1));
        }
      }
    }
  }

  // A neighbour anywhere round them, whose shadow may fall on the ground they stand on.
  let neighbour = 0;
  for (const when of [200, 1000]) {
    tick = when;
    for (let dx = -0.6; dx <= 0.61; dx += 0.2) {
      for (let dy = -0.6; dy <= 0.61; dy += 0.2) {
        const got = await share(['rabbit', '0.stand.0', 32, 40], [['duck', '0.stand.0', 32 + dx, 40 + dy, 0]]);
        neighbour = Math.max(neighbour, 1 - (got ?? 1));
      }
    }
  }

  // Past a tree, in steps as small as between two pictures of a film: into its shade and out again, along both ways of a path.
  tick = 500;
  painter.still(0, new Float32Array([painter.id('tree', 'e'), 32, 0, 40, 0.5, 0, 0]), 1);
  let dark = 0;
  let jump = 0;
  for (const way of [(s) => [32 + s, 38.9], (s) => [30.9, 40 + s]]) {
    let last = null;
    for (let s = -2.5; s <= 2.5; s += 0.08) {
      const got = await share(['rabbit', '0.stand.0', ...way(s)]);
      // Behind the tree they are not seen: nothing can be compared across that.
      if (got === null) {
        last = null;
        continue;
      }
      dark = Math.max(dark, 1 - got);
      if (last !== null) jump = Math.max(jump, Math.abs(got - last));
      last = got;
    }
  }
  return { own, neighbour, dark, jump };
}

for (const [name, [browserType, options]] of Object.entries(BROWSERS)) {
  const missing = name === 'webkit' && !process.env.CI;
  test(`no visitor flickers in ${name}`, { timeout: 420_000, skip: missing && 'WebKit is only installed on GitHub' }, async () => {
    const server = await createServer({
      configFile: false, root, logLevel: 'error', server: { port: 4189, strictPort: false }, optimizeDeps: { noDiscovery: true, include: [] },
    });
    await server.listen();
    const browser = await browserType.launch(options);
    try {
      const page = await browser.newPage({ viewport: { width: 200, height: 200 } });
      const problems = [];
      page.on('pageerror', (error) => problems.push(error.message));
      // A cold server on a slow machine: the page is there only when all of the painter has been made ready for it.
      await page.goto(`${server.resolvedUrls.local[0]}tests/render/gl/park.html`, { timeout: 120_000 });
      await page.waitForFunction(() => window['park'], null, { timeout: 120_000 });
      const got = await page.evaluate(lookAtOne);
      assert.deepEqual(problems, []);
      assert.ok(got.own < 0.01, `their own shadow takes ${got.own} of their light`);
      assert.ok(got.neighbour < 0.01, `the shadow of a neighbour takes ${got.neighbour} of their light`);
      assert.ok(got.dark > 0.1, `the tree throws no shade on them: ${got.dark}`);
      assert.ok(got.jump < got.dark * 0.4, `from one step to the next they change by ${got.jump} of ${got.dark}`);
    } finally {
      await browser.close();
      await server.close();
    }
  });
}
