// The voices of the feasts (docs/themes.md section 7). The tunes of the park stay as they are, so there is nothing
// new to learn: only who plays them changes. No carol, no borrowed tune and no scale that is meant to sound like a
// country. Pure.

/** The note of a gong, in the key of the theme. */
export const gongNote = (theme) => 48 + (theme.tonic % 12);

const FEASTS = Object.freeze({
  // Hand bells sing the tune, and sleigh bells walk with the beat.
  christmas: { band: { lead: 'handbell', top: 'handbell' } },
  // Plucked strings sing and run; in the evening a soft gong, once in a phrase.
  lunar: { band: { lead: 'zither', arp: 'zither' } },
  // Fingers on strings, a low clarinet and a wooden xylophone.
  halloween: { band: { lead: 'pizz', arp: 'xylo', top: 'xylo', counter: 'clarinet', wood: true }, calm: [48, 62] },
});

const made = new WeakMap();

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
  byName[name] ??= Object.freeze({
    ...theme,
    feast: name,
    // What a feast adds to the ground is as loud as the chords under it.
    layers: Object.freeze({ ...theme.layers, feast: theme.layers.keys }),
    song: Object.freeze({ ...theme.song, band: Object.freeze({ ...theme.song.band, ...feast.band }) }),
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
