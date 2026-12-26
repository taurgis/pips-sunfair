/**
 * @file The pictures on the cards (public/beginnings/): the empty island and each ready-made park, as the game itself
 * draws them late in the morning, without the buttons. Run by `npm run beginnings`; the dev server draws them.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { createPark, newState, packPark } from '../../src/core/park/index.js';
import { RECIPES, textOf } from './run.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const PORT = 5197;
/** Where each card looks, and how near: the busiest corner that a child lands on. */
const VIEWS = {
  empty: { x: 32, y: 52, zoom: 0.5, tick: 300 },
  fair: { x: 31, y: 50, zoom: 0.5, tick: 330 },
  wood: { x: 36, y: 46, zoom: 0.5, tick: 330 },
  west: { x: 36, y: 47, zoom: 0.5, tick: 330 },
};
/** The size on the screen; the file has this many pixels times the ratio. */
const SIZE = { width: 360, height: 240 };
const RATIO = 1.6;
const QUALITY = 0.72;

process.chdir(root);
const server = await createServer({ root, server: { port: PORT, hmr: false, watch: null }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({
  executablePath: process.env.PIP_CHROMIUM || undefined, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
});
mkdirSync(new URL('public/beginnings/', `file://${root}`), { recursive: true });

const parks = { empty: packPark(createPark(newState('free')).state), ...Object.fromEntries(Object.keys(RECIPES).map((name) => [name, textOf(name)])) };
for (const [name, park] of Object.entries(parks)) {
  const view = VIEWS[name];
  const context = await browser.newContext({ viewport: SIZE, deviceScaleFactor: RATIO });
  const page = await context.newPage();
  page.on('pageerror', (error) => { throw error; });
  await page.addInitScript(() => { window['__PIP_TEST__'] = { attach: (peek) => { window['__peek'] = peek; } }; });
  await page.route('**/src/app/look.js*', (route) => route.fulfill({
    contentType: 'application/javascript',
    body: `import { createPark, readPark, everything } from '/src/core/park/index.js';
export const LOOK_AT = ${JSON.stringify(view)};
export function lookPark() { return createPark(everything(readPark(${JSON.stringify(park)}))); }`,
  }));
  await page.goto(`http://localhost:${PORT}/#look`);
  await page.waitForFunction(() => window['__peek']?.().ready, undefined, { timeout: 120_000 });
  await page.addStyleTag({ content: '#ui-root { display: none }' });
  await page.evaluate(([tick, zoom, x, y]) => {
    const look = window['__peek']().look;
    look.turn(tick);
    Object.assign(look.camera, { x, y, zoom });
  }, [view.tick, view.zoom, view.x, view.y]);
  await page.waitForTimeout(15_000);
  const shot = await page.screenshot();
  const webp = await page.evaluate(async ([data, quality]) => {
    const image = new Image();
    image.src = data;
    await image.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height });
    canvas.getContext('2d').drawImage(image, 0, 0);
    return canvas.toDataURL('image/webp', quality);
  }, [`data:image/png;base64,${shot.toString('base64')}`, QUALITY]);
  const bytes = Buffer.from(webp.split(',')[1], 'base64');
  writeFileSync(`${root}public/beginnings/${name}.webp`, bytes);
  console.log(`${name}.webp: ${Math.round(bytes.length / 1024)} KB`);
  await context.close();
}
await browser.close();
await server.close();
