/** A show with a tune of its own: the Moonflower's waltz, which show is heard, and playing it in step with it. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createShowTune, showOf, underShow, SHOW_TUNES } from '../../src/audio/music/show-tune.js';
import { createParkDoor } from '../../src/audio/music/park-door.js';
import { MusicEngine } from '../../src/audio/music/engine.js';
import { INSTRUMENT_OF } from '../../src/audio/music/bank.js';
import { SHOW, EVENING } from '../../src/render/rides/moonflower-time.js';
import { SHOWS } from '../../src/render/rides/index.js';
import { RIDES } from '../../src/shared/catalog/index.js';
import { TICKS_PER_SECOND } from '../../src/shared/clock.js';
import { FakeContext } from 'pips-engine/testing/fake-audio.js';

const flower = (show, near = 1) => ({ kind: 'moonflower', show, near, side: 0, playing: true });

/** An engine that only keeps what it is asked to play. */
function listener() {
  const played = [];
  const gain = { level: 0, setTargetAtTime(value) { this.level = value; } };
  const engine = { ctx: { currentTime: 100 }, aside: () => ({ out: { gain }, live: {} }), note: (way, note, at) => played.push({ note, at }) };
  return { engine, played, gain, tune: createShowTune(engine) };
}

/** Lets the clock run `seconds`, as the sequencer and the game do: a step every 0.15 s. */
function run({ engine, tune }, from, seconds, near = 1) {
  const began = engine.ctx.currentTime - from;
  for (let at = engine.ctx.currentTime; at <= began + from + seconds; at += 0.15) {
    engine.ctx.currentTime = at;
    tune.hear(showOf([flower(at - began, near)]));
    tune.step(at + 0.3);
  }
}

test('the waltz fits in the show, comes home, keeps to F major and to instruments that exist', () => {
  const notes = SHOW_TUNES.moonflower;
  assert.ok(notes.length > 100);
  assert.ok(notes[0].at >= 0.3);
  for (const [i, note] of notes.entries()) {
    assert.ok(i === 0 || note.at >= notes[i - 1].at, 'in the order of time');
    assert.ok(note.at + note.dur <= SHOW + 0.01, `${note.at} + ${note.dur}`);
    // The C sharp only over the chord of A, which leads to D minor.
    const a = notes.some(({ layer, at, midi }) => layer === 'bass' && midi === 40 && note.at >= at - 0.01 && note.at < at + 2.25);
    assert.ok([0, 2, 4, 5, 7, 9, 10, ...(a ? [1] : [])].includes(note.midi % 12), `${note.midi}`);
    assert.ok(!a || note.midi % 12 !== 0, `${note.midi} rubs against the C sharp`);
    assert.ok(INSTRUMENT_OF[note.voice], note.voice);
    assert.ok(note.vel > 0 && note.vel < 0.7, 'soft');
  }
  const melody = notes.filter((note) => note.layer === 'melody');
  const barOf = (at) => Math.floor((at - 0.5) / 2.25 + 1e-6);
  const inBar = (bar) => melody.filter((note) => barOf(note.at) === bar).map((note) => note.midi);
  assert.deepEqual([1, 2, 3].map(inBar), [17, 18, 19].map(inBar), 'she comes to rest with what she began with');
  assert.equal(melody.at(-1).midi % 12, 5, 'home');
});

test('the nearest show that runs is heard; none while the sun is dragged or stands', () => {
  assert.equal(showOf([{ kind: 'carousel', near: 1, show: 3 }, { kind: 'moonflower', near: 1 }]), null);
  assert.equal(showOf([flower(3, 0.05)]), null);
  const found = showOf([flower(3, 0.4), flower(7, 0.9)]);
  assert.equal(found.at, 7);
  assert.equal(showOf([flower(7)], { dragged: true }), null);
  assert.equal(showOf([flower(7, 0.9)], {}, found).still, true);
  assert.equal(showOf([flower(7.15, 0.9)], {}, found).still, false);
  assert.equal(underShow(null), 1);
  assert.ok(underShow(found) < 0.3);
  assert.equal(underShow({ ...found, still: true }), 1);
});

