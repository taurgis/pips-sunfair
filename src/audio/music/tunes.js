// The tunes of Pip's Sunfair. To correct a note, change it here.
//
// They come from twelve tracks that the owner made with Google Flow Music (AI). Software
// and an AI wrote down the tune, the chords, the key and the tempo of each and arranged them
// for this game: bars that did not close a phrase were given an end, some notes went an octave
// up or down, and all places share one tempo. There are no recordings in the game; it plays
// these notes itself. We claim no rights in the tunes (public/THIRD_PARTY_NOTICES.txt).
//
// Each tune has eight bars: a question of four bars that stays open on the V, and an answer
// of four bars that comes home. A bar is written as "step:note" pairs; a bar has 16 steps
// (12 in three quarter time). A note lasts until the next one, also over the bar line.
// "14:-" is a breath. `chords` are degrees of the major scale (0 = I, 4 = V), two for each
// bar: before step 8 and from step 8 on. `home` is the degree a tune comes home to: 0, or 5
// for a tune in minor, whose question then stays open on degree 2.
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

/** One beat for the whole island; the Sun Clock ticks and strikes on it too. */
export const PARK_BPM = 99;

const tune = ({ tonic, bpm = PARK_BPM, beats = 4, home = 0, chords, bars }) => (
  { tonic, bpm, beats, home, chords, tune: notesOf(bars, beats * 4) }
);

/** The degree on which the question of a tune with this home stays open. */
export const openOn = (home) => (home + 4) % 7;

