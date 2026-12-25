/** A child who cannot read plays from the pictures: every need, kind and line has its drawing and its words. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { setLocale, t } from '../../../src/i18n/index.js';
import { ANIMALS } from '../../../src/shared/animals.js';
import { RIDES, THINGS } from '../../../src/shared/catalog/index.js';
import coachWords from '../../../src/ui/play/coach-words.js';
import { ART, coachLine } from '../../../src/ui/play/coach.js';
import messages from '../../../src/ui/play/messages.js';
import { PICTURES } from '../../../src/ui/play/pictures/index.js';
import { PICTURE_OF } from '../../../src/ui/play/say.js';
import '../../../src/ui/names/index.js';
import { installPlayDom } from './dom.js';

/** A line that is missing comes back as its key. */
const hasMessage = (key) => t(key, { count: 2 }) !== key;
const NEEDS = ['hungry', 'thirsty', 'toilet', 'paper', 'hot', 'wet', 'waiting', 'afraid'];
const REFUSALS = ['clouds', 'no-room', 'not-beside-path', 'no-friend', 'cart-empty', 'too-short', 'sea', 'last-road', 'no-water', 'boats', 'bridge'];
const kindsOf = (list) => (Array.isArray(list) ? list.map((entry) => entry.kind) : Object.keys(list));
const keysOf = (tree, path = '') => Object.entries(tree).flatMap(([key, value]) => (
  typeof value === 'string' || value.other !== undefined ? [path + key] : keysOf(value, `${path}${key}.`)));

test('every need has a drawing and a name, and no two needs share a drawing', () => {
  installPlayDom();
  for (const need of NEEDS) {
    assert.ok(PICTURES[`need-${need}`], `a drawing for ${need}`);
    assert.ok(hasMessage(`play.need.${need}`), `words for ${need}`);
  }
  assert.equal(new Set(NEEDS.map((need) => PICTURES[`need-${need}`])).size, NEEDS.length);
});

test('every ride and thing has a drawing and a name', () => {
  installPlayDom();
  const kinds = [...kindsOf(RIDES), ...kindsOf(THINGS)];
  assert.ok(kinds.length > 20);
  for (const kind of kinds) {
    assert.ok(PICTURES[kind], `a drawing for ${kind}`);
    assert.ok(hasMessage(`names.${kind}`), `a name for ${kind}`);
  }
});

test('every kind of visitor has a name', () => {
  installPlayDom();
  for (const animal of ANIMALS) assert.ok(hasMessage(`names.${animal}`), `a name for ${animal}`);
});

test('every line Pip can say has its words and its drawing', () => {
  installPlayDom();
  const lines = [
    ...['welcome', 'balloon', 'point', 'nice', 'rest'].map((event) => coachLine(event)),
    ...REFUSALS.map((why) => coachLine('refused', why)),
    { key: 'play.say.watching' },
    ...keysOf(coachWords.nl).map((name) => ({ key: `coach.${name}` })),
  ];
  for (const { key } of lines) {
    assert.ok(hasMessage(key), `words for ${key}`);
    assert.ok(PICTURE_OF[key] ?? ART[key.replace('coach.', '')], `a drawing for ${key}`);
  }
});

test('Dutch and English have the same lines', () => {
  assert.deepEqual(keysOf(messages.en).sort(), keysOf(messages.nl).sort());
  assert.deepEqual(keysOf(coachWords.en).sort(), keysOf(coachWords.nl).sort());
  setLocale('nl');
});
