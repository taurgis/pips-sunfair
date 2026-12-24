/**
 * @file What an effect is made of. A recipe returns a list of these steps, each `at` seconds after
 * the start: a note of an instrument, or a bit of synthesis. `audio/effects.js` plays them.
 *
 * Two rules hold for every recipe. Two voices never start on one pitch at the same moment, because
 * they can cancel each other. And every sound has enough above 500 Hz to be heard on a phone: earth
 * does not mean dull.
 */
import { scaleNote } from './music/theory.js';
import { harmonyTonic } from './music/composer.js';

/** Note `index` of the major pentatonic scale in the theme's key; index 0 lies around C5. */
export function keyNote(theme, index, octaveShift = 0) {
  return scaleNote('pentatonic', harmonyTonic(theme) + 24 + octaveShift * 12, index);
}

/** A note of one of the instruments, with a little seeded jitter so that it never sounds twice alike. */
export const note = (voice, midi, at, dur, vel, rng) => ({
  type: 'note', voice, midi, at, dur, vel, detune: (rng() - 0.5) * 12, bright: 0.85 + rng() * 0.3,
});
/** A very short rattle of noise around `freq`. */
export const noise = (at, dur, freq, peak) => ({ type: 'noise', at, dur, freq, peak });
/** A quick falling blip. */
export const pop = (at, freq, peak) => ({ type: 'pop', at, freq, peak });
/** A soft tone that slides and swells. */
export const glide = (at, dur, from, to, peak, wave = 'sine') => ({ type: 'glide', at, dur, from, to, peak, wave });
/** Noise through a filter that sweeps: air, earth or water. */
export const whoosh = (at, dur, from, to, peak, q = 1.2) => ({ type: 'whoosh', at, dur, from, to, peak, q });
/** A tone that is struck: it starts at once and dies away. For knocks, pops and chirps. */
export const tone = (at, dur, from, to, peak, wave = 'sine', attack = 0.004) => ({
  type: 'tone', at, dur, from, to, peak, wave, attack,
});

/** A bubble: a tiny tone that rises fast. */
const bubble = (at, freq, peak) => tone(at, 0.07, freq, freq * 1.7, peak, 'sine', 0.008);

/** `count` bubbles in a row, climbing (`rise` above 1) or sinking, at seeded moments and pitches. */
export const bubbles = (rng, { at, count, gap, freq, rise = 1.08, peak }) => Array.from(
  { length: count },
  (_, i) => bubble(at + i * gap + rng() * gap * 0.3, freq * rise ** i * (0.92 + rng() * 0.16), peak),
);
