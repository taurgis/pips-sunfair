/** What is new wiggles once, on Build as long as its tray is closed: Build does not wiggle without end. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createDresser } from '../../src/app/coach-dress.js';

/** Buttons by their `data-key`, each counting how often it was told to wiggle. */
function screen(keys) {
  const buttons = new Map();
  const add = (key) => {
    const node = {
      hidden: false, starts: 0, on: false,
      classList: { add: () => { if (!node.on) node.starts += 1; node.on = true; }, remove: () => { node.on = false; } },
      addEventListener: (type, done) => { node.ended = done; },
    };
    buttons.set(key, node);
  };
  keys.forEach(add);
  const root = { querySelector: (selector) => buttons.get(selector.slice('[data-key="'.length, -2)) ?? null };
  return { buttons, add, desk: /** @type {any} */ ({ ui: { root } }) };
}

/** Frames go by, and every wiggle that runs comes to its end. */
function frames(dresser, buttons, keys, count) {
  for (let i = 0; i < count; i++) {
    for (const key of keys) dresser.wiggleNew(key);
    if (i % 30 === 29) for (const node of buttons.values()) node.ended?.();
  }
}

test('two new things in a closed tray: Build wiggles once, and each of them once when the tray shows it', () => {
  const { buttons, add, desk } = screen(['build']);
  const dresser = createDresser(desk, /** @type {any} */ ({}));
  const keys = ['item-water', 'item-dry'];
  frames(dresser, buttons, keys, 300);
  assert.equal(buttons.get('build').starts, 1);
  keys.forEach(add);
  frames(dresser, buttons, keys, 300);
  assert.deepEqual(keys.map((key) => buttons.get(key).starts), [1, 1]);
  assert.equal(buttons.get('build').starts, 1);
});

test('a Build that comes later still wiggles for what is new', () => {
  const { buttons, add, desk } = screen([]);
  const dresser = createDresser(desk, /** @type {any} */ ({}));
  frames(dresser, buttons, ['item-train'], 10);
  add('build');
  frames(dresser, buttons, ['item-train'], 300);
  assert.equal(buttons.get('build').starts, 1);
});
