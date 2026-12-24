/**
 * @file Pictures of the island: `node tools/pack/run.mjs && node tests/render/land/look.mjs <folder>`. Both parks at three
 * zooms, by day and in the evening, and in grey.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { openLand } from './open.mjs';

const out = process.argv[2] ?? 'out';
mkdirSync(out, { recursive: true });

const VIEWS = {
  near: { x: 31, y: 50, zoom: 1 },
  middle: { x: 31, y: 44, zoom: 0.5 },
  far: { x: 32, y: 34, zoom: 0.25 },
};

const save = (name, url) => writeFileSync(`${out}/${name}.png`, Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'));
const { page, problems, close } = await openLand();
try {
  for (const kind of ['new', 'sketch']) {
    await page.evaluate((which) => window['land'].use(which), kind);
    for (const [name, camera] of Object.entries(VIEWS)) {
      for (const [hour, t] of [['day', 250], ['evening', 1060]]) {
        const picture = await page.evaluate((how) => {
          window['land'].draw(how);
          window['land'].draw(how);
          return window['land'].picture();
        }, { t, camera, seconds: 3 });
        save(`${kind}-${name}-${hour}`, picture);
      }
    }
  }
} finally {
  if (problems.length) console.log('problems:', [...new Set(problems)].slice(0, 8));
  await close();
}
