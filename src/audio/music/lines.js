// Which phrase of a tune plays when, from the engine, and what is Sunfair's own: a theme with two tunes
// (`theme.other`) plays them in turn.

import { phraseAt as phraseOfOne } from 'pips-engine/audio/music/lines.js';

export { BARS_PER_PHRASE, ROLES, phraseOf } from 'pips-engine/audio/music/lines.js';

/** So many phrases of each tune before the other has its turn. */
export const TURN = 4;
const apart = new WeakMap();

/** The themes with one tune each that this theme is made of: itself, or two. */
export function tunesOf(theme) {
  if (!theme.other) return [theme];
  if (!apart.has(theme)) {
    apart.set(theme, [theme.song, theme.other].map((song) => Object.freeze({ ...theme, song, other: undefined })));
  }
  return apart.get(theme);
}

/** Whose tune phrase `index` plays, and how many phrases of that tune came before it. */
function turnOf(theme, index) {
  const tunes = tunesOf(theme);
  const turn = Math.floor(index / TURN);
  if (tunes.length === 1) return { theme, count: index };
  return { theme: tunes[turn % 2], count: (turn >> 1) * TURN + (index % TURN) };
}

/**
 * Phrase `index` of the piece: its role, which half of the tune, its notes, the first note
 * after it, and the theme with the tune (and so the chords) that it plays.
 */
export function phraseAt(piece, seed, index) {
  const { theme, count } = turnOf(piece, index);
  return { ...phraseOfOne(theme, seed, index, { count, after: turnOf(piece, index + 1).theme }), theme };
}
