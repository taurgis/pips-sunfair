/** What the grown-ups corner says about the playing. The page itself is tested in pips-engine. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { nameOf, progressOf } from '../../src/app/progress.js';
import messages from '../../src/app/progress.messages.js';
import { createPark, everything, newState, packPark } from '../../src/core/park/index.js';
import { RIDES, THINGS } from '../../src/shared/catalog/index.js';
import { LOCALES, setLocale } from '../../src/i18n/index.js';
import { sanitize } from '../../src/platform/save-shape.js';

setLocale('en');

/** A save whose second island has a carousel, two trees and a bench, beside what stands there from the start. */
function built() {
  const park = createPark(everything(newState('free')));
  for (const [kind, x] of [['tree', 30], ['tree', 32], ['bench', 34]]) park.ask({ do: 'thing', kind, x, y: 50 }, 0);
  park.ask({ do: 'ride', kind: 'carousel', x: 20, y: 40 }, 0);
  const island = { park: packPark({ ...park.state, island: 'home' }), yesterday: null, free: null, album: [], help: {}, guests: {}, face: 0 };
  return sanitize({ islands: [null, island, null], last: 1 });
}

test('nothing built yet: no tile of the park, and still an invitation', () => {
  const { tiles, ask } = progressOf(sanitize({}));
  assert.deepEqual(tiles, []);
  assert.equal(ask.text, messages.en.ask);
  assert.equal(ask.more, messages.en.more);
});

test('the rides, stalls and green of the park that was played last, by name', () => {
  const { tiles } = progressOf(built());
  assert.deepEqual(tiles.map(({ id, figure }) => [id, figure]), [['rides', '2'], ['stalls', '0']]);
  const chips = tiles.flatMap(({ details }) => details.flatMap((part) => part.chips ?? []));
  assert.ok(chips.includes('Carousel'), chips.join(' / '));
  assert.ok(chips.includes('Apple tree (2)'), chips.join(' / '));
  assert.ok(chips.every((name) => !name.startsWith('names.')), chips.join(' / '));
});

test('every language has the words about this game', () => {
  for (const { id } of LOCALES) {
    for (const key of Object.keys(messages.en)) assert.ok(messages[id]?.[key], `${id}: ${key}`);
  }
});

/** A park with one of everything that can stand in it, by what the page calls a ride, a stall and green. */
const everythingThere = () => ({
  rides: Object.keys(RIDES), stalls: Object.keys(THINGS).filter((kind) => THINGS[kind].friend),
  green: Object.keys(THINGS).filter((kind) => !THINGS[kind].friend),
});

/** Words that a language has from English, so the same text is no sign of a missing one. */
const BORROWED = {
  id: ['Lavender', 'Toilet'], es: ['Cactus'], fr: ['Cactus', 'Parasol', 'Roses'], it: ['Cactus'],
  nl: ['Cactus', 'Parasol', 'Toilet'], pl: ['Parasol'],
};

test('nothing on the page is left in English: every name and word, in every language', () => {
  const kinds = Object.values(everythingThere()).flat();
  for (const { id } of LOCALES) {
    if (id === 'en') continue;
    const words = messages[id];
    for (const [key, text] of Object.entries(words)) assert.notEqual(text, messages.en[key], `${id}: ${key}`);
    setLocale(id);
    for (const kind of kinds) {
      const name = nameOf(kind);
      setLocale('en');
      const english = nameOf(kind);
      setLocale(id);
      assert.ok(!name.includes('.'), `${id}: ${kind}`);
      if (!(BORROWED[id] ?? []).includes(name)) assert.notEqual(name, english, `${id}: ${kind}`);
    }
  }
  setLocale('en');
});

test('the page of a park speaks the language on screen', () => {
  setLocale('de');
  const { tiles } = progressOf(built());
  const texts = tiles.flatMap(({ text, details }) => [text, ...details.flatMap((part) => [part.title ?? '', ...(part.chips ?? [])])])
    .map((text) => text.replaceAll('\u00ad', ''));
  setLocale('en');
  assert.ok(texts.includes('Fahrgeschäfte') && texts.includes('Karussell') && texts.includes('Apfelbaum (2)'), texts.join(' / '));
  assert.ok(!texts.some((text) => /Rides|Carousel|Tree|Bench|Green/.test(text)), texts.join(' / '));
});
