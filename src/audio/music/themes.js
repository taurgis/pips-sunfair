// The pieces of the game: one for the start screen, one per place on the island and
// one for the evening. Pure, frozen data.
//
// Every theme fixes a key, a calm tempo, the instruments and how loud each layer
// is. All have a written tune (tunes.js). There is no drum: this is music to
// build by.
//
// A theme with `parts` is a park theme (park.js): its layers are the voices of the
// rides, and the game says how loud each one is (engine.setVoices).

import { TUNES } from './tunes.js';
import { VOICE_OF } from './park.js';

const deepFreeze = (value) => {
  if (value && typeof value === 'object') {
    Object.freeze(value);
    for (const child of Object.values(value)) deepFreeze(child);
  }
  return value;
};

/** A song writes its own loudness into every note; these only turn a whole layer down. */
const SONG_LAYERS = { pad: 1, keys: 1, arp: 1, melody: 1, counter: 1, bass: 1, shaker: 1, tick: 1, bell: 1, fill: 1 };

/**
 * A theme with a written tune (tunes.js). `band` says which instrument does what;
 * `low` is the weight of the bass; `level` turns the whole theme up or down.
 */
const song = (id, { band, level = 1, reverb, parts, mix = {} }) => {
  const { tonic, bpm, beats, chords, tune } = TUNES[id];
  const layers = Object.fromEntries(Object.entries(SONG_LAYERS).map(([name, weight]) => [name, weight * level * (mix[VOICE_OF[name]] ?? 1)]));
  const theme = { id, tonic, bpm, harmony: 'major', reverb, swing: (band.swing ?? 0) * 2, layers, song: { beats, chords, tune, band } };
  return parts ? { ...theme, parts } : theme;
};

