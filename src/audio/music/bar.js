// What the arrangements of a theme share (song.js and park.js): the two halves of a bar, how a note is
// folded into the range of an instrument, and `openBar`, the only way a note gets into a bar.

import { mulberry32, hashSeed, triad, scaleNote } from './theory.js';
import { BARS_PER_PHRASE } from './lines.js';

/** The step on which the second chord of a bar comes in. */
export const HALF = 8;

/** The bass is this much louder than its velocity says, before the theme's `low` turns it down. */
const BASS_TRIM = 0.8 / 0.6;

export const fold = (note, low, high) => {
  let n = note;
  while (n > high) n -= 12;
  while (n < low) n += 12;
  return n;
};

/** A clarinet or a felt piano takes a high tune an octave down. */
export function octaveFor(theme, instrument) {
  if (instrument === 'clarinet') return -12;
  return instrument === 'felt' && Math.max(...theme.song.tune.map((note) => note[1])) > 84 ? -12 : 0;
}

/** The notes of a phrase counted from one bar of it, moved by `up` semitones. */
const inBar = (line, bar, s, up) => line.map(([step, midi, dur]) => [step - bar * s, midi + up, dur]);

/** What one bar of a phrase knows, and `put`, the only way a note gets into it. */
export function openBar(phraseCtx, bar) {
  const { theme, seed, index, part, phrase, before, up, base } = phraseCtx;
  const s = theme.song.beats * 4;
  const inPiece = index * BARS_PER_PHRASE + bar;
  const inTune = (phrase.half * BARS_PER_PHRASE + bar) % 8;
  const degrees = theme.song.chords[inTune];
  const same = degrees[0] === degrees[1];
  const tones = degrees.map((degree) => triad('major', base, degree));
  const roots = degrees.map((degree) => scaleNote('major', base, degree));
  const byStep = Array.from({ length: s }, () => []);
  const onsets = new Set();
  const sung = inBar(phrase.line, bar, s, up);
  // With the last bar of the phrase before, whose long note may still sound.
  const near = bar ? sung : [...inBar(before, BARS_PER_PHRASE, s, up), ...sung];
  const rubs = (midi, step) => near.some(([at, pitch, dur]) => step < at + dur && step + 2 > at && [1, 11].includes(Math.abs(pitch - midi) % 12));

  // A phrase swells to its third bar and breathes out; its last beats lag a little.
  const swell = (step) => 0.84 + 0.2 * Math.sin(Math.PI * Math.min(1, ((bar + step / s) / BARS_PER_PHRASE) * 1.02) ** 1.3);
  const late = (step) => (bar === BARS_PER_PHRASE - 1 && step >= HALF ? 0.022 * ((step - HALF) / HALF) ** 2 : 0);

  /** One note; `off` in seconds, `force`: also where it rubs against the tune. */
  const put = (layer, voice, midi, step, dur, velocity, { off = 0, side, force = false } = {}) => {
    if (step >= s || (!force && rubs(midi, step))) return;
    if (voice !== 'pad' && voice !== 'brush' && voice !== 'wood') onsets.add(step);
    const loud = Math.min(1, velocity * part.gain * swell(step));
    const vel = loud ** 1.35 * (loud > 0.62 ? 1 : 1.25) * (layer === 'bass' ? BASS_TRIM * theme.song.band.low : 1);
    byStep[step].push({ step, layer, voice, midi, dur, vel, side: side ?? midi % 2, off: off + late(step) });
  };

  return {
    ...phraseCtx, s, inTune, same, tones, roots, byStep, onsets, rubs, put,
    rng: mulberry32(hashSeed(seed, theme.id, 'bar', inPiece)),
    chordOf: (step) => tones[step < HALF ? 0 : 1],
    melody: sung.filter(([step]) => step >= 0 && step < s),
    /** The halves of the bar with a chord of their own, and how long each lasts. */
    halves: (same ? [0] : [0, 1]).map((j) => ({ j, step: j * HALF, length: same ? s : j ? s - HALF : HALF })),
  };
}
