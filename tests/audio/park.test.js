/** The voices of the rides: each worth hearing alone, all of them fitting together, and one song from place to place. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { THEMES } from '../../src/audio/music/themes.js';
import { voiced } from '../../src/audio/music/feast.js';
import { THEMES as FEASTS } from '../../src/shared/themes/index.js';
import { composeBar, stepsPerBar } from '../../src/audio/music/composer.js';
import { VOICE_OF, VOICES } from '../../src/audio/music/park.js';
import { MusicEngine } from '../../src/audio/music/engine.js';
import { stepSecondsFor } from '../../src/audio/music/sequencer.js';
import { triad } from '../../src/audio/music/theory.js';
import { FakeContext } from 'pips-engine/testing/fake-audio.js';

const PLACES = ['meadow', 'garden', 'beach', 'wood', 'rocks', 'mountain'];
/** Places that touch on the island. */
const NEXT_TO = [
  ['meadow', 'garden'], ['meadow', 'beach'], ['meadow', 'wood'], ['garden', 'beach'], ['garden', 'wood'], ['garden', 'rocks'], ['garden', 'mountain'],
  ['beach', 'rocks'], ['rocks', 'mountain'], ['mountain', 'wood'],
];
const park = Object.values(THEMES).filter((theme) => theme.parts);
/** Every place and the evening, and each of them dressed for each feast. */
const dressed = park.flatMap((theme) => [theme, ...Object.keys(FEASTS).map((name) => voiced(theme, name))]);
const nameOf = (theme) => `${theme.id} ${theme.feast ?? ''}`.trim();
const SEEDS = [1, 2, 3];
const BARS = 160;
/** Sharps of a major key, flats below zero. */
const sharps = (tonic) => [0, -5, 2, -3, 4, -1, 6, 1, -4, 3, -2, 5][tonic % 12];

/** Every note with its time, as the engine would place it. */
const played = (theme, seed) => {
  const q = stepSecondsFor(theme.bpm);
  const s = stepsPerBar(theme);
  const cache = new Map();
  return Array.from({ length: BARS }, (_, bar) => composeBar(theme, seed, bar, cache).byStep.flat().map((event) => ({
    ...event,
    part: VOICE_OF[event.layer],
    bar,
    at: (bar * s + event.step + (event.step % 4 === 2 ? theme.swing : 0)) * q + event.off,
    seconds: event.dur * q,
  }))).flat().sort((a, b) => a.at - b.at);
};
const scores = new Map(dressed.map((theme) => [theme, SEEDS.map((seed) => played(theme, seed))]));
const pitched = (note) => !['brush', 'wood', 'sleigh', 'gong'].includes(note.voice);

test('one beat for all places, and neighbours differ by at most one sharp or flat; so does the evening', () => {
  assert.deepEqual(park.map((theme) => theme.id), [...PLACES, 'evening']);
  assert.equal(new Set(PLACES.map((id) => THEMES[id].bpm)).size, 1);
  for (const [a, b] of [...NEXT_TO, ...PLACES.map((id) => [id, 'evening'])]) {
    assert.ok(Math.abs(sharps(THEMES[a].tonic) - sharps(THEMES[b].tonic)) <= 1, `${a} ${b}`);
  }
});

test('no voice is lost against the tune: the coaster and the calm one play their whole rhythm', () => {
  for (const theme of dressed) {
    for (const notes of scores.get(theme)) {
      for (const name of ['coaster', 'calm']) {
        const mine = notes.filter((note) => note.part === name);
        const want = (BARS / 2) * (theme.parts[name].steps[0].length + theme.parts[name].steps[1].length);
        assert.equal(mine.length, want, `${nameOf(theme)} ${name}`);
      }
    }
  }
});

test('a voice alone on the ground never waits long, and the ground alone never falls silent', () => {
  for (const theme of dressed) {
    const beat = 60 / theme.bpm;
    for (const notes of scores.get(theme)) {
      for (const name of VOICES) {
        const heard = notes.filter((note) => pitched(note) && (note.part === 'ground' || note.part === name) && note.layer !== 'pad');
        for (let i = 1; i < heard.length; i++) {
          const gap = heard[i].at - heard[i - 1].at;
          assert.ok(gap <= beat * 1.55 + 0.05, `${nameOf(theme)} ${name}: ${gap.toFixed(2)} s in bar ${heard[i].bar}`);
        }
      }
    }
  }
});

test('coaster, calm voice, tune and chords are never struck a semitone apart', () => {
  for (const theme of dressed) {
    for (const notes of scores.get(theme)) {
      const found = [];
      const lines = notes.filter((note) => ['carousel', 'coaster', 'calm'].includes(note.part));
      let first = 0;
      for (const note of notes.filter((one) => pitched(one) && one.layer !== 'pad')) {
        while (lines[first] && lines[first].at < note.at - 4) first++;
        for (let i = first; i < lines.length && lines[i].at < note.at + 0.06; i++) {
          const line = lines[i];
          if (line.part === note.part || Math.abs(line.midi - note.midi) !== 1) continue;
          if (note.at < line.at + line.seconds - 0.06) found.push(
             `${nameOf(theme)} bar ${note.bar} step ${note.step}: ${note.part} ${note.midi} on ${line.part} ${line.midi}`);
        }
      }
      assert.deepEqual(found, []);
    }
  }
});

