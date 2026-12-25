/**
 * The quick check (`npm run quick`, run by the pre-commit hook): lint, types, dead code and the tests that
 * belong to what changed since origin/develop. Of a long test file whose own code did not change it runs a part
 * (`LONG`). GitHub runs everything.
 */
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { filesIn, root } from '../tests/helpers/files.mjs';

/** A change in one of these can break any test. */
const EVERYTHING = /^(package(-lock)?\.json|vite\.config\.js|src\/contracts(\.js|\/)|src\/shared\/|tests\/helpers\/)/;
/** Fast tests of the whole repository: they run every time. */
const ALWAYS = 'tests/tooling/';

/**
 * The test files that take more than ten seconds, each with the starts of the paths it measures. When none of
 * those changed, it gets only a part of its cases here (`partOnly` in the file). `npm run verify` and GitHub
 * always run all of them.
 */
const PARK = ['src/core/park/', 'src/core/coaster/', 'src/core/train/'];
const DAY = ['src/core/day/', 'src/core/train/', 'tools/clip/', 'tools/train/'];
const GUESTS = ['src/core/wishes/', 'src/core/day/guests.js', 'tools/clip/'];
const RIDE = ['src/render/rides/form', 'art/kit/', 'art/models/rides/form', 'tools/bake/'];
const BAKE = ['tools/bake/', 'art/kit/', 'art/models/animals/'];
const FLOWER = [...RIDE, 'src/render/rides/moonflower', 'src/shared/catalog/rides/moonflower', 'art/models/rides/mo', 'art/baked/garden/mo'];
export const LONG = [
  ['tests/app/free-island.test.js', ['tools/clip/', 'src/core/world/']],
  ['tests/core/park/random.test.js', PARK],
  ['tests/core/park/gifts.test.js', PARK],
  ['tests/core/park/water.test.js', PARK],
  ['tests/core/train/day.test.js', DAY],
  ['tests/core/wishes/clip.test.js', GUESTS],
  ['tests/core/wishes/wishes.test.js', GUESTS],
  ['tests/core/train/park.test.js', PARK],
  ['tests/render/rides/carousel.test.js', [...RIDE, 'src/render/rides/carousel', 'src/shared/catalog/rides/carousel', 'src/shared/seats',
    'art/models/rides/carousel', 'art/models/animals/', 'tools/ride-sheet/']],
  ['tests/render/rides/moonflower-fit.test.js', FLOWER],
  ['tests/render/rides/moonflower-smooth.test.js', FLOWER],
  ['tests/render/rides/sunflower-wheel.test.js', [...RIDE, 'src/render/rides/sunflower-wheel', 'src/render/crowd/looks',
    'src/shared/catalog/rides/sunflower', 'art/models/rides/sunflower', 'art/models/animals/']],
  ['tests/render/rides/sun-clock.test.js', [...RIDE, 'src/render/rides/sun-clock', 'src/shared/catalog/rides/sun-clock', 'src/app/noises.js',
    'src/audio/noises/', 'art/models/rides/sun-clock', 'art/models/rides/hours/', 'art/models/animals/', 'tools/ride-sheet/']],
  ['tests/render/rides/swing-boat.test.js', [...RIDE, 'src/render/rides/swing-boat', 'src/render/crowd/looks', 'src/render/along/',
    'src/shared/catalog/rides/swing-boat', 'art/models/rides/swing-boat', 'art/models/rides/faces', 'art/models/animals/']],
  ['tests/render/rides/chair-swing.test.js', [...RIDE, 'src/render/rides/chair-swing', 'src/render/crowd/looks', 'src/render/along/',
    'src/shared/catalog/rides/chair-swing', 'art/models/rides/chair-swing', 'art/models/rides/faces', 'art/models/animals/']],
  ['tests/render/rides/lily-boats.test.js', [...RIDE, 'src/render/rides/lily-boats', 'src/shared/catalog/rides/lily-boats', 'src/core/park/boats',
    'src/core/park/pour', 'src/core/park/water', 'art/models/rides/lily-boats', 'art/models/animals/']],
  ['tests/render/giants/elephant.test.js', [...RIDE, 'src/render/rides/elephant', 'src/shared/elephant/',
    'src/shared/catalog/rides/elephant', 'art/models/giants/elephant']],
  ['tests/render/trains/train.test.js', [...BAKE, 'src/core/train/', 'src/render/trains/', 'art/models/train/', 'tools/ride-sheet/']],
  ['tests/tools/bake/bake.test.js', [...BAKE, 'art/models/pip']],
  ['tests/tools/bake/live.test.js', BAKE],
  ['tests/tools/bake/shapes.test.js', [...BAKE, 'art/models/pip']],
  ['tests/tools/pack/pack.test.js', ['tools/bake/', 'tools/pack/', 'art/baked/']],
];

