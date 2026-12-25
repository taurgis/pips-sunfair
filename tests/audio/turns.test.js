/** Taking turns: Pip waits for the effect that tells something. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createAudio } from '../../src/audio/index.js';
import { createReader } from '../../src/audio/read-aloud.js';
import { effectPlan, planLength } from '../../src/audio/effects.js';
import { THEMES } from '../../src/audio/music/themes.js';
import { mulberry32 } from '../../src/audio/music/theory.js';
import { fakeWindow } from './fake-audio.js';

const LINE = 'Wat een mooi park!';

/** Music at 0, so that every new source is an effect or Pip. */
function setup() {
  const win = fakeWindow();
  const audio = createAudio({ window: win, document: { hidden: false }, seed: 1 });
  audio.setMix({ music: 0 });
  audio.unlock();
  const ctx = win.contexts[0];
  const sources = () => ctx.nodes.filter((node) => node.kind === 'osc' || node.kind === 'noise');
  /** The sources that `action` adds. */
  const added = (action) => {
    const before = sources().length;
    action();
    return sources().slice(before);
  };
  /** Move the audio clock on and let the timers that wait run. */
  const at = (time) => added(() => {
    ctx.currentTime = time;
    win.runTimeouts();
  });
  return { win, audio, ctx, added, at };
}

const lengthOf = (name) => planLength(effectPlan(name, THEMES.menu, mulberry32(1)));
const start = (nodes) => Math.min(...nodes.map((node) => node.startTime));

for (const effect of ['wish', 'balloonTap', 'build', 'guest']) {
  test(`Pip never talks over ${effect}, whichever comes first in the code`, () => {
    for (const lineFirst of [true, false]) {
      const { audio, added, at } = setup();
      const say = () => audio.pipSay(LINE, 'oops');
      let heard = [];
      const tell = () => { heard = added(() => audio.sfx(effect)); };
      if (lineFirst) say();
      tell();
      if (!lineFirst) say();
      const over = start(heard) + lengthOf(effect);
      assert.ok(over < 2.5, `${effect} is short enough to be waited for: ${over}`);
      assert.equal(at(0.06).length, 0, 'the effect is still going');
      assert.equal(at(over - 0.1).length, 0, 'and still going');
      const chirps = at(over + 0.05);
      assert.ok(chirps.length > 0, 'Pip is heard');
      assert.ok(chirps.every((node) => node.startTime >= over));
    }
  });
}

test('without an effect Pip is heard after a moment', () => {
  const { audio, at } = setup();
  audio.pipSay(LINE);
  assert.ok(at(0.06).length > 0);
});

test('the last of two lines wins', () => {
  const one = setup();
  one.audio.pipSay(LINE);
  const line = one.at(0.06).length;
  const { audio, at } = setup();
  audio.pipSay('Hallo daar, kijk eens goed wie er uit de tunnel komt!');
  audio.pipSay(LINE);
  assert.equal(at(0.06).length, line);
  assert.equal(at(3).length, 0);
});

test('Step back, a button, a new screen, muting, hiding and reading aloud each drop the waiting line', () => {
  const reader = createReader({ getLocale: () => 'nl', isEnabled: () => true }, {
    synth: { getVoices: () => [{ name: 'Xander', lang: 'nl-NL', localService: true }], speak() {}, cancel() {} },
    Utterance: class {},
    setTimer: () => 1,
    clearTimer() {},
  });
  const drops = {
    undo: (audio) => audio.sfx('undo'),
    redo: (audio) => audio.sfx('redo'),
    button: (audio) => audio.sfx('button', { keep: true }),
    home: (audio) => audio.scene('menu'),
    mute: (audio) => audio.setMuted(true),
    hidden: (audio) => audio.suspend(),
    reading: () => reader.speak('Duw maar door.'),
  };
  for (const [name, drop] of Object.entries(drops)) {
    const { audio, at } = setup();
    audio.sfx('wish');
    audio.pipSay(LINE);
    drop(audio);
    reader.stop();
    audio.setMuted(false);
    audio.resume();
    // Let every timer run, long after the line's turn: nothing may sound any more.
    const later = [...at(2), ...at(5)];
    assert.equal(later.length, 0, name);
  }
});

test('a sound that does not tell anything does not hold Pip up', () => {
  const { audio, at } = setup();
  audio.sfx('bin');
  audio.pipSay(LINE);
  assert.ok(at(0.06).length > 0);
});
