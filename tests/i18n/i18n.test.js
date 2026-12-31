/** Every text of this game is there in every language of its file. The words themselves are looked up by pips-engine. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { LOCALE_IDS } from '../../src/i18n/locale-list.js';
import { filesIn, root } from '../helpers/files.mjs';

// Every file that holds the game's texts, found by name, so that a new one is checked too.
// `own-messages.js` holds only what this game says its own way: the `messages.js` beside it has it whole.
const files = filesIn('src/ui', ['messages.js']).filter((file) => !file.endsWith('/own-messages.js'));
const load = async (file) => (await import(pathToFileURL(join(root, file)))).default;
/** Every text with its path. A plural is one text, with the forms its language needs. */
const texts = (value, prefix = '') => Object.entries(value).flatMap(([key, child]) => (
  typeof child === 'object' && typeof child.other !== 'string'
    ? texts(child, `${prefix}${key}.`) : [[`${prefix}${key}`, child]]));
const keys = (value) => texts(value).map(([key]) => key).sort();
const holes = (text) => [...new Set((typeof text === 'string' ? text : Object.values(text).join(' ')).match(/\{\w+\}/g) ?? [])].sort();

// The play screen, the start screen, the album and the book are Dutch and English until package TR (docs/plan.md).
const COME_LATER = ['src/ui/play/messages.js', 'src/ui/home/messages.js', 'src/ui/album/messages.js', 'src/ui/guide/messages.js'];

test('every text is there in every language of its file, with nothing extra', async () => {
  assert.ok(files.length >= 5);
  for (const file of files) {
    const messages = await load(file);
    const expected = COME_LATER.includes(file) ? ['en', 'nl'] : [...LOCALE_IDS].sort();
    assert.deepEqual(Object.keys(messages).sort(), expected, file);
    for (const locale of expected) assert.deepEqual(keys(messages[locale]), keys(messages.en), `${file} ${locale}`);
  }
});

test('every translation fills in the same names as the English text', async () => {
  for (const file of files) {
    const messages = await load(file);
    const english = new Map(texts(messages.en));
    for (const locale of Object.keys(messages)) {
      for (const [key, text] of texts(messages[locale])) {
        assert.ok(typeof text === 'object' || text.trim(), `${file} ${locale} ${key}`);
        assert.deepEqual(holes(text), holes(english.get(key)), `${file} ${locale} ${key}`);
      }
    }
  }
});

test('a plural has every form that a count up to 200 asks for', async () => {
  for (const file of files) {
    for (const [locale, messages] of Object.entries(await load(file))) {
      const rules = new Intl.PluralRules(locale);
      const asked = new Set(Array.from({ length: 201 }, (_, count) => rules.select(count)));
      for (const [key, text] of texts(messages)) {
        if (typeof text !== 'object') continue;
        for (const form of asked) assert.ok(text[form], `${file} ${locale} ${key}: ${form}`);
      }
    }
  }
});
