/** Pip's bubble over a red place: at once, not read out, and gone only if it is still his warning. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createVoice } from '../../src/app/coach-voice.js';

function openVoice() {
  const shown = [];
  const read = [];
  const desk = /** @type {any} */ ({ ui: { say: (line) => shown.push(line?.key ?? null) }, read: (line) => read.push(line.key) });
  return { voice: createVoice(desk, { show() {} }), shown, read };
}

test('a warning comes once, takes the place of a line of Pip, is not read out and goes when it is taken back', () => {
  const { voice, shown, read } = openVoice();
  voice.tell('train');
  voice.warn('no-room');
  voice.warn('no-room');
  voice.flush();
  assert.deepEqual(shown, ['coach.refuse.no-room']);
  assert.deepEqual(read, []);
  voice.warn();
  assert.deepEqual(shown, ['coach.refuse.no-room', null]);
});

test('taking back a warning leaves the words that came after it, such as those of letting go', () => {
  const { voice, shown, read } = openVoice();
  voice.warn('no-room');
  voice.speak('refused', 'no-room');
  voice.warn();
  assert.deepEqual(shown, ['coach.refuse.no-room', 'coach.refuse.no-room']);
  assert.deepEqual(read, ['coach.refuse.no-room']);
});
