/** @file Two pages side by side for the tools here: the sketch, and the painter of the game. Run `node tools/pack/run.mjs` first. */
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from 'playwright';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('../../../', import.meta.url));

async function serve(folder, port) {
  const server = await createServer({
    configFile: false, root: folder, logLevel: 'error', server: { port, strictPort: false },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  await server.listen();
  return server;
}

/** @param {{ width?: number, height?: number, engine?: 'chromium'|'webkit', sketch?: boolean }} [how] */
export async function openPages({ width = 1024, height = 768, engine = 'chromium', sketch = true } = {}) {
  const game = await serve(root, 4190);
  const old = sketch ? await serve(`${root}docs/reference/park/site`, 4191) : null;
  const browser = await (engine === 'webkit' ? webkit : chromium).launch(engine === 'webkit' ? {} : {
    executablePath: process.env.PIP_CHROMIUM || undefined,
    args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const problems = [];
  const open = async (url, ready) => {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
    await page.goto(url);
    await page.waitForFunction(ready, null, { timeout: 120_000 });
    return page;
  };
  const painter = await open(`${game.resolvedUrls.local[0]}tests/render/gl/park.html`, () => window['ready']);
  const sketchPage = old ? await open(`${old.resolvedUrls.local[0]}index.html`, () => document.body.dataset.ready) : null;
  return {
    painter,
    sketch: sketchPage,
    problems,
    async close() {
      await browser.close();
      await game.close();
      await old?.close();
    },
  };
}
