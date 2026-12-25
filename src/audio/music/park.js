// The arrangement of a park theme: every ride plays a voice of the same song, and
// the game says which ones are heard (engine.setVoices). So all voices are always
// written, each complete in itself, on top of a ground that is always there:
//
//   ground    bass, plucked chords and a soft pad: the place itself
//   carousel  the tune, for whatever turns
//   coaster   a line that climbs and dives, for whatever runs
//   calm      long notes under the tune, for whatever floats or is climbed
//   stall     bells, a shaker, a wood block: stalls, and giants when they wake
//
// Unlike song.js, no layer comes and goes by itself: the park does that. What
// changes from phrase to phrase is the tune (lines.js), the other two voices, which
// are written anew against it (voices-park.js), the chords and the bells.
// Pure: a phrase depends only on the theme, the seed and its number.

import { scaleNote } from './theory.js';
import { phraseAt, tunesOf, ROLES, BARS_PER_PHRASE } from './lines.js';
import { openOn } from './tunes.js';
import { parkLine } from './voices-park.js';
import { fold, octaveFor, openBar } from './bar.js';
import { feastPart, feastRanges } from './feast.js';
import { express } from './express.js';

/** Which voice of the park plays a layer. */
export const VOICE_OF = Object.freeze({
  melody: 'carousel', arp: 'coaster', counter: 'calm', bell: 'stall', shaker: 'stall', tick: 'stall', pad: 'ground', keys: 'ground', bass: 'ground',
  feast: 'ground',
});
export const VOICES = Object.freeze(['ground', 'carousel', 'coaster', 'calm', 'stall']);

/** How loud each phrase is, in step with ROLES: the piece breathes a little. */
const GAINS = Object.freeze([0.92, 0.94, 0.96, 1, 0.92, 0.94, 0.97, 1]);

/** Every instrument of a park theme with the lowest and highest note it can get, the most audible first. */
export function parkRanges(theme) {
  const { band } = theme.song;
  const pitches = tunesOf(theme).flatMap((one) => one.song.tune.map((note) => note[1]));
  const up = octaveFor(theme, band.lead);
  const [low, high] = [Math.min(...pitches) + up, Math.max(...pitches) + up];
  const ranges = [
    [band.lead, 'melody', low - 2, high + 2],
    ['bass', 'bass', 33, 52],
    [band.keys, 'keys', 57, 72],
    [band.arp, 'arp', ...theme.parts.coaster.range],
    [band.counter, 'counter', ...theme.parts.calm.range],
    [band.top, 'bell', 79, 91],
    ['pad', 'pad', 53, 67],
  ];
  if (band.shaker || band.wood) ranges.push(['brush', 'shaker', 60, 60]);
  if (band.wood) ranges.push(['wood', 'tick', 60, 60]);
  return [...ranges, ...feastRanges(theme)];
}

/** Bass, chords and pad: enough to stand alone, so soft that nobody has to listen. */
function ground({ theme, bar, inTune, turn, s, clear, same, tones, roots, halves, put }) {
  const { band } = theme.song;
  const { bass, chords } = theme.parts.ground;
  const low = (note) => fold(note - 12, 33, 45);
  bass.forEach((step, k) => {
    const root = low(roots[step < 8 ? 0 : 1]);
    // The second bass note of a bar on one chord is its fifth, above or below.
    const fifth = root + 7 <= 47 ? root + 7 : root - 5;
    put('bass', 'bass', k && same && fifth >= 33 ? fifth : root, step, (bass[k + 1] ?? s) - step - 1, k ? 0.72 : 0.86, { off: 0.004, force: true });
  });
  chords.forEach((step, k) => {
    const chord = tones[step < 8 ? 0 : 1].map((tone) => fold(tone, ...(turn % 2 ? [60, 71] : [57, 68]))).sort((a, b) => a - b);
    // A roll of three, or in quiet bars of two.
    const few = (turn % 4 > 1 && bar % 2) ? chord.slice(1) : chord;
    const loud = (i) => (k ? 0.4 : 0.46) * (i === few.length - 1 ? 1 : 0.88);
    few.filter((midi) => clear(midi, step)).forEach((midi, i) => put('keys', band.keys, midi, step, 3, loud(i), { off: 0.011 * i, side: i % 2 }));
  });
  for (const { j, step, length } of halves) {
    tones[j].forEach((tone, k) => put('pad', 'pad', fold(tone, 53, 64), step, length, 0.66, { side: k % 2 }));
  }
  // The way back home at the end of the tune.
  if (inTune === 7 && theme.song.beats === 4) {
    const open = scaleNote('major', 48 + (theme.tonic % 12), openOn(theme.song.home));
    put('bass', 'bass', low(open), 12, 3, 0.6, { off: 0.004, force: true });
  }
}

