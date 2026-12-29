/** How the notes are played and what they are made of: small, never the same twice, and sound on one speaker too. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { expressRules } from 'pips-engine/testing/sound-rules.js';
import { composeBar } from '../../src/audio/music/composer.js';
import { MusicEngine } from '../../src/audio/music/engine.js';
import { express, tensionAt } from '../../src/audio/music/express.js';
import { BOX } from '../../src/audio/music/feast-instruments.js';
import { voiced } from '../../src/audio/music/feast.js';
import { padApart, renderNote } from '../../src/audio/music/instruments.js';
import { bodyGain } from '../../src/audio/music/partials.js';
import { createReverb } from '../../src/audio/music/reverb.js';
import { THEMES } from '../../src/audio/music/themes.js';
import { midiToFrequency } from '../../src/audio/music/theory.js';
import { FEAST_TUNES } from '../../src/audio/music/tunes.js';

expressRules({
  themes: THEMES,
  music: { express, tensionAt, padApart, renderNote, bodyGain, MusicEngine, createReverb, midiToFrequency },
  pieces: [...Object.values(THEMES), ...Object.keys(FEAST_TUNES).map((name) => voiced(THEMES.beach, name))],
  first: 'meadow',
  harmony: null,
  bodies: ['violin', 'bass', BOX, 'board'],
  always: ['organ', 'marimba', 'pizz'],
  filters: 30,
  wander: 0.02,
});

test('the harmony swells towards the V and comes to rest at home, in minor too', () => {
  for (const one of [THEMES.meadow.song, THEMES.rocks.song]) {
    const end = tensionAt(one, 3 * 16 + 8);
    assert.ok(end > tensionAt(one, 7 * 16 + 8), 'the end of the question against that of the answer');
    assert.equal(tensionAt(one, 7 * 16 + 8), 0);
  }
});

test('the same seed plays the same notes', () => {
  const notes = () => JSON.stringify(Array.from({ length: 16 }, (_, bar) => composeBar(THEMES.garden, 9, bar).byStep));
  assert.equal(notes(), notes());
});
