/** The built instruments: the same everywhere, small enough, and never in the way of a move. */
import { instrumentRules } from 'pips-engine/testing/sound-rules.js';
import { createAudio } from '../../src/audio/index.js';
import { createBank, notesFor, INSTRUMENT_OF, isHard } from '../../src/audio/music/bank.js';
import { composeBar } from '../../src/audio/music/composer.js';
import { MusicEngine } from '../../src/audio/music/engine.js';
import { INSTRUMENTS, noteJob, renderNote } from '../../src/audio/music/instruments.js';
import { stepSecondsFor } from '../../src/audio/music/sequencer.js';
import { THEMES } from '../../src/audio/music/themes.js';

instrumentRules({
  themes: THEMES,
  createAudio,
  music: { INSTRUMENTS, noteJob, renderNote, createBank, notesFor, INSTRUMENT_OF, isHard, composeBar, MusicEngine, stepSecondsFor },
  moving: [['in'], ['pop', { animal: 'mole' }], ['land', { animal: 'mole' }]],
  // In the park the first place builds the notes of all.
  limit: (theme) => (theme.parts ? 8.5 : 6),
  builds: (theme, lead, wanted) => wanted.findLastIndex((note) => note.instrument === lead) + 1,
});