/** Bells, a shaker, a wood block. */
function stall({ theme, bar, s, turn, tones, rng, put }) {
  const { band, beats } = theme.song;
  const tap = (layer, voice, step, velocity, side) => put(layer, voice, 60, step, 1, velocity, { side, force: true });
  if (band.shaker) {
    for (let step = 0; step < s; step += 2) {
      if (step % 4 === 0 && rng() >= 0.7) continue;
      tap('shaker', 'brush', step, step % 8 === 4 ? 0.8 : step % 4 === 2 ? 0.52 : 0.36, step % 4 ? 0 : 1);
    }
  }
  if (band.wood) {
    tap('tick', 'wood', 4, 0.6, 0);
    tap('tick', 'wood', beats === 3 ? 8 : 12, 0.45, 1);
    if (bar % 2) tap('tick', 'wood', 14, 0.35, 1);
    tap('shaker', 'brush', 0, 0.6, 0);
  }
  // A little call of bells in every bar: two notes, and a run up at the end of a phrase.
  const bell = (tone, step, dur, velocity) => put('bell', band.top, fold(tone, 79, 91), step, dur, velocity, { off: 0.006, side: step % 4 ? 0 : 1 });
  if (bar === BARS_PER_PHRASE - 1) {
    for (let k = 0; k < 3; k++) bell(tones[1][k] + 24, s - 6 + k * 2, 4, 0.4 + 0.04 * k);
    return;
  }
  const at = (turn + bar) % 3;
  bell(tones[0][at] + 24, beats === 3 ? 0 : 2, 4, 0.42);
  bell(tones[1][(at + 1) % 3] + 24, beats === 3 ? 8 : 10, 4, 0.36);
}

/** The events of the four bars of phrase `index`: `bars[bar][step]` lists what starts there. */
export function arrangePark(piece, seed, index) {
  const phrase = phraseAt(piece, seed, index);
  const { theme } = phrase;
  const { band } = theme.song;
  const section = index % ROLES.length;
  const up = octaveFor(theme, band.lead);
  const s = theme.song.beats * 4;
  const total = BARS_PER_PHRASE * s;
  const before = index ? phraseAt(piece, seed, index - 1).line : [];
  const sung = phrase.line.map(([step, midi, dur]) => [step, midi + up, dur]);
  const held = before.map(([step, midi, dur]) => [step - total, midi + up, dur]);
  const line = { half: phrase.half, seed, index, tune: sung, before: held };
  const calm = parkLine(theme, 'calm', line);
  const coaster = parkLine(theme, 'coaster', { ...line, others: [calm] });
  const base = 48 + (theme.tonic % 12);
  const chordAt = (step) => theme.song.chords[phrase.half * BARS_PER_PHRASE + Math.floor(step / s)][step % s < 8 ? 0 : 1];
  const rootOf = (step) => scaleNote('major', base, chordAt(step));
  const how = (notes) => {
    const each = express(notes, { song: theme.song, from: phrase.half * total, rootOf });
    return notes.map((note, i) => [...note, each[i]]);
  };
  const played = { tune: how(sung), coaster: how(coaster), calm: how(calm) };
  const phraseCtx = {
    // Changes with every question and answer, and never in step with the eight roles.
    turn: (index >> 1) + Math.floor(index / ROLES.length),
    theme, seed, index, phrase, before, up, part: { gain: GAINS[section] }, base,
  };

  const bars = Array.from({ length: BARS_PER_PHRASE }, (_, bar) => {
    const open = openBar(phraseCtx, bar);
    const { put } = open;
    const here = (notes) => notes.filter(([step]) => Math.floor(step / s) === bar).map(([step, ...rest]) => [step % s, ...rest]);
    const accent = (step) => (step === 0 ? 1 : step % 8 === 0 ? 0.95 : step % 4 === 0 ? 0.9 : step % 2 === 0 ? 0.82 : 0.76);
    here(played.tune).forEach(([step, midi, dur, how], k) => {
      put('melody', band.lead, midi, step, Math.max(1.1, dur * how.hold), 0.88 * accent(step) * how.gain, { side: k % 2, force: true });
    });
    here(played.coaster).forEach(([step, midi, dur, how], k) => {
      put('arp', band.arp, midi, step, dur, 0.62 * accent(step) * how.gain, { off: 0.003, side: k % 2 });
    });
    here(played.calm).forEach(([step, midi, dur, how]) => put('counter', band.counter, midi, step, dur * how.hold, 0.66 * how.gain, { off: 0.008, side: 0 }));
    // A chord leaves out the note that a ride passes a semitone away.
    const at = bar * s;
    const clear = (midi, step) => ![...coaster, ...calm]
      .some(([from, pitch, dur]) => Math.abs(pitch - midi) === 1 && from < at + step + 2 && from + dur > at + step);
    ground({ ...open, bar, clear });
    stall({ ...open, bar });
    feastPart({ ...open, bar });
    return open.byStep;
  });
  return { index, section, role: phrase.role, half: phrase.half, song: theme.song, line: phrase.line, lead: band.lead, coaster, calm, bars };
}

