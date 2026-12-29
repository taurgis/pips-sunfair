/** Every sound: how long it lasts, how loud it gets, that it stays in key and keeps out of its own way. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { SOUNDS, SOUND_NAMES, effectPlan, planLength, playEffect } from '../../src/audio/effects.js';
import { keyNote } from '../../src/audio/steps.js';
import { sunHeight } from '../../src/audio/sounds/park.js';
import { WHO, voiceOf } from '../../src/audio/sounds/animals.js';
import { THEMES } from '../../src/audio/music/themes.js';
import { SCALES, mulberry32 } from '../../src/audio/music/theory.js';
import { harmonyTonic } from '../../src/audio/music/composer.js';
import { SFX_BUS_GAIN, MASTER_GAIN, busGains, volumeGain } from '../../src/audio/mixer.js';
import { createBudget } from '../../src/audio/budget.js';
import { DEFAULT_VOLUMES } from '../../src/shared/settings.js';
import { FakeContext } from 'pips-engine/testing/fake-audio.js';

const themes = Object.values(THEMES);
/** The ways a sound can be asked for that change what it plays. */
const detailsFor = (name) => SOUNDS[name].forms ?? [{}];
const plan = (name, theme, detail, seed = 7) => effectPlan(name, theme, mulberry32(seed), detail);

function measure(name, theme, detail = {}, seed = 7) {
  const ctx = new FakeContext();
  playEffect(ctx, ctx.destination, plan(name, theme, detail, seed), 0);
  return ctx.measure();
}

/** Every sound the package promises (docs/plan.md, A2): what the game may call. */
const PROMISED = [
  'button', 'undo', 'redo', 'no', 'pick', 'letter', 'photo', 'evening', 'morning', 'build', 'path', 'water', 'remove', 'paint', 'balloon',
  'balloonTap', 'sun', 'heart', 'cloud', 'guest', 'wish', 'firework', 'yawn', 'trumpet', 'spray', 'icecream', 'chips',
  'drink', 'flush', 'bin', 'aboard', 'bell', 'cheer', 'animal', 'chime',
];

test('every sound that is promised is there, and no other', () => {
  assert.deepEqual([...SOUND_NAMES].sort(), [...PROMISED].sort());
});

for (const name of SOUND_NAMES) {
  const [seconds, low, high] = SOUNDS[name].limits;
  test(`${name}: at most ${seconds} s, peak between ${low} and ${high}, in every theme`, () => {
    for (const theme of themes) {
      for (const detail of detailsFor(name)) {
        for (const seed of [7, 99]) {
          const what = `${theme.id} ${JSON.stringify(detail)} seed ${seed}`;
          const heard = measure(name, theme, detail, seed);
          assert.ok(heard.seconds > 0.02 && heard.seconds <= seconds, `${what}: ${heard.seconds.toFixed(2)} s`);
          assert.ok(heard.peak >= low && heard.peak <= high, `${what}: peak ${heard.peak.toFixed(3)}`);
          assert.ok(planLength(plan(name, theme, detail, seed)) <= 3.6, `${what}: short enough to be waited for`);
        }
      }
    }
  });
}

test('at the default volumes no effect comes near clipping, and none is lost', () => {
  const gain = busGains(DEFAULT_VOLUMES);
  assert.equal(gain.sfx, SFX_BUS_GAIN * volumeGain(0.8));
  assert.equal(gain.master, MASTER_GAIN);
  for (const name of SOUND_NAMES) {
    const out = measure(name, THEMES.menu, detailsFor(name)[0]).peak * gain.sfx * gain.master;
    assert.ok(out > 0.004 && out < 0.45, `${name}: ${out.toFixed(3)}`);
  }
});

test('every note of every effect is in the key of the music', () => {
  for (const theme of themes) {
    const allowed = new Set(SCALES.pentatonic.map((s) => (harmonyTonic(theme) + s) % 12));
    for (const name of SOUND_NAMES) {
      for (const detail of detailsFor(name)) {
        for (const step of plan(name, theme, detail, 3).filter((s) => s.type === 'note')) {
          assert.ok(allowed.has(step.midi % 12), `${theme.id} ${name}: ${step.midi}`);
        }
      }
    }
  }
});

test('no two voices of an effect start on one pitch at the same moment', () => {
  for (const name of SOUND_NAMES) {
    for (const detail of detailsFor(name)) {
      const notes = plan(name, THEMES.menu, detail).filter((step) => step.type === 'note');
      for (const [i, one] of notes.entries()) {
        for (const other of notes.slice(i + 1)) {
          assert.ok(one.midi !== other.midi || Math.abs(one.at - other.at) >= 0.08, `${name}: ${one.midi} twice at ${one.at}`);
        }
      }
    }
  }
});

test('the sun sounds highest at two o’clock and lowest at both ends of the day', () => {
  assert.equal(sunHeight(0), 0);
  assert.ok(Math.abs(sunHeight(600) - 1) < 1e-9 && sunHeight(1200) < 1e-9);
  assert.ok(sunHeight(-50) === 0 && sunHeight(5000) < 1e-9, 'a tick outside the day is safe');
  const pitch = (at) => plan('sun', THEMES.menu, { at })[0].from;
  assert.ok(pitch(600) > pitch(300) && pitch(300) > pitch(0) && Math.abs(pitch(300) - pitch(900)) < 1e-9);
});

test('a heart more sounds higher, up to the seventh', () => {
  const tune = (count) => plan('heart', THEMES.menu, { count }).map((step) => step.midi);
  for (let count = 2; count <= 7; count++) assert.ok(tune(count)[0] > tune(count - 1)[0]);
  assert.deepEqual(tune(20), tune(7));
});

test('every kind of visitor has a voice of its own', () => {
  const k = (i, o) => keyNote(THEMES.menu, i, o);
  const voices = WHO.map((animal) => JSON.stringify(voiceOf(k, animal)));
  assert.equal(new Set(voices).size, voices.length);
  for (const animal of ['rabbit', 'hedgehog', 'penguin', 'mouse', 'mole', 'duck', 'pip']) assert.ok(voiceOf(k, animal).length, animal);
  assert.deepEqual(voiceOf(k, 'toString'), []);
});

test('it cannot stand there is never louder than something that went well', () => {
  assert.ok(SOUNDS.no.target <= SOUNDS.wish.target - 4);
});

test('the key note of the theme lies around C5', () => {
  for (const theme of themes) assert.ok(keyNote(theme, 0) >= 72 && keyNote(theme, 0) < 84, theme.id);
});

test('an unknown name makes no sound, and a flurry of effects stays within 24 voices', () => {
  assert.deepEqual(effectPlan('nope', THEMES.menu, mulberry32(1)), []);
  assert.deepEqual(effectPlan('toString', THEMES.menu, mulberry32(1)), []);
  const ctx = new FakeContext();
  const budget = createBudget(() => 0);
  for (let i = 0; i < 40; i++) playEffect(ctx, ctx.destination, effectPlan('wish', THEMES.menu, mulberry32(i)), 0, budget);
  assert.ok(budget.peak(0, 5) <= 24);
});
