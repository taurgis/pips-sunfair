// The engine's bank of built notes, with the feast's instruments beside its own.

import { createBank as bankOf, notesFor as notesOf, INSTRUMENT_OF as SHARED, isHard } from 'pips-engine/audio/music/bank.js';
import { FEAST_INSTRUMENTS } from './feast-instruments.js';

export { isHard };
/** The instrument that plays each live voice of a theme; a feast's instrument names itself. */
export const INSTRUMENT_OF = Object.freeze({ ...SHARED, ...Object.fromEntries(Object.keys(FEAST_INSTRUMENTS).map((name) => [name, name])) });
export const createBank = (ctx, env = {}) => bankOf(ctx, { ...env, instruments: FEAST_INSTRUMENTS });
export const notesFor = (theme) => notesOf(theme, FEAST_INSTRUMENTS);
