/** The themes with a tune: it sings, the band keeps moving, nothing rubs, and it takes long to come back. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { THEMES } from '../../src/audio/music/themes.js';
import { voiced } from '../../src/audio/music/feast.js';
import { openOn } from '../../src/audio/music/tunes.js';
import { THEMES as FEASTS } from '../../src/shared/themes/index.js';
import { composeBar, stepsPerBar } from '../../src/audio/music/composer.js';
import { phraseAt, phraseOf, tunesOf, ROLES, TURN } from '../../src/audio/music/lines.js';
import { MusicEngine } from '../../src/audio/music/engine.js';
import { stepSecondsFor } from '../../src/audio/music/sequencer.js';
import { createAudio } from '../../src/audio/index.js';
import { FakeContext, fakeWindow } from './fake-audio.js';

/** Every theme, and every place as each feast plays it. */
const pieces = Object.values(THEMES).flatMap((theme) => [theme, ...(theme.parts ? Object.keys(FEASTS).map((name) => voiced(theme, name)) : [])]);
const nameOf = (theme) => `${theme.id} ${theme.feast ?? ''}`.trim();
/** The same with one tune each, so that every tune is looked at in every key it is played in. */
const songs = [...new Map(pieces.flatMap(tunesOf).map((theme) => [JSON.stringify([theme.id, theme.song.tune]), theme])).values()];
const SEEDS = [1, 2, 3, 4, 5];
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const mod = (n, m) => ((n % m) + m) % m;

/** The pitch classes of the chord on a degree of the theme's scale. */
const chordOn = (theme, degree) => [0, 2, 4].map((up) => mod(theme.tonic + MAJOR[(degree + up) % 7], 12));

/**
 * The rules for a tune, written out on their own (the game has its own check for
 * the variations it makes): a reason for every fault of a phrase of four bars.
 */
function lineFaults(theme, line, { half, next, bells = false, turns = false }) {
  const s = theme.song.beats * 4;
  const faults = [];
  const chordAt = (step) => theme.song.chords[half * 4 + Math.floor(step / s)][step % s < 8 ? 0 : 1];
  const onChord = (midi, step) => chordOn(theme, chordAt(step)).includes(mod(midi, 12));
  const strong = (step) => step % s === 0 || (theme.song.beats === 4 && step % s === 8);
  for (let bar = 0; bar < 4; bar++) {
    if (!line.some(([step]) => step === bar * s)) faults.push(`1: no note on the first beat of bar ${bar + 1}`);
  }
  line.forEach(([step, midi, length], i) => {
    const after = line[i + 1];
    const to = after ? after[1] : next;
    const move = to - midi;
    const where = `at step ${step}`;
    if (after && after[0] - step - length > 2) faults.push(`2: a hole ${where}`);
    if (!after && 4 * s - step - length > s / 2) faults.push(`2: ends ${where}, long before the phrase does`);
    if (length > 8 && step < 3 * s) faults.push(`3: stands still ${where}`);
    if (!bells && after && Math.abs(move) > 9) faults.push(`4: a leap of ${move} ${where}`);
    if (!bells && after && Math.abs(move) > 5) {
      const then = (line[i + 2]?.[1] ?? next) - to;
      if (Math.sign(then) === Math.sign(move) && Math.abs(then) > 2) faults.push(`4: a leap goes on ${where}`);
    }
    if (!onChord(midi, step)) {
      const byStep = Math.abs(move) > 0 && Math.abs(move) <= 2;
      if (strong(step) || length > 4) {
        if (!(length <= 4 && byStep)) faults.push(`5: off the chord on a strong or long note ${where}`);
      } else {
        const reached = i > 0 && Math.abs(midi - line[i - 1][1]) <= 2;
        if (!(Math.abs(move) <= 2 || (length <= 2 && reached))) faults.push(`6: off the chord and left by a leap ${where}`);
      }
    }
    if (!MAJOR.includes(mod(midi - theme.tonic, 12))) faults.push(`key ${where}`);
  });
  const [lastStep, lastMidi] = line.at(-1);
  const home = theme.song.home ?? 0;
  if (half === 0) {
    const open = openOn(home);
    if (theme.song.chords[3][1] !== open || !chordOn(theme, open).includes(mod(lastMidi, 12))) faults.push('7: the question does not end on the V');
  } else {
    const rests = line.some(([step, midi, length]) => step >= 3 * s && length >= 2 && chordAt(step) === home
      && chordOn(theme, home).includes(mod(midi, 12)));
    if (!rests) faults.push('7: the answer does not come home');
  }
  // After its breath another tune may begin in another register; the same one goes on where it was.
  if (Math.abs(next - lastMidi) > (turns ? 24 : 9)) faults.push(`7: ${next - lastMidi} to the next phrase after step ${lastStep}`);
  const pitches = line.map((note) => note[1]);
  if (Math.max(...pitches) - Math.min(...pitches) > 17) faults.push('8: more than 17 semitones');
  return faults;
}

