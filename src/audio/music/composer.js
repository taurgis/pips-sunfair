// The score of one bar: (theme, seed, bar index) -> note events. Every theme has
// a written tune (tunes.js), which song.js arranges in phrases of four bars.

import { composeSongBar } from './song.js';

/** A theme may be in three quarter time: 12 steps a bar. */
export const stepsPerBar = (theme) => theme.song.beats * 4;

// Layer names double as keys of every theme's `layers` weights.
export const LAYERS = Object.freeze(['pad', 'keys', 'arp', 'melody', 'counter', 'bass', 'shaker', 'tick', 'bell', 'fill']);

/**
 * Harmony tonic folded into 48..59 so chord roots, bass and pads sit in a warm
 * range. The sound effects are pitched from it too; a theme may set `home` to
 * move them.
 */
export const harmonyTonic = (theme) => theme.home ?? 48 + (((theme.tonic % 12) + 12) % 12);

/**
 * Compose one bar. Returns { barIndex, phraseIndex, barInPhrase, chord, plan, byStep }
 * where byStep[s] lists the events starting on step s. The same seed gives the
 * same music; cheap enough to call once per bar on the audio scheduler.
 */
export const composeBar = (theme, seed, barIndex, planCache = null) => composeSongBar(theme, seed, barIndex, planCache);
