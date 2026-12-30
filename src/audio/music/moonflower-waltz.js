// The Moonflower's own little waltz for her evening show. To correct a note, change it here.
//
// It comes from a track that the owner made with Google Flow Music (AI), as the tunes do (tunes.js): the tune, its
// chords and its tempo, a fourth higher. A bar is "step:note", 12 steps to the bar; "-" is a breath.
// The track's own form follows the seconds of the show (docs/rides/moonflower.md): soft chords while everybody sits,
// the tune on the music box as the petals close, over long chords while the bud is shut, as a waltz when she opens.
// Then its second part climbs with the disc, and a flute takes it over as the hawkmoth comes. Hardly anything while it
// drinks, and the first part again as she comes to rest.
import { notesOf } from './tunes.js';

/** The first note comes this far into the show (s), and a bar lasts this long: three beats at 80 a minute. */
const FROM_S = 0.5;
const BAR_S = 2.25;
const STEP_S = BAR_S / 12;

/** The bass and the three notes of each chord. */
const CHORDS = Object.freeze({
  F: [41, 57, 60, 65], Bb: [46, 58, 62, 65], Dm: [38, 57, 62, 65], Gm: [43, 58, 62, 67], C: [36, 58, 60, 64],
  // On the way from F to Dm, with the bass between them.
  A: [40, 57, 61, 64],
});

/** What plays under a bar: the chord's bass and its notes `[step, length, how loud]`, soft piano and pad. */
const UNDER = Object.freeze({
  wait: { piano: [[4, 3, 0.15], [8, 3, 0.13]] },
  box: {},
  held: { bass: 0.22, pad: 0.2 },
  waltz: { bass: 0.28, pad: 0.15, piano: [[4, 3, 0.18], [8, 3, 0.15]] },
  soft: { bass: 0.22, pad: 0.13, piano: [[4, 4, 0.13]] },
});

/** A bar: who has the tune, what is under it, the chord and the notes. */
const BARS = [
  // everybody sits
  ['celesta', 'wait', 'F', '0:- 10:F5 11:A5'],
  // the petals close, and the light climbs in the bud
  ['celesta', 'box', 'Bb', '0:D6 4:Bb5 10:Bb5'],
  ['celesta', 'held', 'F', '0:C6 4:A5 10:C6'],
  ['celesta', 'held', 'C', '0:Bb5 4:A5 6:G5 8:C5 10:E5'],
  ['celesta', 'held', 'F', '0:F5 9:-'],
  // she opens
  ['celesta', 'waltz', 'Bb', '0:D6 4:C6 8:A5 10:Bb5'],
  ['celesta', 'waltz', 'F', '0:C6 4:A5 8:G5 10:A5'],
  ['celesta', 'waltz', 'C', '0:Bb5 4:A5 8:G5 10:E5'],
  ['celesta', 'waltz', 'F', '0:F5 8:C5 11:Bb5'],
  // she lifts her heart
  ['celesta', 'waltz', 'Gm', '0:G6 4:D6 8:Bb5 9:C6 10:D6 11:E6'],
  ['celesta', 'waltz', 'F', '0:F6 4:C6 8:A5 10:C6'],
  // the hawkmoth comes
  ['flute', 'soft', 'A', '0:E5 4:C#5 8:A4 10:C#5'],
  ['flute', 'soft', 'Dm', '0:D5 9:-'],
  ['flute', 'soft', 'Gm', '0:G5 4:D5 8:Bb4 9:C5 10:D5 11:E5'],
  ['flute', 'soft', 'F', '0:F5 4:C5 8:A4 10:C5'],
  // it drinks
  ['celesta', 'held', 'Bb', '0:E6 4:F6 10:D6'],
  ['celesta', 'held', 'C', '0:C6 9:-'],
  ['celesta', 'held', 'Bb', '0:D6 4:Bb5 10:Bb5'],
  // she comes to rest
  ['celesta', 'waltz', 'F', '0:C6 4:A5 10:C6'],
  ['celesta', 'soft', 'C', '0:Bb5 4:A5 6:G5 8:C5 10:E5'],
  ['celesta', 'held', 'F', '0:F5 2:A5 4:C6 6:F6'],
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
