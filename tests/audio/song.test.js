/** The themes with a tune: it sings, the band keeps moving, nothing rubs, and it takes long to come back. */
import { songRules } from 'pips-engine/testing/sound-rules.js';
import { createAudio } from '../../src/audio/index.js';
import { composeBar, stepsPerBar } from '../../src/audio/music/composer.js';
import { MusicEngine } from '../../src/audio/music/engine.js';
import { voiced } from '../../src/audio/music/feast.js';
import { phraseAt, phraseOf, tunesOf, ROLES, TURN } from '../../src/audio/music/lines.js';
import { stepSecondsFor } from '../../src/audio/music/sequencer.js';
import { THEMES } from '../../src/audio/music/themes.js';
import { openOn } from '../../src/audio/music/tunes.js';
import { THEMES as FEASTS } from '../../src/shared/themes/index.js';

songRules({
  themes: THEMES,
  createAudio,
  music: { composeBar, stepsPerBar, phraseAt, phraseOf, ROLES, MusicEngine, stepSecondsFor },
  // Every theme, and every place as each feast plays it.
  pieces: Object.values(THEMES).flatMap((theme) => [theme, ...(theme.parts ? Object.keys(FEASTS).map((name) => voiced(theme, name)) : [])]),
  tunesOf,
  turn: TURN,
  openOn,
  percussion: ['brush', 'wood', 'sleigh'],
  broken: 5,
  changes: ['garden', 'beach'],
  starts: [16, 32],
  restart: [['menu', true], ['evening', true]],
});