test('every note is played once, at its moment in the show', () => {
  const heard = listener();
  run(heard, 0, SHOW + 1);
  assert.equal(heard.played.length, SHOW_TUNES.moonflower.length);
  for (const { note, at } of heard.played) assert.ok(Math.abs(at - 100 - note.at) < 0.2, `${note.at} at ${at - 100}`);
});

test('come to halfway, it goes on from there; the sun turned back, it starts again', () => {
  const heard = listener();
  run(heard, 20, 3);
  assert.ok(heard.played.length > 0);
  for (const { note } of heard.played) assert.ok(note.at >= 19.9 && note.at < 23.5, `${note.at}`);
  heard.played.length = 0;
  run(heard, 2, 3);
  assert.ok(heard.played.length > 0);
  assert.ok(heard.played[0].note.at >= 1.9 && heard.played[0].note.at < 3);
});

test('a show that stands still or is gone falls silent', () => {
  const heard = listener();
  run(heard, 5, 2);
  assert.ok(heard.gain.level > 0.9);
  const before = showOf([flower(7)]);
  heard.tune.hear(showOf([flower(7)], {}, before));
  assert.equal(heard.gain.level, 0);
  heard.played.length = 0;
  heard.tune.step(heard.engine.ctx.currentTime + 3);
  assert.equal(heard.played.length, 0);
});

test('farther off it is softer', () => {
  const heard = listener();
  run(heard, 5, 1, 0.5);
  assert.equal(heard.gain.level, 0.25);
});

test('the park steps back under the waltz, only on the play screen', () => {
  const door = createParkDoor(null);
  door.hear([flower(4)]);
  assert.equal(door.show('park').at, 4);
  assert.equal(door.show('menu'), null);
  assert.ok(door.levels().ground < 0.2);
  door.hear([flower(4)]);
  assert.equal(door.levels().ground, 1, 'the sun stands: the park is heard again');
});

test('the engine plays it beside the song, live until the notes are built', () => {
  const ctx = new FakeContext();
  const engine = new MusicEngine(ctx, { music: ctx.createGain() }, { seed: 1 });
  let out;
  const aside = engine.aside.bind(engine);
  engine.aside = () => { const way = aside(); ({ out } = way); return way; };
  const sources = (node, kind) => node.inputs.reduce((n, input) => n + Number(input.kind === kind) + sources(input, kind), 0);
  const play = (from, to) => {
    for (let step = from; step < to; step++) {
      ctx.currentTime = step * 0.15;
      engine.show.hear(showOf([flower(step * 0.15)]));
      engine.onStep(step, ctx.currentTime);
    }
  };
  engine.setTheme('garden');
  play(0, 20);
  assert.ok(sources(out, 'osc') > 0, 'live voices');
  engine.prepare('garden');
  const before = sources(out, 'noise');
  play(20, 100);
  assert.ok(sources(out, 'noise') > before + 20, 'built notes');
});

test('the flower tells her seconds only in the show of an evening', () => {
  const { tune } = SHOWS.moonflower;
  const spec = RIDES.moonflower;
  const round = (from) => ({ from, to: from + spec.round, seats: Array(spec.seats).fill(-1) });
  assert.equal(tune(round(EVENING - 100), EVENING - 50), -1);
  assert.equal(tune(round(EVENING), EVENING), -1);
  let [first, last, count] = [Infinity, -Infinity, 0];
  for (let t = EVENING; t <= EVENING + spec.round; t += 0.1) {
    const u = tune(round(EVENING), t);
    if (u < 0) continue;
    [first, last, count] = [Math.min(first, u), Math.max(last, u), count + 1];
  }
  assert.ok(first < 0.2 && last > SHOW - 0.2, `${first} to ${last}`);
  assert.ok(Math.abs(count * 0.1 / TICKS_PER_SECOND - SHOW) < 2, 'about as long as the sheet says');
});
