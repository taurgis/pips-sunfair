/**
 * @file An area losing its clouds, as a film and as a row of pictures:
 * `node tools/pack/run.mjs && node tests/render/land/film.mjs <folder> [area]`, then the same in calm motion. Needs ffmpeg.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openLand } from './open.mjs';

const out = process.argv[2] ?? 'out';
const area = process.argv[3] ?? 'garden';
const RATE = 25;
/** Seconds of film: a moment with the clouds still there, the blow itself, and a look at what came out. */
const BEFORE = 1;
const SECONDS = { wind: 11.5, calm: 8.5 };
/** Pictures in the row. */
const ROW = 12;

mkdirSync(out, { recursive: true });
const { page, problems, close } = await openLand();
try {
  for (const calm of [false, true]) {
    const kind = calm ? 'calm' : 'wind';
    const frames = mkdtempSync(join(tmpdir(), 'blow-'));
    await page.evaluate(() => window['land'].use('new'));
    const count = Math.round(SECONDS[kind] * RATE);
    for (let i = 0; i < count; i++) {
      const picture = await page.evaluate(([how, blows]) => {
        const land = window['land'];
        if (blows) {
          land.draw(how);
          land.blow(blows);
        }
        land.draw(how);
        return land.picture();
      }, [{ t: 250, camera: { x: 27, y: 33, zoom: 0.5 }, seconds: i / RATE, calm }, i === BEFORE * RATE ? area : '']);
      writeFileSync(join(frames, `${String(i).padStart(4, '0')}.png`), Buffer.from(picture.slice(picture.indexOf(',') + 1), 'base64'));
    }
    const input = ['-loglevel', 'error', '-y', '-framerate', String(RATE), '-i', join(frames, '%04d.png')];
    execFileSync('ffmpeg', [...input, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', `${out}/clouds-${kind}.mp4`]);
    const every = Math.floor(count / ROW);
    execFileSync('ffmpeg', [...input, '-vf', `select='not(mod(n\\,${every}))',scale=512:-1,tile=3x4:padding=6:color=white`,
      '-frames:v', '1', `${out}/clouds-${kind}-row.png`]);
    rmSync(frames, { recursive: true });
    console.log(`${kind}: ${count} frames`);
  }
} finally {
  if (problems.length) console.log('problems:', [...new Set(problems)].slice(0, 8));
  await close();
}
