/** The sound comes back after a phone call, a locked screen or a tab that was away. */
import { stayingAliveRules } from 'pips-engine/testing/sound-rules.js';
import { createAudio } from '../../src/audio/index.js';
import { speechBus } from '../../src/audio/speech-bus.js';

stayingAliveRules({
  createAudio,
  sounds: ['balloon', 'path', 'build', 'remove', 'bin', 'chips', 'wish'],
  one: 'wish',
  line: 'Kijk goed wie eerst gaat.',
  music: { speechBus },
});
