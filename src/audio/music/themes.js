// The pieces of the game. For now only the start screen, which every scene plays; the music package
// brings the places, the evening and the voices of the rides (docs/reference/music/). Pure, frozen data.

import { TUNES } from './tunes.js';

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
const song = (id, { band, level = 1, reverb }) => {
  const { tonic, bpm, beats, chords, tune } = TUNES[id];
  const layers = Object.fromEntries(Object.entries(SONG_LAYERS).map(([name, weight]) => [name, weight * level]));
  return { id, tonic, bpm, harmony: 'major', reverb, swing: (band.swing ?? 0) * 2, layers, song: { beats, chords, tune, band } };
};

export const THEMES = deepFreeze({
  // Start screen: a small organ, with marimba and bells.
  menu: song('menu', {
    reverb: 0.38, level: 0.9,
    band: { lead: 'organ', lead2: 'kalimba', keys: 'pizz', arp: 'pizz', counter: 'clarinet', top: 'celesta', shaker: true, swing: 0.05, pad: true, low: 0.62 },
  }),
});

/** A scene with a theme of its own name plays it; the rest plays `menu`. */
export function themeForScene(scene) {
  return Object.prototype.hasOwnProperty.call(THEMES, scene) ? scene : 'menu';
}
