/** What is kept of a measurement, also when the page was closed halfway. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { chosen, finished, fresh, GAME, recover, SECTIONS, textOf } from '../../measure/report.js';
import { newer } from '../../measure/keep.js';
import { language, translator } from '../../measure/messages.js';

test('a section that closed the page is written down and not tried again', () => {
  const state = fresh('abc1234');
  state.done.device = ['screen 1024x768'];
  state.running = 'memory';
  state.partial.memory = ['60 MB: stays open', 'trying 100 MB of pictures...'];
  assert.equal(recover(state), true);
  assert.equal(state.running, null);
  assert.match(textOf(state), /\[memory\]\n60 MB: stays open\ntrying 100 MB of pictures\.\.\.\nPAGE CLOSED/);
});

test('a page that was closed while in the background measures that section again', () => {
  const state = fresh('abc1234');
  Object.assign(state, { running: 'ride', hidden: true, partial: { ride: ['coaster 1'] } });
  recover(state);
  assert.equal(state.done.ride, undefined);
  assert.equal(state.partial.ride, undefined);
});

test('nothing to recover when no section ran', () => {
  assert.equal(recover(fresh('x')), false);
});

test('the text holds the sections in their order and says when it is whole', () => {
  const state = fresh('abc1234');
  for (const name of [...SECTIONS].reverse()) state.done[name] = [`line of ${name}`];
  assert.equal(finished(state), true);
  const text = textOf(state);
  assert.ok(text.indexOf('[device]') < text.indexOf('[day]') && text.indexOf('[ride]') < text.indexOf('[memory]'));
  assert.ok(text.endsWith('END'));
  assert.match(text, /build abc1234/);
});

test('of two kept states the newer one wins, and nonsense never does', () => {
  const a = { seq: 3, done: {} }, b = { seq: 5, done: {} };
  assert.equal(newer(a, b), b);
  assert.equal(newer(b, null), b);
  assert.equal(newer({ seq: 'x' }, a), a);
  assert.equal(newer(null, undefined), null);
});

test('the words are Dutch on a Dutch device and English elsewhere, with the same keys', () => {
  assert.equal(language(['nl-BE', 'en']), 'nl');
  assert.equal(language(['fr-FR']), 'en');
  for (const key of ['title', 'intro', 'go', 'resume', 'again', 'copy', 'copied', 'select', 'running', 'done', 'closed', ...SECTIONS]) {
    for (const lang of ['nl', 'en']) assert.notEqual(translator(lang)(key), key, `${lang}.${key}`);
  }
  assert.match(translator('nl')('running', { name: 'de rit', n: 6, total: 8 }), /de rit \(6 van 8\)/);
});

test('one section can be measured alone, and an older measurement goes on with what is new', () => {
  assert.deepEqual(chosen('turning'), ['device', 'turning']);
  assert.deepEqual(chosen('nonsense'), SECTIONS);
  assert.deepEqual(chosen(null), SECTIONS);
  const alone = fresh('x', chosen('turning'));
  alone.done = { device: ['a'], turning: ['b'] };
  assert.ok(finished(alone) && textOf(alone).endsWith('[turning]\nb\n\nEND'));
});

test('?only=game measures the game itself, and every part of it has a name in both languages', () => {
  assert.deepEqual(chosen('game'), GAME);
  assert.ok(!GAME.some((name) => name !== 'device' && SECTIONS.includes(name)), 'no section of the sketch is in it');
  for (const lang of ['nl', 'en']) for (const name of GAME) assert.notEqual(translator(lang)(name), name, `${name} in ${lang}`);
});