const written = (theme, half) => lineFaults(theme, phraseOf(theme, half), { half, next: phraseOf(theme, 1 - half)[0][1] });

test('every written tune passes the line checks, and two of its bars share a rhythm', () => {
  for (const theme of songs) {
    assert.deepEqual([written(theme, 0), written(theme, 1)], [[], []], theme.id);
    const s = theme.song.beats * 4;
    const rhythms = Array.from({ length: 8 }, (_, bar) => theme.song.tune.filter((n) => Math.floor(n[0] / s) === bar).map((n) => n[0] % s).join());
    assert.ok(new Set(rhythms).size < 8, theme.id);
  }
});

test('the line checks catch a broken tune', () => {
  const theme = THEMES.menu;
  const broken = (change) => {
    const tune = change(theme.song.tune.map((note) => [...note]));
    return written({ ...theme, song: { ...theme.song, tune } }, 0).join('; ');
  };
  assert.match(broken((tune) => tune.filter((note) => note[0] < 16 || note[0] >= 32)), /1: no note on the first beat of bar 2.*2: a hole/);
  assert.match(broken((tune) => tune.map((note) => (note[0] === 0 ? [0, note[1] + 5, note[2]] : note))), /5: off the chord/);
  assert.match(broken((tune) => tune.map((note, i) => (i === 2 ? [note[0], note[1] + 12, note[2]] : note))), /4: a leap/);
});

test('every phrase that can be played passes the line checks, also where one joins the next', () => {
  for (const theme of pieces) {
    for (const seed of SEEDS) {
      let before = null;
      for (let index = 0; index < 80; index++) {
        const phrase = phraseAt(theme, seed, index);
        const turns = Boolean(theme.other) && index % TURN === TURN - 1;
        const faults = lineFaults(phrase.theme, phrase.line, { half: phrase.half, next: phrase.next, bells: phrase.role === 'bells', turns });
        assert.deepEqual(faults, [], `${theme.id} seed ${seed} phrase ${index} (${phrase.role})`);
        if (before && before.theme === phrase.theme) {
          const leap = Math.abs(phrase.line[0][1] - before.line.at(-1)[1]);
          assert.ok(leap <= 9, `${theme.id} seed ${seed}: join before phrase ${index}`);
        }
        before = phrase;
      }
    }
  }
});

