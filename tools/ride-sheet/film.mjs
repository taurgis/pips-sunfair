/**
 * @file A round of one ride as two films, by day (all of it) and in the evening (the fastest third), from the painter
 * of the game in Chromium (film.html), each pixel six wide. Needs ffmpeg, and Chromium as the tests use it.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { ROOT } from '../bake/models.mjs';

/** Pictures a second of the film, and seconds of one tick. */
const [FPS, TICK] = [30, 0.6];
/** The tick of the park whose light the film has: noon, and after dark. */
const CLOCK = { day: 450, evening: 1200 };

export async function film(kind, out) {
  if (spawnSync('node', ['tools/pack/run.mjs'], { cwd: ROOT, stdio: 'inherit' }).status !== 0) throw new Error('the sheets were not packed');
  const server = await createServer({
    configFile: false, root: ROOT, logLevel: 'error', server: { port: 4196, strictPort: false }, optimizeDeps: { noDiscovery: true, include: [] },
  });
  await server.listen();
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 150, height: 132 } });
    page.on('pageerror', (error) => console.error(error.message));
    await page.goto(`${server.resolvedUrls.local[0]}tools/ride-sheet/film.html?ride=${kind}`);
    await page.waitForFunction(() => window['ready'], null, { timeout: 60_000 });
    const last = await page.evaluate(() => window['film'].last);
    // The shapes come when they are first asked for.
    for (const t of [1, last / 2]) await page.evaluate(([at]) => window['film'].picture(at, 450), [t]);
    await page.waitForTimeout(2000);
    for (const [name, clock] of Object.entries(CLOCK)) {
      const frames = join(out, 'frames');
      rmSync(frames, { recursive: true, force: true });
      mkdirSync(frames, { recursive: true });
      const [from, to] = name === 'day' ? [0, last] : [last / 3, (last * 2) / 3];
      const count = Math.ceil((to - from) * TICK * FPS);
      for (let i = 0; i < count; i++) {
        const url = await page.evaluate(([at, light]) => window['film'].picture(at, light), [from + i / FPS / TICK, clock]);
        writeFileSync(join(frames, `${String(i).padStart(4, '0')}.png`), Buffer.from(url.split(',')[1], 'base64'));
      }
      const file = join(out, `${kind}-${name}.mp4`);
      const made = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(frames, '%04d.png'),
        '-vf', 'scale=iw*6:ih*6:flags=neighbor', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', file], { stdio: 'inherit' });
      if (made.status !== 0) throw new Error('ffmpeg could not make the film');
      rmSync(frames, { recursive: true, force: true });
      console.log(file);
    }
  } finally {
    await browser.close();
    await server.close();
  }
}
