// The music of the feasts (docs/themes.md section 7). Each has a tune of its own (tunes.js). A dressed place plays it
// in turn with its own tune, in its own key and at its own tempo, all with the band of the feast: so the feast is
// heard at once, and still every place is itself and leads to the next. No carol and no borrowed tune. Pure.

import { FEAST_TUNES } from './tunes.js';

/** The note of a gong, in the key of the theme. */
export const gongNote = (theme) => 48 + (theme.tonic % 12);

/** `band`: who plays what, and `layers`: how loud, for what the feast's own instruments play. */
const FEASTS = Object.freeze({
  // Hand bells sing the tune, and sleigh bells walk with the beat.
  christmas: { band: { lead: 'handbell', top: 'handbell' }, layers: { melody: 0.92, bell: 0.76 } },
  // Plucked strings sing and run; in the evening a soft gong, once in a phrase.
  lunar: { band: { lead: 'zither', arp: 'zither' }, layers: { melody: 1.99, arp: 1.58 } },
  // Fingers on strings, a low clarinet and a wooden xylophone.
  halloween: { band: { lead: 'pizz', arp: 'xylo', top: 'xylo', counter: 'clarinet', wood: true }, calm: [48, 62],
    layers: { melody: 2.72, arp: 1.57, bell: 1.75, counter: 0.31 } },
});

const made = new WeakMap();

/** The tune of a feast in the key of a place: at most a third up, or else down. */
function tuneFor(name, tonic) {
  const { tonic: from, beats, home, chords, tune } = FEAST_TUNES[name];
  const up = ((((tonic - from) % 12) + 20) % 12) - 8;
  return { beats, home, chords, tune: tune.map(([step, midi, dur]) => [step, midi + up, dur]) };
}

/**
 * The theme as the feast `name` plays it. A theme without parts (the start screen), or no feast, is the theme itself.
 * The same theme and feast give the same object.
 * @param {any} theme one of themes.js
 * @param {string|null|undefined} name
 */
export function voiced(theme, name) {
  const feast = theme.parts && FEASTS[name];
  if (!feast) return theme;
  let byName = made.get(theme);
  if (!byName) made.set(theme, byName = {});
  const band = Object.freeze({ ...theme.song.band, ...feast.band });
  byName[name] ??= Object.freeze({
    ...theme,
    feast: name,
    // What a feast adds to the ground is as loud as the chords under it.
    layers: Object.freeze({ ...theme.layers, ...feast.layers, feast: theme.layers.keys }),
    song: Object.freeze({ ...tuneFor(name, theme.tonic), band }),
    other: Object.freeze({ ...theme.song, band }),
    parts: feast.calm ? Object.freeze({ ...theme.parts, calm: Object.freeze({ ...theme.parts.calm, range: feast.calm }) }) : theme.parts,
  });
  return byName[name];
}

/** What a feast plays on top of the band, in one bar (`openBar` of bar.js). */
export function feastPart({ theme, bar, s, put }) {
  if (theme.feast === 'christmas') {
    // On every beat, and harder on the first and the third.
    for (let step = 0; step < s; step += 4) put('feast', 'sleigh', 60, step, 2, step % 8 ? 0.5 : 0.7, { side: step % 8 ? 0 : 1, force: true });
  }
  if (theme.feast === 'lunar' && theme.id === 'evening' && bar === 0) put('feast', 'gong', gongNote(theme), 0, s, 0.62, { force: true });
}

/** The lowest and highest note of each instrument that only a feast has, as `parkRanges` lists them. */
export function feastRanges(theme) {
  if (theme.feast === 'christmas') return [['sleigh', 'feast', 60, 60]];
  if (theme.feast === 'lunar' && theme.id === 'evening') return [['gong', 'feast', gongNote(theme), gongNote(theme)]];
  return [];
}