test('the roles: question and answer in turn, as written first and at least once in four', () => {
  assert.equal(ROLES.length, 8);
  for (let from = 0; from < ROLES.length; from++) {
    assert.ok([0, 1, 2, 3].some((i) => ROLES[(from + i) % 8] === 'tune'), `from ${from}`);
  }
  for (const theme of songs) {
    const s = theme.song.beats * 4;
    const other = { vary: 0, own: 0 };
    for (const seed of SEEDS) {
      for (let index = 0; index < 40; index++) {
        const phrase = phraseAt(theme, seed, index);
        const source = phraseOf(theme, index % 2);
        const lastBar = (line) => line.filter((note) => note[0] >= 3 * s);
        assert.equal(phrase.half, index % 2);
        assert.equal(phrase.role, ROLES[index % 8]);
        assert.deepEqual(lastBar(phrase.line), lastBar(source), `${theme.id} ${phrase.role}: the last bar is as written`);
        if (phrase.role === 'tune' || index < 2) assert.deepEqual(phrase.line, source);
        else if (phrase.role !== 'bells' && JSON.stringify(phrase.line) !== JSON.stringify(source)) other[phrase.role]++;
        if (phrase.role === 'bells') {
          const early = phrase.line.filter((note) => note[0] < 3 * s);
          assert.ok(early.length === 6 && early.every((note) => note[0] % s === 0 || note[0] % s === 8), theme.id);
        }
      }
    }
    assert.ok(other.vary > 20 && other.own > 10, `${theme.id}: ${JSON.stringify(other)}`);
  }
});

/** Every note of `bars` bars with its time in seconds from the start, as the engine would place it. */
function performance(theme, seed, bars) {
  const q = stepSecondsFor(theme.bpm);
  const s = stepsPerBar(theme);
  const cache = new Map();
  return Array.from({ length: bars }, (_, bar) => composeBar(theme, seed, bar, cache).byStep.flat().map((event) => ({
    ...event,
    at: (bar * s + event.step + (event.step % 4 === 2 ? theme.swing : 0)) * q + event.off,
    seconds: event.dur * q,
  }))).flat().sort((a, b) => a.at - b.at);
}

const percussion = (note) => ['brush', 'wood', 'sleigh'].includes(note.voice);

test('for 160 bars the band never waits longer than 0.65 s with a new note', () => {
  for (const theme of pieces) {
    for (const seed of SEEDS) {
      const notes = performance(theme, seed, 160).filter((note) => !percussion(note));
      for (let i = 1; i < notes.length; i++) {
        const gap = notes[i].at - notes[i - 1].at;
        assert.ok(gap <= 0.65, `${nameOf(theme)} seed ${seed}: ${gap.toFixed(2)} s before ${notes[i].at.toFixed(1)} s`);
      }
    }
  }
});

test('no accompanying note is struck a semitone from a sounding tune note', () => {
  for (const theme of pieces) {
    for (const seed of SEEDS) {
      const notes = performance(theme, seed, 160).filter((note) => !percussion(note));
      const tune = notes.filter((note) => note.layer === 'melody');
      for (const note of notes) {
        if (note.layer === 'melody') continue;
        // 60 ms either way: a tune note that starts while the other one is being struck, or is just being let go.
        const rub = tune.find((sung) => Math.abs(sung.midi - note.midi) === 1 && sung.at < note.at + 0.06 && note.at < sung.at + sung.seconds - 0.06);
        assert.ok(!rub, `${nameOf(theme)} seed ${seed}: ${note.layer} ${note.midi} against ${rub?.midi} at ${note.at.toFixed(1)} s`);
      }
    }
  }
});

test('in 40 phrases at least 36 differ, and none comes back within 10', () => {
  for (const theme of pieces) {
    for (const seed of SEEDS) {
      const cache = new Map();
      const phrases = Array.from({ length: 40 }, (_, index) => JSON.stringify([0, 1, 2, 3].map((bar) => composeBar(theme, seed, index * 4 + bar, cache)
        .byStep.flat().map((e) => [e.step, e.layer, e.voice, e.midi, e.dur]))));
      assert.ok(new Set(phrases).size >= 36, `${nameOf(theme)} seed ${seed}: ${new Set(phrases).size}`);
      phrases.forEach((phrase, i) => assert.ok(!phrases.slice(i + 1, i + 10).includes(phrase), `${nameOf(theme)} seed ${seed}: phrase ${i} returns`));
    }
  }
});

