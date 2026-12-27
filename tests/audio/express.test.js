/** How the notes are played and what they are made of: small, never the same twice, and sound on one speaker too. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { THEMES } from '../../src/audio/music/themes.js';
import { voiced } from '../../src/audio/music/feast.js';
import { FEAST_TUNES } from '../../src/audio/music/tunes.js';
import { express, tensionAt } from '../../src/audio/music/express.js';
import { composeBar } from '../../src/audio/music/composer.js';
import { padApart, renderNote } from '../../src/audio/music/instruments.js';
import { bodyGain } from '../../src/audio/music/partials.js';
import { BOX } from '../../src/audio/music/feast-instruments.js';
import { MusicEngine } from '../../src/audio/music/engine.js';
import { createReverb } from '../../src/audio/music/reverb.js';
import { midiToFrequency } from '../../src/audio/music/theory.js';
import { FakeContext } from './fake-audio.js';

const song = THEMES.meadow.song;
const flat = { song, from: 0, rootOf: () => 60 };
const alike = (a, b) => {
  let [ab, aa, bb] = [0, 0, 0];
  a.forEach((v, i) => { ab += v * b[i]; aa += v * v; bb += b[i] * b[i]; });
  return ab / Math.sqrt(aa * bb);
};

test('a line breathes before a leap and between two equal notes, and never by much', () => {
  const [step, leap, same, last] = express([[0, 60, 8], [8, 62, 8], [16, 71, 8], [24, 71, 8]], flat).map((how) => how.hold);
  assert.ok(step > leap && leap >= same && last > same, `${step} ${leap} ${same} ${last}`);
  for (const theme of [...Object.values(THEMES), ...Object.keys(FEAST_TUNES).map((name) => voiced(THEMES.beach, name))]) {
    for (const { gain, hold } of express(theme.song.tune, { song: theme.song, from: 0, rootOf: () => 60 })) {
      assert.ok(gain >= 0.7 && gain <= 1.42 && hold >= 0.5 && hold < 1, theme.id);
    }
  }
});

test('the harmony swells towards the V and comes to rest at home, in minor too', () => {
  for (const one of [THEMES.meadow.song, THEMES.rocks.song]) {
    const end = tensionAt(one, 3 * 16 + 8);
    assert.ok(end > tensionAt(one, 7 * 16 + 8), 'the end of the question against that of the answer');
    assert.equal(tensionAt(one, 7 * 16 + 8), 0);
  }
});

test('a repeated note seldom sounds the same twice, and the filters are shared', () => {
  const ctx = new FakeContext({ sampleRate: 11025 });
  const engine = new MusicEngine(ctx, { music: ctx.createGain() }, { seed: 4 });
  engine.setTheme('meadow');
  engine.prepare('meadow');
  const seats = [];
  const toned = engine._toned.bind(engine);
  engine._toned = (instrument, side, tone) => {
    seats.push(`${instrument} ${tone}`);
    return toned(instrument, side, tone);
  };
  for (let i = 0; i < 256; i++) engine.onStep(i, 0.1 + i * 0.15);
  for (const name of ['organ', 'marimba', 'pizz']) {
    const tones = seats.filter((seat) => seat.startsWith(name));
    const usual = Math.max(...[0, 1, 2].map((tone) => tones.filter((seat) => seat === `${name} ${tone}`).length));
    assert.ok(tones.length > 60 && usual < tones.length * 0.9, `${name}: ${usual} of ${tones.length}`);
  }
  assert.ok(ctx.nodes.filter((node) => node.kind === 'biquad').length <= 30);
  assert.ok(Object.values(engine.wander).every((off) => Math.abs(off) < 0.02));
});

test('the same seed plays the same notes', () => {
  const notes = () => JSON.stringify(Array.from({ length: 16 }, (_, bar) => composeBar(THEMES.garden, 9, bar).byStep));
  assert.equal(notes(), notes());
});

test('the wood round a string sings along in some places and not in others', () => {
  for (const [name, body] of [['violin', 'violin'], ['bass', 'bass'], ['box', BOX], ['board', 'board']]) {
    const all = Array.from({ length: 60 }, (_, i) => bodyGain(body, 80 * 2 ** (i / 10)));
    assert.ok(Math.max(...all) > 1.15 && Math.min(...all) < 0.9 && Math.max(...all) < 4, `${name}: ${Math.min(...all)} to ${Math.max(...all)}`);
  }
});

test('the pad is wide on two speakers and whole on one', () => {
  for (const midi of [52, 56, 60, 64, 68]) {
    const { data, sampleRate } = renderNote('pad', midi);
    const from = Math.round(padApart(midiToFrequency(midi)) * sampleRate);
    const right = data.map((_, i) => data[(i + from) % data.length]);
    const same = alike(data, right);
    assert.ok(same > 0.1 && same < 0.9, `${midi}: ${same.toFixed(2)}`);
  }
});

test('the room is a little different in each ear, not another room', () => {
  const { convolver } = createReverb(new FakeContext({ sampleRate: 22050 }), { seed: 11 });
  const same = alike(convolver.buffer.getChannelData(0), convolver.buffer.getChannelData(1));
  assert.ok(same > 0.3 && same < 0.7, same.toFixed(2));
});
