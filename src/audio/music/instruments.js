// Sunfair's instruments: those of the engine and the five that only a feast plays (feast-instruments.js).

import { INSTRUMENTS as SHARED, noteJob as jobOf, renderNote as noteOf, padApart } from 'pips-engine/audio/music/instruments.js';
import { FEAST_INSTRUMENTS } from './feast-instruments.js';

export { padApart };
export const INSTRUMENTS = Object.freeze({
  ...SHARED,
  ...Object.fromEntries(Object.entries(FEAST_INSTRUMENTS).map(([name, { seconds, rate }]) => [name, Object.freeze({ seconds, rate })])),
});
export const noteJob = (name, midi, hard) => jobOf(name, midi, hard, FEAST_INSTRUMENTS[name]);
/** One note at once, for tests and tools. */
export const renderNote = (name, midi, hard = true) => noteOf(name, midi, hard, FEAST_INSTRUMENTS[name]);
