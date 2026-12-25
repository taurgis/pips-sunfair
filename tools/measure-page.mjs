/**
 * Adds the measuring page to the build, at dist/measure/, outside the app and its offline store (docs/plan.md, M0). The page in measure/ is
 * built from the sketch in docs/reference/: its code is bundled, its pictures and shapes are copied, so nothing of it lives twice.
 * Beside it, check.html: what a device that shows no park says about the game's own shaders (measure/check.js).
 */
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'vite';
import { png, webp } from '../measure/encode.js';
import { PATTERN, valueAt } from '../measure/pattern.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sketch = join(root, 'docs/reference/park/site');
const tunes = join(root, 'docs/reference/music');
const engine = join(root, 'src/audio/music');

/** The sketch's tunes come without the engine under them: that is the game's own (docs/reference/music/README.md). */
const soundEngine = {
  name: 'sketch-tunes-on-the-engine',
  resolveId(source, importer) {
    if (!importer?.startsWith(tunes + sep) || !source.startsWith('./') || existsSync(join(tunes, source))) return null;
    return join(engine, source);
  },
};

function version() {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA.slice(0, 7);
  try {
    return execFileSync('git', ['rev-parse', '--short=7', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
  } catch {
    return 'unknown';
  }
}

export async function buildMeasurePage(outDir = join(root, 'dist/measure')) {
  await build({
    configFile: false,
    root: join(root, 'measure'),
    base: './',
    logLevel: 'warn',
    publicDir: false,
    define: { __BUILD__: JSON.stringify(version()) },
    plugins: [soundEngine],
    worker: { format: 'iife' },
    build: {
      outDir, emptyOutDir: true, target: ['es2021', 'safari15'], chunkSizeWarningLimit: 1000,
      // Two pages: the measuring page, and the check page for a device that shows no park.
      rollupOptions: { input: ['index.html', 'check.html'].map((page) => join(root, 'measure', page)) },
    },
  });
  cpSync(join(sketch, 'img'), join(outDir, 'sketch/img'), { recursive: true });
  mkdirSync(join(outDir, 'sketch/ride'), { recursive: true });
  for (const file of ['shapes.json', 'shapes.bin']) cpSync(join(sketch, 'ride', file), join(outDir, 'sketch/ride', file));
  // The shapes of the four live rides and of the visitor who sits on them (measure/turning.js).
  mkdirSync(join(outDir, 'shapes'), { recursive: true });
  const shapes = [['beach', 'octopus-ride'], ['forest', 'turtle-ride'], ['forest', 'frog-tower'], ['garden', 'swan-pond'], ['visitors', 'rabbit']];
  for (const [area, name] of shapes) {
    cpSync(join(root, 'art/baked', area, `${name}.shape.bin`), join(outDir, 'shapes', `${name}.shape.bin`));
  }
  mkdirSync(join(outDir, 'test'), { recursive: true });
  writeFileSync(join(outDir, 'test/pattern.png'), png(PATTERN, PATTERN, valueAt));
  writeFileSync(join(outDir, 'test/pattern.webp'), webp(PATTERN, PATTERN, valueAt));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await buildMeasurePage();
