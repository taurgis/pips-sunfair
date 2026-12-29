/** The door between the park and the music: the theme of the place and how loud each voice is. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createParkDoor, DRAGGED } from '../../src/audio/music/park-door.js';
import { THEMES } from '../../src/audio/music/themes.js';
import { MusicEngine } from '../../src/audio/music/engine.js';
import { musicVoiceOf, MUSIC_VOICES } from '../../src/audio/voices/index.js';
import { VOICES } from '../../src/audio/music/park.js';
import { NOISES } from '../../src/audio/noises/index.js';
import { RIDES, THINGS } from '../../src/shared/catalog/index.js';
import { createAudio } from '../../src/audio/index.js';
import { fakeWindow } from 'pips-engine/testing/fake-audio.js';

const voice = (kind, near, playing = true) => ({ kind, near, side: 0, playing });

test('every ride and stall that there is has a voice of its own', () => {
  for (const kind of [...Object.keys(RIDES), ...Object.keys(NOISES)]) assert.ok(VOICES.includes(MUSIC_VOICES[kind]), kind);
  for (const [kind, spec] of Object.entries(THINGS)) if (spec.serves) assert.equal(musicVoiceOf(kind), 'stall', kind);
  assert.equal(musicVoiceOf('a-ride-to-come'), 'carousel');
});

test('each voice is as loud as its nearest ride that turns is near, on top of the ground', () => {
  const door = createParkDoor(null);
  assert.deepEqual(door.levels(), { ground: 1, carousel: 0, coaster: 0, calm: 0, stall: 0 });
  door.hear([voice('carousel', 0.3), voice('sunflower-wheel', 0.8), voice('coaster', 1, false), voice('teacups', 0.5), voice('icecream', 2)]);
  assert.deepEqual(door.levels(), { ground: 1, carousel: 0.8, coaster: 0, calm: 0.5, stall: 1 });
});

test('while the sun is dragged everything goes soft', () => {
  const door = createParkDoor(null);
  door.hear([voice('carousel', 1)], { dragged: true });
  assert.equal(door.levels().ground, DRAGGED);
  assert.equal(door.levels().carousel, DRAGGED);
});

test('the start screen has its tune, the park that of the place or of the evening', () => {
  const door = createParkDoor(null);
  assert.equal(door.theme('menu'), 'menu');
  assert.equal(door.theme(null), 'menu');
  assert.equal(door.theme('park'), 'meadow');
  for (const area of ['meadow', 'garden', 'beach', 'forest', 'rocks', 'snow']) {
    door.hear([], { area });
    assert.ok(THEMES[door.theme('park')].parts, area);
  }
  assert.equal(door.theme('park'), 'mountain');
  door.hear([], { area: 'forest', evening: true });
  assert.equal(door.theme('park'), 'evening');
});

test('in the park the notes wait for the finger to leave the screen, elsewhere for stillness', () => {
  const win = fakeWindow();
  const door = createParkDoor(win);
  assert.equal(door.busy('park', true), false, 'something always moves in a park');
  assert.equal(door.busy('menu', true), true);
  win.listeners.get('pointerdown')({ pointerId: 1, isPrimary: true });
  assert.equal(door.busy('park', false), true);
  win.listeners.get('pointerup')({ pointerId: 1 });
  assert.equal(door.busy('park', false), false);
  win.listeners.get('pointerdown')({ pointerId: 2, isPrimary: false });
  win.listeners.get('blur')();
  assert.equal(door.busy('park', false), false);
  door.dispose();
});

test('the game reaches the music through scene and around, also before the first tap', (t) => {
  const themes = [];
  const voices = [];
  t.mock.method(MusicEngine.prototype, 'setTheme', function set(id) { themes.push(id); this.pendingTheme = id; });
  t.mock.method(MusicEngine.prototype, 'setVoices', (levels) => voices.push(levels));
  const win = fakeWindow();
  const audio = createAudio({ window: win, document: win.document, seed: 1 });
  audio.scene('park');
  audio.around([voice('teacups', 0.6)], { area: 'beach' });
  audio.unlock();
  assert.equal(themes.at(-1), 'beach');
  assert.equal(voices.at(-1).calm, 0.6);
  audio.around([], { area: 'beach', evening: true });
  assert.equal(themes.at(-1), 'evening');
  audio.scene('menu');
  assert.equal(themes.at(-1), 'menu');
  audio.dispose();
});

test('back on the start screen no ride of the park is heard any more', () => {
  const win = fakeWindow();
  const audio = createAudio({ window: win, document: win.document, seed: 1 });
  audio.setMix({ music: 0 }); // only the noises of the rides are counted
  audio.unlock();
  audio.scene('park');
  audio.around([voice('carousel', 1)], { area: 'meadow' });
  const ctx = win.contexts[0];
  const beat = [...win.intervals][0].fn;
  const noises = () => ctx.nodes.filter((node) => node.kind === 'noise').length;
  const run = () => {
    for (let i = 0; i < 80; i++) {
      ctx.currentTime += 0.05;
      beat();
    }
  };
  run();
  assert.ok(noises() > 0);
  audio.scene('menu');
  run();
  const before = noises();
  run();
  assert.equal(noises(), before);
  audio.dispose();
});