/** The long test files that run only a part for these changed files. A change of the file or its helpers counts too. */
export function partsOf(changed) {
  const beside = (file, test) => file === test || (dirname(file) === dirname(test) && !file.endsWith('.test.js'));
  const whole = (test, own) => changed.some((file) => beside(file, test) || own.some((start) => file.startsWith(start)));
  return LONG.filter(([test, own]) => !whole(test, own)).map(([test]) => test);
}

/** The folder of tests that belongs to a changed file, with a `/` at the end; '' for none. */
export function testsFor(file) {
  if (file.startsWith('tests/')) return file.endsWith('.test.js') ? file : `${dirname(file)}/`;
  const [top, ...rest] = file.split('/');
  if (top === 'src') return rest.length > 1 ? `tests/${dirname(rest.join('/'))}/` : 'tests/app/';
  if (top === 'tools' || top === 'art') return rest.length > 1 ? `tests/${top}/${rest[0]}/` : `tests/${top}/`;
  if (top === 'measure') return 'tests/measure/';
  return '';
}

/** Which of `tests` to run for these changed files. */
export function pick(changed, tests) {
  if (changed.some((file) => EVERYTHING.test(file))) return tests;
  const wanted = [ALWAYS, ...changed.map(testsFor).filter(Boolean)];
  // A folder deeper down in src/ may have its tests higher up: tests/render/ for src/render/rides/.
  const reaches = (test) => wanted.some((want) => test === want || (want.endsWith('/') && test.startsWith(want)));
  return tests.filter(reaches);
}

const git = (...args) => spawnSync('git', args, { cwd: root, encoding: 'utf8' }).stdout?.trim() ?? '';

function changedFiles() {
  const base = git('merge-base', 'HEAD', 'origin/develop') || 'HEAD';
  const lines = [git('diff', '--name-only', base), git('ls-files', '--others', '--exclude-standard')];
  return lines.join('\n').split('\n').filter(Boolean);
}

function run(label, command, args, env = {}) {
  console.log(`quick: ${label}...`);
  const { status } = spawnSync(command, args, { cwd: root, stdio: 'inherit', env: { ...process.env, ...env } });
  if (status !== 0) process.exit(status ?? 1);
}

function main() {
  const started = Date.now();
  run('lint', 'npm', ['run', '--silent', 'lint']);
  run('types', 'npm', ['run', '--silent', 'typecheck']);
  run('dead code', 'npm', ['run', '--silent', 'deadcode']);
  const all = filesIn('tests', ['.test.js']);
  const changed = changedFiles();
  const chosen = pick(changed, all);
  const part = partsOf(changed).filter((test) => chosen.includes(test));
  if (part.length) console.log(`quick: long files that run a part: ${part.length} (npm run verify runs all of them)`);
  const register = pathToFileURL(join(root, 'tests/helpers/register.mjs')).href;
  run(`${chosen.length} of ${all.length} test files`, process.execPath,
    ['--import', register, '--test', '--test-concurrency=4', '--test-reporter=dot', ...chosen], { PIP_PART: part.join(',') });
  console.log(`quick: OK in ${Math.round((Date.now() - started) / 1000)} s`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
