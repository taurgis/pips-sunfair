/**
 * `node tools/coaster/same.mjs [count]`: the same strokes in Node, Chromium and WebKit must give the same bytes.
 * A browser that is not installed is named and left out.
 */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from 'playwright';
import { answers } from './answers.mjs';

const count = Number(process.argv[2] ?? 100);
const root = new URL('../../', import.meta.url);
const here = answers(count);
let other = 0;
for (const [name, engine] of Object.entries({ chromium, webkit })) {
  let browser;
  try {
    browser = await engine.launch();
  } catch {
    console.log(`${name}: not installed here`);
    continue;
  }
  const page = await browser.newPage();
  // the repository as a web page, so that the browser runs the very same modules
  await page.route('http://repo/**', async (route) => {
    const path = new URL(route.request().url()).pathname.slice(1);
    if (!path) return route.fulfill({ contentType: 'text/html', body: '<!doctype html>' });
    return route.fulfill({ contentType: 'text/javascript', body: await readFile(fileURLToPath(new URL(path, root))) });
  });
  await page.goto('http://repo/');
  const there = await page.evaluate(async (n) => (await import('http://repo/tools/coaster/answers.mjs')).answers(n), count);
  const differ = here.filter((answer, i) => answer !== there[i]).length;
  console.log(`${name}: ${count - differ} of ${count} the same as Node`);
  other += differ;
  await browser.close();
}
process.exitCode = other ? 1 : 0;