export const TUNES = {
  // The gate opens
  menu: tune({
    tonic: 65, bpm: 96,
    chords: [[0, 4], [0, 3], [5, 1], [4, 4], [0, 4], [0, 3], [5, 4], [0, 0]],
    bars: [
      '0:F5 2:C5 4:D5 6:F5 8:G5 10:E5 12:F5 14:G5', '0:A5 4:A5 6:G5 8:F5 12:D5 14:E5', '0:F5 4:A4 6:C5 8:D5 11:C5 12:Bb4 14:A4', '0:C5 4:E5 6:D5 8:C5 14:-',
      '0:F5 2:C5 4:D5 6:F5 8:G5 10:E5 12:F5 14:G5',
      '0:A5 4:A5 6:G5 8:F5 12:C6 13:Bb5 14:A5 15:G5', '0:F5 2:F5 4:A5 6:F5 7:G5 8:Bb5 10:A5 12:G5 14:E5', '0:F5 14:-',
    ],
  }),
  // The meadow: a merry-go-round in the grass
  meadow: tune({
    tonic: 60,
    chords: [[0, 3], [0, 4], [0, 3], [0, 4], [0, 2], [1, 3], [4, 4], [0, 0]],
    bars: [
      '0:C5 2:E5 4:F5 6:G5 8:A5 12:F5 13:G5 14:F5 15:E5', '0:E5 4:D5 6:C5 8:B4 11:C5 12:D5 13:E5 14:F5 15:G5',
      '0:G5 2:E5 4:F5 6:G5 8:A5 11:E5 12:F5 13:G5 14:F5 15:E5', '0:E5 4:D5 6:C5 8:D5 14:-',
      '0:E5 1:F5 2:E5 3:D5 4:C5 5:E5 6:G5 7:A5 8:B5 12:G5', '0:F5 1:G5 2:A5 3:B5 4:A5 6:F5 8:C5 12:A4',
      '0:B4 1:C5 2:D5 3:E5 4:D5 6:B4 8:D5 12:F5', '0:E5 4:D5 8:C5 14:-',
    ],
  }),
  // The flower garden: butterflies
  garden: tune({
    tonic: 65,
    chords: [[0, 0], [2, 5], [3, 1], [4, 4], [0, 3], [4, 0], [5, 1], [4, 0]],
    bars: [
      '0:C5 4:F5 6:G5 8:A5 12:F5 14:G5', '0:A5 6:G5 8:F5', '0:Bb4 2:D5 4:E5 6:F5 8:G5 12:Bb5 14:A5', '0:G5 6:E5 8:G5 14:-',
      '0:C6 4:A5 8:Bb5 12:F5', '0:C6 4:Bb5 6:G5 8:A5', '0:D5 4:F5 6:A5 8:Bb5 10:A5 12:G5 14:F5', '0:G5 4:A5 6:G5 8:F5 14:-',
    ],
  }),
  // The garden's other tune, in turn with the first: petals
  petals: tune({
    tonic: 65,
    chords: [[0, 0], [3, 1], [4, 4], [1, 4], [5, 3], [1, 4], [5, 4], [0, 0]],
    bars: [
      '0:F5 6:C5 8:C5 10:F5 14:C6', '0:Bb5 7:A5 8:G5', '0:G5 6:C5 8:C5 10:G5 14:A5', '0:Bb5 6:A5 8:G5 14:-',
      '0:F5 6:D5 8:D5 10:F5 14:C6', '0:Bb5 6:A5 8:G5 14:G5', '0:A5 8:A5 10:Bb5 12:A5 14:G5', '0:F5 14:-',
    ],
  }),
  // The beach: long waves
  beach: tune({
    tonic: 65,
    chords: [[0, 0], [1, 1], [3, 3], [4, 4], [0, 0], [1, 1], [3, 4], [0, 0]],
    bars: [
      '0:A4 4:C5 8:E5 12:F5 15:E5', '0:D5 4:Bb4 12:A4 14:G4', '0:F4 8:D5 12:C5 15:Bb4', '0:G4 8:C5 14:-',
      '0:A4 4:C5 8:E5 12:F5 15:A5', '0:G5 4:D5 8:Bb4 12:A4 14:G4', '0:F4 4:D5 8:C5 12:Bb4 14:G4', '0:A4 4:G4 8:F4 14:-',
    ],
  }),
  // The wood: something hops between the trees. The clarinet plays it an octave lower.
  wood: tune({
    tonic: 60,
    chords: [[0, 4], [5, 1], [0, 4], [0, 4], [0, 4], [5, 1], [0, 4], [0, 0]],
    bars: [
      '0:C6 3:E6 4:G6 6:C6 8:D6 11:B5 14:G6', '0:E6 3:G6 4:A6 6:E6 8:F6 11:D6 14:C6', '0:C6 3:E6 4:G6 6:C6 8:D6 11:B5 14:E6', '0:E6 6:D6 8:D6 10:C6 12:B5',
      '0:C6 4:G5 6:C6 8:D6 11:B5 14:G5', '0:G5 4:A5 6:E6 8:F6 11:D6 14:C6', '0:G6 6:A6 8:F6 11:E6 14:D6', '0:C6 14:-',
    ],
  }),
  // The red rocks, in minor: the mine train runs
  rocks: tune({
    tonic: 60, home: 5,
    chords: [[5, 1], [4, 0], [5, 1], [2, 2], [5, 1], [4, 0], [2, 2], [5, 5]],
    bars: [
      '0:A4 2:E5 3:E5 4:A5 5:G5 6:E5 8:D5 10:F5 12:E5 13:D5 14:B4 15:A4', '0:G4 2:D5 3:D5 4:G5 5:F5 6:D5 8:C5 10:E5 12:D5 14:B4',
      '0:A4 2:E5 3:E5 4:A5 5:G5 6:E5 8:D5 10:F5 12:E5 13:D5 14:B4 15:A4', '0:G4 3:A4 4:B4 5:C5 6:D5 8:B5 9:A5 10:G5 11:F5 12:E5 14:-',
      '0:A4 2:E5 3:E5 4:A5 5:G5 6:E5 8:D5 10:F5 12:E5 13:D5 14:B4 15:A4', '0:G4 2:D5 3:D5 4:G5 5:F5 6:D5 8:C5 10:E5 12:D5 14:C5',
      '0:G4 3:A4 4:B4 5:C5 6:D5 8:B5 9:A5 10:G5 11:F5 12:E5 14:D5', '0:C5 4:B4 8:A4 14:-',
    ],
  }),
  // The snowy mountain: sledges and ice
  mountain: tune({
    tonic: 65,
    chords: [[0, 3], [1, 4], [0, 3], [1, 4], [0, 3], [1, 4], [5, 3], [4, 0]],
    bars: [
      '0:A5 4:A5 6:Bb5 8:C6 10:D6 12:C6 14:A5', '0:Bb5 2:A5 4:G5 6:F5 8:E5 14:C5', '0:A5 4:F5 6:C5 8:D5 10:E5 12:F5 15:C6', '0:D6 2:C6 4:Bb5 6:A5 8:G5 14:-',
      '0:A5 4:A5 6:Bb5 8:C6 10:D6 12:C6 14:A5', '0:Bb5 2:A5 4:G5 6:F5 8:E5 14:C5', '0:F5 4:D5 6:C5 8:D5 10:F5 12:A5 14:G5', '0:G5 4:F5 5:A5 6:G5 8:F5 14:-',
    ],
  }),
  // The evening: the lamps go on
  evening: tune({
    tonic: 65, bpm: 80,
    chords: [[0, 5], [4, 0], [3, 4], [0, 4], [3, 1], [4, 0], [0, 4], [0, 0]],
    bars: [
      '0:F5 4:C5 8:A5 14:Bb5', '0:G5 4:E5 6:C5 8:F5 12:D5 14:E5', '0:F5 6:A5 8:G5 14:E5', '0:F5 8:C5 14:-',
      '0:F5 6:E5 8:D5', '0:C5 6:Bb4 8:A4', '0:D5 4:C5 8:A5 12:G5', '0:F5 14:-',
    ],
  }),
};

