/** @file The page of the land in a browser. Run `node tools/pack/run.mjs` first. */
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('../../../', import.meta.url));

/** @param {{ width?: number, height?: number, video?: string }} [how] */
export async function openLand({ width = 1024, height = 768, video } = {}) {
  const server = await createServer({ configFile: false, root, logLevel: 'error', server: { port: 4195 }, optimizeDeps: { noDiscovery: true, include: [] } });
  await server.listen();
  const browser = await chromium.launch({
    executablePath: process.env.PIP_CHROMIUM || undefined, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const context = await browser.newContext({ viewport: { width, height }, ...(video ? { recordVideo: { dir: video, size: { width, height } } } : {}) });
  const page = await context.newPage();
  const problems = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
  await page.goto(`${server.resolvedUrls.local[0]}tests/render/land/land.html`);
  await page.waitForFunction(() => window['ready'], null, { timeout: 120_000 });
  return {
    page,
    problems,
    async close() {
      await context.close();
      await browser.close();
      await server.close();
    },
  };
}
