/** The cards over the start screen are pips-engine's; here they open through this game's own door. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { installDom } from 'pips-engine/testing/fake-dom.js';
import messages from 'pips-engine/ui/prompts/messages.js';
import { setLocale } from '../../../src/i18n/index.js';
import { createPrompts } from '../../../src/ui/prompts/index.js';

test('the tired card reads itself and leads to a grown-up', () => {
  const document = installDom();
  setLocale('en');
  const read = [];
  let asked = 0;
  const prompts = createPrompts({ onReadAloud: (text) => read.push(text), canReadAloud: () => true, onLayer: () => () => {} });
  prompts.tired({ onMoreTime: () => { asked += 1; } });
  const find = (key) => [...document.body.walk()].find((node) => node.getAttribute('data-key') === key) ?? null;
  find('read-aloud').click();
  assert.deepEqual(read, [messages.en.tired]);
  find('more-time').click();
  assert.equal(asked, 1);
});