/** The tunes of the feasts. A dressed place plays them in its own key and at its own tempo (feast.js). */
export const FEAST_TUNES = {
  // Hand bells in the snow
  christmas: tune({
    tonic: 65,
    chords: [[0, 3], [4, 5], [0, 1], [4, 4], [0, 3], [4, 5], [3, 4], [0, 0]],
    bars: [
      '0:A5 4:C6 6:F6 8:D6 10:C6 12:Bb5 14:A5', '0:G5 8:F5', '0:C5 4:F5 6:A5 8:C6 10:Bb5 12:A5 14:F5', '0:G5 14:-',
      '0:A5 4:C6 6:F6 8:D6 10:C6 12:Bb5 14:A5', '0:G5 8:F5', '0:D5 4:F5 6:C6 8:Bb5 10:A5 12:G5 14:E5', '0:F5 14:-',
    ],
  }),
  // Lanterns of the new year
  lunar: tune({
    tonic: 67,
    chords: [[3, 3], [4, 4], [5, 1], [0, 4], [5, 5], [4, 4], [3, 4], [0, 0]],
    bars: [
      '0:E6 6:D6 8:E6 10:D6 12:B5', '0:A5 6:B5 8:A5', '0:D5 1:E5 3:G5 4:E5 6:D5 8:E5 10:G5 12:A5 14:B5', '0:G6 6:E6 8:D6 14:-',
      '0:E6 6:G6 8:E6 10:D6 12:B5', '0:A5 5:B5 6:D6 8:A5', '0:E5 2:G5 3:A5 4:B5 6:G5 8:A5 10:B5 12:A5 14:D5', '0:G5 14:-',
    ],
  }),
  // Pumpkins that dance, in minor
  halloween: tune({
    tonic: 65, home: 5,
    chords: [[5, 1], [3, 2], [5, 1], [2, 2], [5, 3], [4, 0], [3, 1], [2, 5]],
    bars: [
      '0:D5 2:F5 4:E5 6:A4 8:Bb4 10:C5 12:D5 14:Bb4', '0:D5 2:F5 4:E5 6:Bb4 8:A4 10:E5 12:C5 14:A4',
      '0:D5 2:F5 4:E5 6:A4 8:Bb4 10:C5 12:D5 14:Bb4', '0:E5 2:F5 4:G5 6:Bb5 8:A5 14:-',
      '0:F5 2:A5 4:A5 6:F5 8:E5 10:D5 12:Bb4 14:D5', '0:C5 4:G5 6:C5 8:Bb4 10:A4 12:C5 14:F5',
      '0:Bb5 4:Bb5 6:Bb5 8:A5 10:G5 12:F5 14:D5', '0:A5 3:Bb5 4:A5 5:G5 6:F5 7:E5 8:D5 14:-',
    ],
  }),
};