// `mix` is how loud each voice is, so that the tune leads, the ground stays under
// everybody and all of them together are as loud as the start screen.
// `parts` of a park theme:
//   coaster, calm  the steps on which this voice has a note, for an odd and an
//                  even bar, and the notes it may use, lowest and highest
//   ground         when the bass and the chords come, in a bar of its own
export const THEMES = deepFreeze({
  // Start screen: a small organ, with marimba and bells.
  menu: song('menu', {
    reverb: 0.38, level: 0.9,
    band: { lead: 'organ', lead2: 'kalimba', keys: 'pizz', arp: 'pizz', counter: 'clarinet', top: 'celesta', shaker: true, swing: 0.05, pad: true, low: 0.62 },
  }),
  // The meadow: a barrel organ, a marimba that rolls, a clarinet.
  meadow: song('meadow', {
    reverb: 0.32, level: 1.12,
    mix: { ground: 0.53, carousel: 0.58, coaster: 0.61, calm: 0.27, stall: 0.93 },
    band: { lead: 'organ', keys: 'pizz', arp: 'marimba', counter: 'clarinet', top: 'celesta', shaker: true, swing: 0.06, low: 0.62 },
    parts: {
      coaster: { steps: [[0, 2, 4, 6, 8, 10, 12, 14], [0, 2, 4, 6, 8, 12]], range: [60, 77] },
      calm: { steps: [[0, 8], [0, 8, 12]], range: [50, 65] },
      ground: { bass: [0, 8], chords: [4, 12] },
    },
  }),
  // The flower garden, three quarter time: flute, thumb piano, soft piano.
  garden: song('garden', {
    reverb: 0.42, level: 1.12,
    mix: { ground: 0.51, carousel: 0.33, coaster: 0.43, calm: 0.42, stall: 0.77 },
    band: { lead: 'flute', keys: 'pizz', arp: 'kalimba', counter: 'felt', top: 'celesta', shaker: true, low: 0.58 },
    parts: {
      coaster: { steps: [[0, 2, 4, 6, 8, 10], [0, 4, 6, 8]], range: [62, 79] },
      calm: { steps: [[0, 8], [0]], range: [53, 69] },
      ground: { bass: [0], chords: [4, 8] },
    },
  }),
  // The beach: a marimba that sways, thumb piano, a low flute.
  beach: song('beach', {
    reverb: 0.36, level: 1.12,
    mix: { ground: 0.5, carousel: 1.04, coaster: 0.51, calm: 0.24, stall: 0.87 },
    band: { lead: 'marimba', keys: 'pizz', arp: 'kalimba', counter: 'clarinet', top: 'celesta', shaker: true, low: 0.62 },
    parts: {
      coaster: { steps: [[0, 2, 4, 8, 10, 12], [0, 2, 4, 6, 8, 12]], range: [62, 79] },
      calm: { steps: [[0, 6], [0, 8]], range: [50, 65] },
      ground: { bass: [0, 8], chords: [4, 10, 12] },
    },
  }),
  // The wood: a clarinet on tiptoe, a thumb piano that hops, wooden taps.
  wood: song('wood', {
    reverb: 0.48, level: 1.12,
    mix: { ground: 0.46, carousel: 0.34, coaster: 0.46, calm: 0.38, stall: 0.88 },
    band: { lead: 'clarinet', keys: 'pizz', arp: 'kalimba', counter: 'felt', top: 'celesta', wood: true, low: 0.58 },
    parts: {
      coaster: { steps: [[0, 3, 4, 8, 11, 12], [0, 3, 4, 6, 8, 12]], range: [57, 74] },
      calm: { steps: [[0, 8], [0, 8]], range: [48, 62] },
      ground: { bass: [0, 8], chords: [4, 12] },
    },
  }),
  // The red rocks: a thumb piano, a trotting marimba, hooves.
  rocks: song('rocks', {
    reverb: 0.36, level: 1.12,
    mix: { ground: 0.53, carousel: 0.58, coaster: 0.61, calm: 0.23, stall: 0.82 },
    band: { lead: 'kalimba', keys: 'pizz', arp: 'marimba', counter: 'clarinet', top: 'celesta', wood: true, low: 0.64 },
    parts: {
      coaster: { steps: [[0, 3, 4, 6, 8, 11, 12, 14], [0, 3, 4, 8, 11, 12]], range: [55, 72] },
      calm: { steps: [[0, 8], [0, 8]], range: [50, 65] },
      ground: { bass: [0, 8], chords: [4, 12] },
    },
  }),
  // The snowy mountain: bells, a sliding marimba, soft piano.
  mountain: song('mountain', {
    reverb: 0.5, level: 1.12,
    mix: { ground: 0.42, carousel: 0.65, coaster: 0.49, calm: 0.4, stall: 0.77 },
    band: { lead: 'celesta', keys: 'pizz', arp: 'marimba', counter: 'felt', top: 'celesta', shaker: true, low: 0.58 },
    parts: {
      coaster: { steps: [[0, 2, 4, 6, 8, 10, 12, 14], [0, 4, 6, 8, 12]], range: [62, 79] },
      calm: { steps: [[0, 8], [0, 8]], range: [53, 69] },
      ground: { bass: [0, 8], chords: [4, 12] },
    },
  }),
  // The evening, three quarter time: a music box, soft piano, a clarinet far away.
  evening: song('evening', {
    reverb: 0.5, level: 1.12,
    mix: { ground: 0.38, carousel: 0.83, coaster: 0.41, calm: 0.19, stall: 0.74 },
    band: { lead: 'celesta', keys: 'felt', arp: 'kalimba', counter: 'clarinet', top: 'celesta', low: 0.55 },
    parts: {
      coaster: { steps: [[0, 2, 4, 6, 8, 10], [0, 2, 4, 6, 10]], range: [62, 77] },
      calm: { steps: [[0], [0, 8]], range: [50, 65] },
      ground: { bass: [0], chords: [4, 8] },
    },
  }),
});

/** Every place and the evening have a theme of their own name; the rest plays `menu`. */
export function themeForScene(scene) {
  return Object.prototype.hasOwnProperty.call(THEMES, scene) ? scene : 'menu';
}