test('the coaster climbs and dives, the calm voice walks', () => {
  for (const theme of dressed) {
    for (const notes of scores.get(theme)) {
      const moves = (name) => {
        const line = notes.filter((note) => note.part === name);
        return line.slice(1).map((note, i) => Math.abs(note.midi - line[i].midi));
      };
      const coaster = notes.filter((note) => note.part === 'coaster').map((note) => note.midi);
      assert.ok(Math.max(...coaster) - Math.min(...coaster) >= 12, nameOf(theme));
      for (const name of ['coaster', 'calm']) assert.ok(Math.max(...moves(name)) <= 12, `${nameOf(theme)} ${name}: ${Math.max(...moves(name))}`);
      const calm = moves('calm');
      assert.ok(calm.filter((move) => move <= 4).length > calm.length * 0.7, nameOf(theme));
    }
  }
});

test('going to the next place, no chord meets more than one of its notes a semitone away', () => {
  const tones = (theme, degree) => triad('major', theme.tonic, degree).map((midi) => midi % 12);
  for (const [a, b] of NEXT_TO.flatMap(([one, two]) => [[one, two], [two, one]])) {
    for (let bar = 0; bar < 8; bar++) {
      const left = tones(THEMES[a], THEMES[a].song.chords[bar][1]);
      const come = tones(THEMES[b], THEMES[b].song.chords[(bar + 1) % 8][0]);
      // A leading note that goes up to the new chord is what every cadence does.
      const outside = come.filter((tone) => !tones(THEMES[a], 0).concat(tones(THEMES[a], 3), tones(THEMES[a], 4)).includes(tone));
      assert.ok(outside.length <= 1, `${a} to ${b} after bar ${bar + 1}: ${left} then ${come}`);
    }
  }
});

function engineOn(theme) {
  const ctx = new FakeContext({ sampleRate: 8000 });
  const engine = new MusicEngine(ctx, { music: ctx.createGain() }, { seed: 2 });
  engine.setTheme(theme);
  engine.prepare(theme);
  let step = 0;
  const run = (count) => {
    const before = ctx.nodes.filter((node) => node.kind === 'noise').length;
    for (let i = 0; i < count; i++, step++) engine.onStep(step, step * stepSecondsFor(THEMES[engine.themeId].bpm));
    return ctx.nodes.filter((node) => node.kind === 'noise').length - before;
  };
  return { engine, run };
}

test('a voice nobody hears costs nothing, and one that joins comes in little by little', () => {
  const { engine, run } = engineOn('meadow');
  const all = run(64);
  engine.setVoices({ carousel: 0, coaster: 0, calm: 0, stall: 0 });
  run(64);
  const few = run(64);
  assert.ok(few < all * 0.55 && few > 20, `${few} of ${all}`);
  engine.setVoices({ coaster: 0.8, nonsense: 1, calm: Number.NaN });
  run(1);
  assert.ok(engine.voices.coaster.now > 0 && engine.voices.coaster.now < 0.35);
  run(32);
  assert.ok(Math.abs(engine.voices.coaster.now - 0.8) < 0.01);
  assert.equal(engine.voices.calm.to, 0);
});

test('the start screen does not listen to the rides', () => {
  const one = engineOn('menu');
  const two = engineOn('menu');
  two.engine.setVoices({ ground: 0, carousel: 0, coaster: 0, calm: 0, stall: 0 });
  assert.equal(one.run(64), two.run(64));
});

test('from place to place the song goes on in the next bar; from the start screen it begins', () => {
  const { engine, run } = engineOn('meadow');
  run(16 * 5 + 3);
  engine.setTheme('garden');
  run(14);
  assert.equal(engine.song.theme.id, 'garden');
  assert.equal(engine.bar.barIndex, 6);
  run(16);
  assert.equal(engine.bar.barIndex, 7);
  engine.setTheme('rocks');
  run(16);
  assert.equal(engine.bar.barIndex, 8);
  assert.equal(engine.song.theme.id, 'rocks');
  engine.restart();
  run(1);
  assert.equal(engine.bar.barIndex, 0, 'after a silence it begins');
  engine.setTheme('menu');
  run(16);
  assert.equal(engine.bar.barIndex, 0);
});

test('the next four bars are written a bar ahead, on a step of their own', () => {
  const ctx = new FakeContext();
  const engine = new MusicEngine(ctx, { music: ctx.destination }, { seed: 3, now: () => 0 });
  engine.setTheme('meadow');
  for (let step = 0; step <= 3 * 16 + 1; step++) engine.onStep(step, step * stepSecondsFor(THEMES.meadow.bpm));
  assert.ok(engine.song.planCache.has(1), 'the second phrase is there before its first bar');
});
