/**
 * The quick check (`npm run quick`, run by the pre-commit hook): lint, types, dead code and the tests that
 * belong to what changed since origin/develop. GitHub runs everything.
 */
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { filesIn, root } from '../tests/helpers/files.mjs';

/** A change in one of these can break any test. */
const EVERYTHING = /^(package(-lock)?\.json|vite\.config\.js|src\/contracts(\.js|\/)|src\/shared\/|tests\/helpers\/)/;
/** Fast tests of the whole repository: they run every time. */
const ALWAYS = 'tests/tooling/';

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

function run(label, command, args) {
  console.log(`quick: ${label}...`);
  const { status } = spawnSync(command, args, { cwd: root, stdio: 'inherit' });
  if (status !== 0) process.exit(status ?? 1);
}

function main() {
  const started = Date.now();
  run('lint', 'npm', ['run', '--silent', 'lint']);
  run('types', 'npm', ['run', '--silent', 'typecheck']);
  run('dead code', 'npm', ['run', '--silent', 'deadcode']);
  const all = filesIn('tests', ['.test.js']);
  const chosen = pick(changedFiles(), all);
  const register = pathToFileURL(join(root, 'tests/helpers/register.mjs')).href;
  run(`${chosen.length} of ${all.length} test files`, process.execPath,
    ['--import', register, '--test', '--test-concurrency=4', '--test-reporter=dot', ...chosen]);
  console.log(`quick: OK in ${Math.round((Date.now() - started) / 1000)} s`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
