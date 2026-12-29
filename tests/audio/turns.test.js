/** Taking turns: Pip waits for the effect that tells something. */
import { turnRules } from 'pips-engine/testing/sound-rules.js';
import { effectPlan, planLength } from '../../src/audio/effects.js';
import { createAudio } from '../../src/audio/index.js';
import { THEMES } from '../../src/audio/music/themes.js';
import { mulberry32 } from '../../src/audio/music/theory.js';
import { createReader } from '../../src/audio/read-aloud.js';

turnRules({
  createAudio,
  effectPlan,
  themes: THEMES,
  music: { planLength, mulberry32, createReader },
  effects: ['wish', 'balloonTap', 'build', 'guest'],
  after: 'wish',
  drops: { redo: (audio) => audio.sfx('redo') },
  quiet: ['bin'],
  lines: { short: 'Wat een mooi park!', long: 'Hallo daar, kijk eens goed wie er uit de tunnel komt!', read: 'Duw maar door.' },
});
