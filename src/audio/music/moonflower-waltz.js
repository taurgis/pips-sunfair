// The Moonflower's own little waltz for her evening show. To correct a note, change it here.
//
// Written for this game by an AI (Claude), without a recording or an existing tune as a source; the other tunes
// (tunes.js) come from tracks. It grows from four notes: three, five, two, one. A bar is "step:note", 12 steps to the bar; "-" is a breath.
// It follows the seconds of the show (docs/rides/moonflower.md): the music box alone while the petals come up round
// everybody, long chords and climbing notes while the bud is shut, the waltz as she opens, a flute as the hawkmoth
// comes, hardly anything while it drinks, and the four notes again as she comes to rest.
import { notesOf } from './tunes.js';

/** The first note comes this far into the show (s), and a bar lasts this long: three beats at 80 a minute. */
const FROM_S = 0.5;
const BAR_S = 2.25;
const STEP_S = BAR_S / 12;

/** The bass and the three notes of each chord. */
const CHORDS = Object.freeze({
  F: [41, 57, 60, 65], Bb: [46, 58, 62, 65], Dm: [38, 57, 62, 65], Gm: [43, 58, 62, 67], C: [36, 58, 60, 64],
});

/** What plays under a bar: the chord's bass and its notes `[step, length, how loud]`, soft piano and pad. */
const UNDER = Object.freeze({
  box: {},
  held: { bass: 0.22, pad: 0.2 },
  waltz: { bass: 0.28, pad: 0.15, piano: [[4, 3, 0.18], [8, 3, 0.15]] },
  soft: { bass: 0.22, pad: 0.13, piano: [[4, 4, 0.13]] },
});

/** A bar: who has the tune, what is under it, the chord and the notes. */
const BARS = [
  // the petals come up
  ['celesta', 'box', 'F', '0:A5 4:C6 8:G5 10:F5'],
  ['celesta', 'box', 'Bb', '0:Bb5 4:D6 8:C6'],
  // the bud is shut and the light climbs
  ['celesta', 'held', 'F', '0:F5 4:A5 8:C6'],
  ['celesta', 'held', 'Dm', '0:A5 4:D6 8:F6'],
  ['celesta', 'held', 'C', '0:E6 6:C6 8:G5 10:-'],
  // she opens and lifts her heart
  ['celesta', 'waltz', 'F', '0:A5 4:C6 8:G5 10:F5'],
  ['celesta', 'waltz', 'Bb', '0:Bb5 4:D6 8:F6'],
  ['celesta', 'waltz', 'Dm', '0:F6 4:E6 8:D6'],
  ['celesta', 'waltz', 'Gm', '0:D6 4:Bb5 8:G5'],
  ['celesta', 'waltz', 'C', '0:E5 4:G5 8:Bb5'],
  ['celesta', 'waltz', 'F', '0:A5 4:C6 8:F6'],
  // the hawkmoth comes
  ['flute', 'soft', 'Bb', '0:D5 4:F5 8:Bb5'],
  ['flute', 'soft', 'F', '0:A5 8:C6'],
  ['flute', 'soft', 'Gm', '0:Bb5 4:A5 8:G5'],
  ['flute', 'soft', 'C', '0:G5 8:E5'],
  // it drinks
  ['celesta', 'held', 'F', '0:- 4:C6 8:A5'],
  ['celesta', 'held', 'Bb', '0:- 4:D6'],
  ['celesta', 'held', 'C', '0:- 4:G5 8:Bb5'],
  // she comes to rest
  ['celesta', 'waltz', 'F', '0:A5 4:C6 8:G5 10:F5'],
  ['celesta', 'soft', 'C', '0:G5 4:A5 8:Bb5 10:G5'],
  ['celesta', 'held', 'F', '0:F5 4:A5 8:F6'],
];

const LOUD = Object.freeze({ celesta: 0.42, flute: 0.3 });

function barNotes([lead, style, chord, written], i) {
  const from = FROM_S + i * BAR_S;
  const [bass, ...tones] = CHORDS[chord];
  const under = UNDER[style];
  const note = (step, voice, layer, midi, steps, vel) => ({ at: from + step * STEP_S, voice, layer, midi, dur: steps * STEP_S, vel });
  return [
    ...notesOf([written], 12).map(([step, midi, steps]) => note(step, lead, 'melody', midi, steps, LOUD[lead] * (step ? 0.85 : 1))),
    ...(under.bass ? [note(0, 'bass', 'bass', bass, 9, under.bass)] : []),
    ...(under.pad ? tones.map((midi) => note(0, 'pad', 'pad', midi - (midi > 64 ? 12 : 0), 13, under.pad)) : []),
    ...(under.piano ?? []).flatMap(([step, steps, vel]) => tones.map((midi, k) => note(step + k * 0.1, 'felt', 'keys', midi, steps, vel))),
  ];
}

/** Every note, in the order in which they start. */
export const waltz = Object.freeze(BARS.flatMap(barNotes).sort((a, b) => a.at - b.at).map(Object.freeze));
