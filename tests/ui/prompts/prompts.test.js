/** The cards over the start screen: today's time is up, and the question after a crash. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { setLocale } from '../../../src/i18n/index.js';
import { createPrompts } from '../../../src/ui/prompts/index.js';
import { createSettings } from '../../../src/ui/settings/index.js';
import messages from '../../../src/ui/prompts/messages.js';
import { installDom } from '../settings/fake-dom.js';
import { solveSum, typeSum } from '../settings/harness.js';

function setUp({ voice = true, privacy } = {}) {
  const document = installDom();
  setLocale('en');
  const seen = { read: [], layers: [] };
  const prompts = createPrompts({
    onReadAloud: (text) => seen.read.push(text),
    canReadAloud: () => voice,
    ...(privacy ? { privacyPage: () => privacy } : {}),
    onLayer(kind) {
      seen.layers.push(kind);
      return () => seen.layers.splice(seen.layers.lastIndexOf(kind), 1);
    },
  });
  const all = () => [...document.body.walk()];
  const find = (key) => all().find((node) => node.getAttribute('data-key') === key) ?? null;
  return { prompts, seen, document, find, all };
}

test('the tired card reads itself and leads to a grown-up, not to the level', () => {
  const ui = setUp();
  let asked = 0;
  ui.prompts.tired({ onMoreTime: () => { asked += 1; } });
  assert.equal(ui.find('rest-play'), null);
  ui.find('read-aloud').click();
  assert.deepEqual(ui.seen.read, ['Pip is tired. Rest now.']);
  ui.find('more-time').click();
  assert.equal(asked, 1);
  assert.deepEqual(ui.seen.layers, []);
});

test('a device without a voice has no button to read the card', () => {
  const ui = setUp({ voice: false });
  ui.prompts.tired({ onMoreTime() {} });
  assert.equal(ui.find('read-aloud'), null);
});

test('after more time the card offers Play', () => {
  const ui = setUp();
  let played = 0;
  ui.prompts.added({ onPlay: () => { played += 1; } });
  ui.find('rest-play').click();
  assert.equal(played, 1);
  assert.deepEqual(ui.seen.layers, []);
});

test('more time is given only after the right answer', async () => {
  const ui = setUp();
  let passed = 0;
  ui.prompts.askGrownUp(() => { passed += 1; });
  typeSum(ui.document, '1');
  assert.equal(passed, 0);
  typeSum(ui.document, solveSum(ui.all().find((node) => node.className === 'gate-sum').textContent));
  await Promise.resolve();
  assert.equal(passed, 1);
});

test('after a crash a grown-up can go to the switch or say no, and nothing is turned on here', () => {
  for (const [key, expected] of [['crash-open', 'grownups'], ['crash-no', 'no']]) {
    const ui = setUp();
    const answers = [];
    ui.prompts.crash({ onGrownups: () => answers.push('grownups'), onNo: () => answers.push('no') });
    assert.equal(ui.find('crash'), null, 'the switch is not on this card');
    assert.equal(ui.find('privacy'), null, 'no page, no link');
    ui.find(key).click();
    assert.deepEqual(answers, [expected]);
    assert.deepEqual(ui.seen.layers, []);
  }
});

test('with a privacy page the question links to it', () => {
  const ui = setUp({ privacy: './privacy.html' });
  ui.prompts.crash({ onGrownups() {}, onNo() {} });
  assert.equal(ui.find('privacy').getAttribute('href'), './privacy.html#en');
});

test('before app/ passes the callbacks, nothing is shown and nothing fails', () => {
  const document = installDom();
  const prompts = createPrompts();
  prompts.askGrownUp(() => assert.fail('nobody answered'));
  prompts.crash();
  const settings = createSettings();
  settings.open('settings');
  settings.close();
  assert.equal(document.body.children.length, 0);
});

test('Dutch and English have the same texts', () => {
  assert.deepEqual(Object.keys(messages.nl).sort(), Object.keys(messages.en).sort());
  assert.equal(Object.keys(messages).length, 16);
});
