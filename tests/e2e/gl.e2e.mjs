/**
 * @file The painter in real browsers, Chromium and WebKit: its shaders are made, a small park comes out by day and by
 * night, a part that moves live is drawn from its shape, and the same picture is there again after the graphics context
 * was lost.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from 'playwright';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('../../', import.meta.url));
const BROWSERS = {
  chromium: [chromium, { executablePath: process.env.PIP_CHROMIUM || undefined, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }],
  webkit: [webkit, {}],
};

/** In the page: a few things on a meadow with a path, drawn and read back. */
async function drawPark() {
  const { painter, light } = window['park'];
  const index = await fetch('/sheets/index.json').then((answer) => answer.json());
  const sets = ['common', 'meadow', 'visitors'];
  await Promise.all(sets.map((set) => painter.load(set)));
  const ground = new Uint8Array(4096).fill(1);
  for (let x = 0; x < 64; x++) ground[40 * 64 + x] |= 8;
  painter.map(ground);
  painter.resize(window.innerWidth, window.innerHeight, 1);
  const camera = { x: 32, y: 40, zoom: 0.5 };
  const picture = async (t) => {
    painter.frame(camera, light(t), 0);
    const image = await createImageBitmap(document.getElementById('scene'));
    const paper = new OffscreenCanvas(image.width, image.height).getContext('2d');
    paper.drawImage(image, 0, 0);
    return paper.getImageData(0, 0, image.width, image.height).data;
  };
  const apart = (one, two) => {
    let count = 0;
    for (let i = 0; i < one.length; i += 4) if (one[i] !== two[i] || one[i + 1] !== two[i + 1] || one[i + 2] !== two[i + 2]) count++;
    return count;
  };
  const bare = await picture(500);
  const models = sets.flatMap((set) => index[set].models).filter((model) => painter.id(model)).slice(0, 24);
  const items = models.flatMap((model, i) => [painter.id(model), 27 + (i % 6) * 2, 0, 36 + Math.floor(i / 6) * 2, 0.5, 0, 0]);
  painter.still(0, new Float32Array(items), models.length);
  const day = await picture(500);
  const horses = [{ model: 'carousel', frame: 'e', x: 0, y: 0, height: 0, turn: 0.1, live: true }];
  const give = () => painter.live(36, 40, 0, 0, horses, 1);
  give();
  painter.frame(camera, light(500), 0);
  // The shapes come when they are first asked for.
  await new Promise((done) => setTimeout(done, 500));
  give();
  const ride = apart(day, await picture(500));
  const night = await picture(1200);
  const calls = painter.stats.calls;
  painter.lose();
  await new Promise((done) => document.getElementById('scene').addEventListener('webglcontextrestored', done, { once: true }));
  await Promise.all(sets.map((set) => painter.load(set)));
  const again = await picture(1200);
  const pixels = day.length / 4;
  const part = (one) => apart(...one) / pixels;
  return {
    models: models.length, calls, ride: ride / pixels, things: part([bare, day]), evening: part([day, night]), lost: part([night, again]),
  };
}

for (const [name, [browserType, options]] of Object.entries(BROWSERS)) {
  const missing = name === 'webkit' && !process.env.CI;
  test(`the painter draws a park by day and by night in ${name}`, { timeout: 180_000, skip: missing && 'WebKit is only installed on GitHub' }, async () => {
    const server = await createServer({
      configFile: false, root, logLevel: 'error', server: { port: 4188, strictPort: false }, optimizeDeps: { noDiscovery: true, include: [] },
    });
    await server.listen();
    const browser = await browserType.launch(options);
    try {
      const page = await browser.newPage({ viewport: { width: 375, height: 667 } });
      const problems = [];
      page.on('pageerror', (error) => problems.push(error.message));
      page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
      await page.goto(`${server.resolvedUrls.local[0]}tests/render/gl/park.html`);
      await page.waitForFunction(() => window['ready'], null, { timeout: 120_000 });
      const got = await page.evaluate(drawPark);
      assert.deepEqual(problems, []);
      assert.ok(got.models >= 20, `only ${got.models} models`);
      assert.ok(got.calls <= 45, `${got.calls} drawings for a standing park`);
      assert.ok(got.things > 0.02, `the things are not seen: ${got.things}`);
      assert.ok(got.ride > 0.005, `what moves live is not seen: ${got.ride}`);
      assert.ok(got.evening > 0.5, `the evening looks like noon: ${got.evening}`);
      assert.ok(got.lost < 0.001, `after a lost context ${got.lost} of the pixels differ`);
    } finally {
      await browser.close();
      await server.close();
    }
  });
}
