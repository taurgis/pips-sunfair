// The tunes of Pip's Sunfair. To correct a note, change it here.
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
// The six places share one tempo, and the keys of two places that touch differ by
// at most one sharp or flat, so that the player can move from one to the next.

const PITCH = { C: 0, 'C#': 1, D: 2, Eb: 3, E: 4, F: 5, 'F#': 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 };

const midiOf = (name) => {
  const [, pitch, octave] = /^([A-G][b#]?)(\d)$/.exec(name);
  return PITCH[pitch] + 12 * (Number(octave) + 1);
};

/** The written bars as notes `[step from the start, midi, length in steps]`. */
export function notesOf(bars, stepsPerBar) {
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

/** One beat for the whole island. */
const PARK_BPM = 98;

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
  // The meadow: a merry-go-round in the grass
  meadow: tune({
    tonic: 60, bpm: PARK_BPM,
    chords: [[0, 0], [3, 0], [1, 4], [0, 4], [0, 0], [3, 1], [0, 4], [0, 0]],
    bars: [
      '0:C5 2:D5 4:G5 8:E5 10:D5 12:E5 14:G5', '0:A5 4:F5 6:A5 8:G5 12:E5', '0:F5 2:E5 4:D5 6:F5 8:B4 10:D5 12:G5 14:F5', '0:E5 4:C5 6:E5 8:D5 14:-',
      '0:C5 2:D5 4:G5 8:E5 10:D5 12:E5 14:G5', '0:A5 4:F5 6:A5 8:D6 12:C6 14:A5', '0:G5 4:E5 6:C5 8:D5 10:E5 12:F5 14:D5', '0:C5 4:E5 6:D5 8:C5 14:-',
    ],
  }),
  // The flower garden: a waltz for the wheel
  garden: tune({
    tonic: 65, bpm: PARK_BPM, beats: 3,
    chords: [[0, 0], [0, 5], [3, 1], [4, 4], [0, 0], [5, 3], [0, 4], [0, 0]],
    bars: [
      '0:F5 6:G5 8:C6', '0:A5 6:G5 8:F5', '0:Bb5 4:A5 6:Bb5 8:D6', '0:C6 4:A5 6:Bb5 8:G5',
      '0:F5 6:G5 8:C6', '0:D6 6:C6 8:Bb5', '0:A5 6:F5 8:G5 10:E5', '0:F5 4:C5 8:F5 10:-',
    ],
  }),
  // The beach: the swinging boat
  beach: tune({
    tonic: 65, bpm: PARK_BPM,
    chords: [[0, 0], [3, 4], [5, 5], [1, 4], [0, 0], [3, 4], [1, 4], [0, 0]],
    bars: [
      '0:F5 4:G5 6:C6 10:A5 12:F5', '0:Bb5 4:Bb5 6:D6 8:C6 12:G5', '0:A5 4:F5 6:A5 10:D6 12:C6 14:A5', '0:Bb5 4:A5 6:G5 8:G5 14:-',
      '0:F5 4:G5 6:C6 10:A5 12:F5', '0:Bb5 4:Bb5 6:D6 8:C6 12:G5', '0:Bb5 4:G5 6:Bb5 10:A5 12:G5 14:E5', '0:F5 3:A5 6:G5 8:F5 14:-',
    ],
  }),
  // The wood: something hops between the trees. The clarinet plays it an octave lower.
  wood: tune({
    tonic: 60, bpm: PARK_BPM,
    chords: [[5, 5], [3, 4], [5, 1], [5, 4], [5, 5], [3, 4], [3, 4], [0, 0]],
    bars: [
      '0:A5 4:B5 6:E6 8:C6 12:A5', '0:F6 4:E6 6:C6 8:D6 12:B5', '0:C6 4:E6 6:A6 8:F6 12:D6', '0:E6 4:C6 6:E6 8:D6 14:-',
      '0:A5 4:B5 6:E6 8:C6 12:A5', '0:F6 4:E6 6:C6 8:D6 12:G6', '0:A6 4:G6 6:F6 8:G6 10:F6 12:D6', '0:E6 4:D6 8:C6 14:-',
    ],
  }),
  // The red rocks: the mine cart trots
  rocks: tune({
    tonic: 58, bpm: PARK_BPM,
    chords: [[5, 5], [1, 4], [5, 2], [3, 4], [5, 5], [1, 4], [3, 4], [0, 0]],
    bars: [
      '0:G4 3:A4 4:D5 8:Bb4 11:A4 12:G4 14:Bb4', '0:C5 3:D5 4:Eb5 8:C5 11:Bb4 12:A4 14:C5',
      '0:D5 3:Eb5 4:D5 6:Bb4 8:A4 12:D5 14:F5', '0:Eb5 4:D5 6:Bb4 8:C5 14:-',
      '0:G4 3:A4 4:D5 8:Bb4 11:A4 12:G4 14:Bb4', '0:C5 3:D5 4:Eb5 8:C5 12:F5', '0:G5 4:F5 6:Eb5 8:F5 10:Eb5 12:C5', '0:D5 4:C5 6:D5 8:Bb4 14:-',
    ],
  }),
  // The snowy mountain: sledges and ice
  mountain: tune({
    tonic: 65, bpm: PARK_BPM,
    chords: [[0, 0], [2, 5], [3, 1], [0, 4], [0, 0], [2, 5], [3, 4], [0, 0]],
    bars: [
      '0:F5 2:G5 4:C6 8:A5 10:C6 12:F6', '0:E6 4:C6 6:E6 8:D6 12:A5', '0:Bb5 2:C6 4:D6 8:Bb5 12:G5', '0:A5 4:Bb5 6:A5 8:G5 14:-',
      '0:F5 2:G5 4:C6 8:A5 10:C6 12:F6', '0:E6 4:C6 6:E6 8:D6 12:F6', '0:D6 4:Bb5 6:D6 8:C6 10:Bb5 12:G5 14:E5', '0:F5 2:G5 4:A5 8:F5 14:-',
    ],
  }),
  // The evening: the lamps go on
  evening: tune({
    tonic: 65, bpm: 80, beats: 3,
    chords: [[0, 0], [3, 0], [1, 1], [4, 4], [0, 0], [3, 3], [0, 4], [0, 0]],
    bars: [
      '0:A5 4:C6 8:G5 10:F5', '0:Bb5 4:D6 8:C6', '0:Bb5 4:G5 8:D6', '0:C6 6:A5 8:G5',
      '0:A5 4:C6 8:G5 10:F5', '0:Bb5 4:D6 8:F6', '0:C6 4:A5 8:G5', '0:F5 4:G5 6:A5 8:F5 10:-',
    ],
  }),
};
