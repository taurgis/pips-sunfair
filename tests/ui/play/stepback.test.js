/** The buttons step back while a finger is busy on the park, and the top ones rest when none has come for a while. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { BACK, IDLE, createStepBack } from '../../../src/ui/play/stepback.js';

/** A screen with its classes and a page that hands on events. */
function setup() {
  const classes = new Set();
  const root = { classList: { add: (name) => classes.add(name), remove: (name) => classes.delete(name) } };
  const heard = new Map();
  const doc = { addEventListener: (type, listener) => heard.set(type, listener), removeEventListener: (type) => heard.delete(type) };
  const made = createStepBack(root, doc);
  const send = (type, x = 0, y = 0, tag = 'CANVAS', id = 1) => heard.get(type)?.({ pointerId: id, clientX: x, clientY: y, target: { tagName: tag } });
  return { classes, heard, made, send };
}

test('a push makes them step back, and they are back half a second after the last finger', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { classes, send, made } = setup();
  send('pointerdown', 100, 100);
  send('pointermove', 104, 103);
  assert.ok(!classes.has('play--away'), 'a tap that trembles hides nothing');
  send('pointermove', 140, 100);
  assert.ok(classes.has('play--away'));
  assert.ok(classes.has('play--through'), 'and let the finger through');
  send('pointerup', 140, 100);
  assert.ok(classes.has('play--through'), 'still while the lift is heard');
  t.mock.timers.tick(1);
  assert.ok(!classes.has('play--through'), 'a finger that comes down again at once is heard, also by a faint button');
  t.mock.timers.tick(BACK - 2);
  assert.ok(classes.has('play--away'));
  t.mock.timers.tick(1);
  assert.ok(!classes.has('play--away'));
  made.dispose();
});

test('a finger on a button or a card pushes nothing', () => {
  const { classes, send, made } = setup();
  send('pointerdown', 100, 100, 'BUTTON');
  send('pointermove', 200, 100, 'BUTTON');
  assert.ok(!classes.has('play--away'));
  made.dispose();
});

test('without a touch the top buttons rest; a touch or a key wakes them, and with keys nothing fades', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { classes, send, made, heard } = setup();
  t.mock.timers.tick(IDLE);
  assert.ok(classes.has('play--idle'));
  send('pointerdown', 5, 5, 'BUTTON');
  assert.ok(!classes.has('play--idle'));
  send('pointerup', 5, 5, 'BUTTON');
  t.mock.timers.tick(IDLE);
  assert.ok(classes.has('play--idle'));
  send('keydown');
  t.mock.timers.tick(IDLE * 2);
  assert.ok(!classes.has('play--idle'));
  made.dispose();
  assert.equal(heard.size, 0);
});
