/** The voices of the feasts: the same tunes, another band, and never more memory than the park may take. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { THEMES } from '../../src/audio/music/themes.js';
import { voiced } from '../../src/audio/music/feast.js';
import { composeBar, stepsPerBar } from '../../src/audio/music/composer.js';
import { createBank, notesFor, INSTRUMENT_OF, isHard } from '../../src/audio/music/bank.js';
import { MusicEngine } from '../../src/audio/music/engine.js';
import { stepSecondsFor } from '../../src/audio/music/sequencer.js';
import { createParkDoor } from '../../src/audio/music/park-door.js';
import { THEMES as FEASTS } from '../../src/shared/themes/index.js';
import { FakeContext } from './fake-audio.js';

const park = Object.values(THEMES).filter((theme) => theme.parts);
const NAMES = Object.keys(FEASTS);
const bars = (theme, seed = 3, count = 64) => {
  const cache = new Map();
  return Array.from({ length: count }, (_, bar) => composeBar(theme, seed, bar, cache).byStep.flat());
};

test('every feast has a band of its own for every place, and leaves the tune as it is', () => {
  for (const theme of park) {
    for (const name of NAMES) {
      const feast = voiced(theme, name);
      assert.notEqual(feast, theme, `${theme.id} ${name}`);
      assert.equal(feast, voiced(theme, name), 'one object for one feast');
      assert.equal(feast.song.tune, theme.song.tune, 'no carol: the tune of the place');
      assert.notDeepEqual(feast.song.band, theme.song.band);
      const notes = (of) => bars(of).flat().filter((event) => event.layer === 'melody').map((event) => [event.step, event.midi]);
      assert.deepEqual(notes(feast).map((note) => note[1] % 12), notes(theme).map((note) => note[1] % 12), `${theme.id} ${name}`);
    }
  }
  assert.equal(voiced(THEMES.menu, 'christmas'), THEMES.menu, 'the start screen is never dressed');
  assert.equal(voiced(THEMES.meadow, 'plain'), THEMES.meadow);
  assert.equal(voiced(THEMES.meadow, null), THEMES.meadow);
});

test('sleigh bells on every beat, a gong once a phrase in the evening, a low clarinet and a xylophone', () => {
  for (const theme of park) {
    const bells = bars(voiced(theme, 'christmas'), 3, 4);
    for (const bar of bells) {
      const sleigh = bar.filter((event) => event.voice === 'sleigh').map((event) => event.step);
      assert.deepEqual(sleigh, Array.from({ length: stepsPerBar(theme) / 4 }, (_, beat) => beat * 4), theme.id);
    }
    const gongs = bars(voiced(theme, 'lunar'), 3, 8).flat().filter((event) => event.voice === 'gong');
    assert.equal(gongs.length, theme.id === 'evening' ? 2 : 0, theme.id);
    const spooky = bars(voiced(theme, 'halloween'), 3, 16).flat();
    assert.ok(spooky.some((event) => event.voice === 'xylo'), theme.id);
    const low = spooky.filter((event) => event.layer === 'counter');
    assert.ok(low.length && low.every((event) => event.voice === 'clarinet' && event.midi <= 62), theme.id);
  }
});

test('a feast keeps every voice whole, and every note it asks for is one that is built', () => {
  for (const theme of park) {
    for (const name of NAMES) {
      const feast = voiced(theme, name);
      const notes = notesFor(feast);
      for (const event of bars(feast).flat()) {
        const instrument = INSTRUMENT_OF[event.voice];
        assert.ok(instrument, event.voice);
        const hard = isHard(instrument, event.layer);
        for (const midi of event.tones ?? [event.midi || 60]) {
          const base = ['brush', 'wood', 'sleigh'].includes(instrument) ? 60 : Math.round(midi / 4) * 4;
          assert.ok(notes.has(`${instrument}:${hard ? 'hard' : 'soft'}:${base}`), `${theme.id} ${name}: ${instrument} ${midi}`);
        }
      }
      for (const part of ['arp', 'counter']) {
        const count = (of) => bars(of).flat().filter((event) => event.layer === part).length;
        assert.equal(count(feast), count(theme), `${theme.id} ${name} ${part}`);
      }
    }
  }
});

const stubContext = () => ({
  createBuffer(channels, length, sampleRate) {
    const data = new Float32Array(length);
    return { length, sampleRate, getChannelData: () => data };
  },
});

test('a dressed park takes no more memory than an undressed one may', () => {
  const bank = createBank(stubContext());
  for (const theme of park) {
    for (const name of NAMES) {
      bank.use(voiced(theme, name));
      bank.buildAll();
      assert.ok(bank.bytes() < 8.5e6, `${theme.id} ${name}: ${(bank.bytes() / 1e6).toFixed(2)} MB`);
    }
  }
});

test('the voices change at the bar line, when the place is dressed and when it is not any more', () => {
  const ctx = new FakeContext();
  const engine = new MusicEngine(ctx, { music: ctx.destination }, { seed: 5 });
  engine.setTheme('meadow');
  const q = stepSecondsFor(THEMES.meadow.bpm);
  const run = (from, to) => { for (let step = from; step < to; step++) engine.onStep(step, step * q); };
  run(0, 5);
  engine.setFeast('halloween');
  run(5, 16);
  assert.equal(engine.song.theme, THEMES.meadow, 'not in the middle of a bar');
  run(16, 17);
  assert.equal(engine.song.theme, voiced(THEMES.meadow, 'halloween'));
  assert.equal(engine.themeId, 'meadow');
  assert.equal(engine.song.startStep, 0, 'the tune goes on where it was');
  engine.setFeast(null);
  run(17, 33);
  assert.equal(engine.song.theme, THEMES.meadow);
});

test('the door tells the feast of the park, and none on the start screen', () => {
  const door = createParkDoor(null);
  door.hear([], { area: 'meadow', feast: 'lunar' });
  assert.equal(door.feast('park'), 'lunar');
  assert.equal(door.feast('menu'), null);
  door.hear([], { area: 'meadow' });
  assert.equal(door.feast('park'), null);
});
