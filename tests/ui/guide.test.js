/** The book "How it works": which topics a day has, its words, and that every picture it names is drawn. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { TOPICS, topicsOn } from '../../src/ui/guide/topics.js';
import { SCENES } from '../../src/ui/guide/pictures.js';
import messages from '../../src/ui/guide/messages.js';
import { PICTURES } from '../../src/ui/play/pictures/index.js';
import { newThingsOn, waterOn } from '../../src/shared/first-days.js';

const ids = (day, free = false) => topicsOn(day, free).map((topic) => topic.id);

test('a day shows its own topics and no later ones, and the free island shows all', () => {
  const first = ['build', 'balloon', 'sun', 'faster', 'follow', 'look', 'undo', 'change', 'photo', 'cart'];
  assert.deepEqual(ids(1), first);
  assert.deepEqual(ids(2), [...first, 'path', 'coaster', 'clouds']);
  assert.deepEqual(ids(3), [...first, 'path', 'coaster', 'clouds', 'bench']);
  assert.deepEqual(ids(4), ids(3));
  assert.deepEqual(ids(6), [...ids(3), 'weather']);
  assert.deepEqual(ids(7), [...ids(3), 'weather', 'feast']);
  assert.deepEqual(ids(8), [...ids(7), 'train']);
  assert.deepEqual(ids(9), [...ids(8), 'water']);
  assert.deepEqual(ids(1, true), TOPICS.map((topic) => topic.id));
});

test('the train and water come on the day the park gets them', () => {
  const from = (id) => TOPICS.find((topic) => topic.id === id).from;
  assert.ok(newThingsOn(from('train')).includes('train'));
  assert.ok(waterOn(from('water')) && !waterOn(from('water') - 1));
});

test('every topic has its words, a picture and a scene, and a second line where it says so', () => {
  for (const { id, art, more } of TOPICS) {
    for (const words of [messages.nl, messages.en]) {
      assert.ok(words.name[id], id);
      assert.ok(words.line[id], id);
      assert.equal(Boolean(words.more[id]), Boolean(more), id);
    }
    assert.ok(PICTURES[art], `${id}: ${art}`);
    const scene = SCENES[id];
    for (const [name, , , how] of [...scene.before, ...scene.after]) {
      if (name && how?.as !== 'count') assert.ok(PICTURES[name], `${id}: ${name}`);
    }
  }
});

test('one line has at most twelve words', () => {
  for (const words of [messages.nl, messages.en]) {
    for (const lines of [words.line, words.more, words.free]) {
      for (const [id, text] of Object.entries(lines)) assert.ok(text.split(/\s+/).length <= 12, `${id}: ${text}`);
    }
  }
});