test('it starts with tune, chords and bass, and the other layers join', () => {
  for (const theme of songs.filter((one) => !one.parts)) {
    const after = (from) => (from * stepsPerBar(theme) - 1) * stepSecondsFor(theme.bpm);
    const layers = (from) => new Set(performance(theme, 3, from + 4).filter((n) => n.at >= after(from)).map((n) => n.layer));
    assert.ok(!layers(0).has('counter') && !layers(0).has('shaker') && !layers(0).has('tick'), theme.id);
    assert.ok(layers(8).has('counter'), theme.id);
  }
});

/** A made-up tune: one long note to a bar, on the root of C. */
const madeUp = (id, beats) => ({
  ...THEMES.menu,
  id,
  song: {
    ...THEMES.menu.song, beats, chords: Array.from({ length: 8 }, () => [0, 0]),
    tune: Array.from({ length: 8 }, (_, bar) => [bar * beats * 4, 72, beats * 4]),
  },
});

test('a made-up tune plays in four and in three quarter time', () => {
  for (const theme of [madeUp('four', 4), madeUp('three', 3)]) {
    const bar = composeBar(theme, 1, 0);
    assert.equal(bar.byStep.length, theme.song.beats * 4);
    assert.deepEqual(bar.byStep[0].filter((e) => e.layer === 'melody').map((e) => e.midi), [72]);
  }
});

/** The engine on a fake context, with the song that sounds at each step. */
function engineOn(theme) {
  const ctx = new FakeContext({ sampleRate: 8000 });
  const engine = new MusicEngine(ctx, { music: ctx.createGain() }, { seed: 2 });
  engine.setTheme(theme);
  let step = 0;
  const run = (count) => {
    for (let i = 0; i < count; i++, step++) engine.onStep(step, step * 0.15);
  };
  return { ctx, engine, run };
}

test('a change of theme falls on a bar line', () => {
  const { engine, run } = engineOn('menu');
  const starts = [];
  const start = engine._startSong.bind(engine);
  engine._startSong = (id, step, time) => {
    starts.push([id, step]);
    start(id, step, time);
  };
  run(5);
  engine.setTheme('garden');
  run(20);
  engine.setTheme('beach');
  run(20);
  assert.deepEqual(starts, [['menu', 0], ['garden', 16], ['beach', 32]]);
});

test('a new song starts at full level and the old one dies quickly', () => {
  const { engine, run } = engineOn('menu');
  run(1);
  const old = engine.song.bus;
  engine.setTheme('beach');
  run(16);
  const at = 16 * 0.15;
  assert.equal(engine.song.bus.gain.at(at), 1);
  assert.ok(old.gain.at(at + 0.5) < 0.05);
});

test('after a silence a song starts again at bar 1', () => {
  for (const [id, again] of [['menu', true], ['evening', true]]) {
    const { engine, run } = engineOn(id);
    run(5);
    const before = engine.song;
    engine.restart();
    run(1);
    assert.equal(engine.song !== before, again, id);
    assert.equal(engine.bar.barIndex, 0);
    run(16);
    assert.equal(engine.bar.barIndex, 1, 'and only once');
  }
});

test('the game asks for that restart only after more than two seconds without music', () => {
  const win = fakeWindow();
  const clock = { ms: 0 };
  const audio = createAudio({ window: win, document: { hidden: false }, seed: 1, now: () => clock.ms });
  audio.unlock();
  const ctx = win.contexts[0];
  const run = (ms, ticks) => {
    for (let i = 0; i < ticks; i++) {
      clock.ms += ms;
      ctx.currentTime += ms / 1000;
      for (const timer of win.intervals) timer.fn();
    }
  };
  // Every song starts with a bus of its own that is set to 1.
  const songsStarted = () => ctx.nodes.filter((node) => node.kind === 'gain' && node.gain.events.some((e) => e.type === 'set' && e.value === 1)).length;
  run(50, 40);
  audio.setMuted(true);
  clock.ms += 1000;
  audio.setMuted(false);
  run(50, 10);
  assert.equal(songsStarted(), 1, 'a short break');
  audio.setMuted(true);
  clock.ms += 5000;
  audio.setMuted(false);
  run(50, 10);
  assert.equal(songsStarted(), 2);
});
