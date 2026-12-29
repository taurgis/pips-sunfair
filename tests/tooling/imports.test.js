/** The import rules of docs/architecture.md section 7. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { importRules, importsOf } from 'pips-engine/testing/code-rules.js';
import { repo, root, filesIn } from '../helpers/files.mjs';

/** What render/, audio/, platform/ and input/ may use besides themselves. */
const SHARED = ['core/', 'shared/', 'i18n/', 'contracts.js', 'contracts/'];
const RULES = {
  core: ['shared/', 'contracts.js', 'contracts/'],
  i18n: [],
  shared: [],
  worker: ['core/', 'shared/', 'contracts.js', 'contracts/'],
  render: [...SHARED, 'render/gl/', 'render/sky/'],
  audio: SHARED,
  platform: SHARED,
  input: SHARED,
  ui: ['ui/base/', 'ui/names/', 'i18n/', 'shared/', 'contracts.js', 'contracts/'],
};
/** These two put the park together from the other folders of render/. */
const WHOLE = ['render/park/', 'render/along/'];
const PACKAGES = {
  i18n: ['pips-engine/i18n/'], ui: ['pips-engine/ui/'], audio: ['pips-engine/audio/'],
  shared: ['pips-engine/look/pace.js', 'pips-engine/platform/play-time.js'],
  platform: ['pips-engine/platform/', '@sentry/', 'virtual:pwa-register'],
};

importRules({
  repo,
  table: {
    rules: RULES,
    packages: PACKAGES,
    folders: ['ui', 'render'],
    closed: (path) => path === 'polyfills.js' || path.startsWith('contracts'),
    whole: WHOLE,
  },
  examples: [
    ['src/core/park/index.js', ['three', '../../i18n/index.js', './state.js', '../../shared/iso.js'], ['three', '../../i18n/index.js']],
    ['src/render/land/index.js', ['../gl/index.js', '../crowd/index.js'], ['../crowd/index.js']],
    ['src/render/park/index.js', ['../crowd/index.js', '../rides/index.js'], []],
  ],
  pure: ['core', 'shared', 'worker'],
  pureAlso: /\bWebGL|getContext/,
  features: { home: 'home', play: 'play', prompts: 'prompt', settings: 'settings', album: 'album' },
});

const source = (file) => readFileSync(join(root, file), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"])\/\/[^\n]*/g, '$1');

test('nothing in src/ uses Three.js or a model of art/', () => {
  const wrong = filesIn('src', ['.js'])
    .flatMap((file) => importsOf(source(file)).filter((name) => /^three\b|art\/models/.test(name)).map((name) => `${file} imports ${name}`));
  assert.deepEqual(wrong, []);
});

test('only the pictures touch IndexedDB, and nobody deletes a database', () => {
  const files = filesIn('src', ['.js']);
  assert.deepEqual(files.filter((file) => /indexedDB/.test(source(file)) && file !== 'src/platform/pictures.js'), []);
  assert.deepEqual(files.filter((file) => /deleteDatabase\s*\(/.test(source(file))), []);
});

test('main.js stays under 200 lines: it only makes the parts and connects them', () => {
  assert.ok(readFileSync(join(root, 'src/main.js'), 'utf8').split('\n').length <= 200);
});
