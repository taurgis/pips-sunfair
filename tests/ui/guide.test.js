/** The book "How it works": which topics a day has, its words, and that every picture it names is drawn. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { TOPICS, dotsOn, openedKey, topicsOn } from '../../src/ui/guide/topics.js';
import { SCENES, pencil } from '../../src/ui/guide/pictures.js';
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

test('a dot is only for what came after the book had been open, until its card was opened', () => {
  const first = dotsOn(topicsOn(1, false), { build: 9 });
  assert.deepEqual(first.fresh, []);
  assert.equal(first.keep.build, 9, 'what was kept stays');
  const second = dotsOn(topicsOn(2, false), first.keep);
  assert.deepEqual(second, { fresh: ['path', 'coaster', 'clouds'], keep: null });
  assert.deepEqual(dotsOn(topicsOn(2, false), { ...first.keep, [openedKey('path')]: 9 }).fresh, ['coaster', 'clouds']);
  assert.deepEqual(dotsOn(topicsOn(1, true), {}).fresh, [], 'the free island has all at once: nothing is new there');
});

test('a line grows at the pace of the finger: its steps are equally long', () => {
  for (const id of ['path', 'coaster', 'train', 'water']) {
    const points = pencil(SCENES[id]);
    assert.equal(pencil(SCENES[id], 48).length, 49, id);
    const steps = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
    assert.equal(steps.length, 12, id);
    assert.ok(Math.max(...steps) - Math.min(...steps) < 1, `${id}: ${steps}`);
    assert.ok(points.every(([x, y]) => x > 0 && x < 260 && y > 0 && y < 148), `${id} stays on the stage`);
  }
});
