import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  LOCALE_IDS, detectLocale, localeDir, onLocale, registerMessages, setLocale, t,
} from '../../src/i18n/index.js';
import { numberWords } from 'pips-engine/i18n/number-words.js';
import { filesIn, root } from '../helpers/files.mjs';

registerMessages('demo', {
  nl: { only: 'alleen nl', hello: 'Hallo {name}' },
  en: { hello: 'Hello {name}', lamps: { one: '{count} lamp', other: '{count} lamps' } },
  ar: { lamps: { zero: 'z', one: 'o', two: 't', few: 'f', many: 'm', other: 'x' } },
});

test('all 16 languages of Pocket Forts are known, Arabic from right to left', () => {
  assert.equal(LOCALE_IDS.length, 16);
  assert.equal(localeDir('ar'), 'rtl');
  assert.equal(localeDir('nl'), 'ltr');
});

test('the device language is detected, English when none matches', () => {
  assert.equal(detectLocale({ languages: ['fr-BE', 'nl'] }), 'fr');
  assert.equal(detectLocale({ languages: ['zh-TW'] }), 'zh-Hans');
  assert.equal(detectLocale({ languages: ['sv', 'pt-PT'] }), 'pt');
  assert.equal(detectLocale({ languages: ['sv'] }), 'en');
});

test('a missing text falls back to English, then Dutch, then the key', () => {
  setLocale('de');
  assert.equal(t('demo.hello', { name: 'Pip' }), 'Hello Pip');
  assert.equal(t('demo.only'), 'alleen nl');
  assert.equal(t('demo.nothing'), 'demo.nothing');
});

test('plurals follow the language the text comes from', () => {
  setLocale('en');
  assert.equal(t('demo.lamps', { count: 1 }), '1 lamp');
  assert.equal(t('demo.lamps', { count: 3 }), '3 lamps');
  setLocale('ar');
  assert.equal(t('demo.lamps', { count: 2 }), 't');
  assert.equal(t('demo.lamps', { count: 3 }), 'f');
  setLocale('de'); // no German text: the English forms with English rules
  assert.equal(t('demo.lamps', { count: 1 }), '1 lamp');
});

test('a French line never breaks before its ! ? or :', () => {
  registerMessages('french', { fr: { shout: 'Où ça ? « Ici » : là !' } });
  setLocale('fr');
  assert.equal(t('french.shout'), 'Où ça\u00a0? «\u00a0Ici\u00a0»\u00a0: là\u00a0!');
});

test('listeners hear a change of language until they leave', () => {
  const heard = [];
  const leave = onLocale((id) => heard.push(id));
  setLocale('nl');
  leave();
  setLocale('en');
  assert.deepEqual(heard, ['nl']);
});

test('numbers can be written in words in every language', () => {
  for (const locale of LOCALE_IDS) assert.ok(numberWords(42, locale), locale);
});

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

// The play screen, the start screen and the album are Dutch and English until package TR (docs/plan.md).
const COME_LATER = ['src/ui/play/messages.js', 'src/ui/home/messages.js', 'src/ui/album/messages.js'];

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
