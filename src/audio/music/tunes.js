// The tunes of Pip's Sunfair. To correct a note, change it here.
// For now only the tune of the start screen; the music package brings the others.
//
// These tunes were written for this game by an AI (Claude), without a recording
// or an existing tune as a source. We claim no rights in the tunes
// (public/THIRD_PARTY_NOTICES.txt). The game plays these notes itself.
//
// Every tune grows from the same four notes: one, two, five, three. The sun
// climbs, and is turned back a little. In the evening they come backwards.
//
// Each theme has eight bars: a question of four bars that stays open on the V,
// and an answer of four bars that comes home to the I. A bar is written as
// "step:note" pairs; a bar has 16 steps (12 in three quarter time). A note
// lasts until the next one, also over the bar line. "14:-" is a breath.
// `chords` are degrees of the major scale (0 = I, 4 = V), two for each bar:
// before step 8 and from step 8 on.
//
const PITCH = { C: 0, 'C#': 1, D: 2, Eb: 3, E: 4, F: 5, 'F#': 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 };

const midiOf = (name) => {
  const [, pitch, octave] = /^([A-G][b#]?)(\d)$/.exec(name);
  return PITCH[pitch] + 12 * (Number(octave) + 1);
};

/** The written bars as notes `[step from the start, midi, length in steps]`. */
function notesOf(bars, stepsPerBar) {
  const written = bars.flatMap((bar, i) => bar.split(' ').map((token) => {
    const [step, name] = token.split(':');
    return [i * stepsPerBar + Number(step), name === '-' ? null : midiOf(name)];
  }));
  const end = bars.length * stepsPerBar;
  return written
    .map(([step, midi], i) => [step, midi, (written[i + 1]?.[0] ?? end) - step])
    .filter(([, midi]) => midi !== null);
}

const tune = ({ tonic, bpm, beats = 4, chords, bars }) => ({ tonic, bpm, beats, chords, tune: notesOf(bars, beats * 4) });

export const TUNES = {
  // The gate opens
  menu: tune({
    tonic: 65, bpm: 96,
    chords: [[0, 0], [5, 3], [1, 4], [0, 4], [0, 0], [5, 3], [0, 4], [0, 0]],
    bars: [
      '0:F5 4:G5 6:C6 8:A5 12:G5 14:F5', '0:D5 4:F5 8:Bb5 12:A5 14:G5', '0:Bb5 4:A5 6:G5 8:E5 12:G5', '0:A5 4:F5 8:G5 14:-',
      '0:F5 4:G5 6:C6 8:A5 12:G5 14:F5', '0:D5 4:F5 8:Bb5 12:D6', '0:C6 4:A5 6:F5 8:G5 12:A5 14:G5', '0:F5 4:C5 8:F5 14:-',
    ],
  }),
};
