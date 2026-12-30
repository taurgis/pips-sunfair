/**
 * @file The path lamps come on one after the other at dusk, in eight turns. A lamp that waits has dark glass (a
 * row of colours of its own) and throws no light. The land asks these for each lamp; the sun can go back.
 */
import { rnd } from '../../core/world/noise.js';
import { PALETTE } from '../../shared/palette.js';

/** The row of colours of a lamp that is not on yet. Rows 240 to 247 are the sky's. */
export const LAMP_OFF = 240;
/** From this tick the lamps that wait are dark. */
export const DUSK = 1038;
/** When the first turn comes on, ticks between turns, and ticks in which a lamp's light swells. */
const FIRST = 1056;
const APART = 8;
const SWELL = 5;
const TURNS = 8;

const onAt = (x, y) => FIRST + Math.floor(rnd(Math.floor(x), Math.floor(y), 57) * TURNS) * APART;

/** The row of colours of the lamp at (x, y) at tick t. */
export const lampPaint = (x, y, t) => (t >= DUSK && t < onAt(x, y) ? LAMP_OFF : 0);

/** How strong its light on the ground is, 0 to 1. */
export const lampGlow = (x, y, t) => (t < DUSK ? 1 : Math.max(0, Math.min(1, (t - onAt(x, y)) / SWELL)));

/** A number that changes whenever a lamp changes: then the lamps are given to the painter again. */
export function lampStep(t) {
  if (t < DUSK) return 0;
  if (t >= FIRST + TURNS * APART + SWELL) return -1;
  // While a light swells, every tick.
  const since = t - FIRST;
  if (since < 0) return 1;
  return 2 + Math.floor(since / APART) * (SWELL + 1) + Math.min(SWELL, Math.floor(since % APART));
}

/** The dark glass of a lamp that waits. @param {import('../../contracts.js').Painter} painter */
export function sendLampRow(painter) {
  const palette = [...PALETTE];
  palette[PALETTE.indexOf('#ffe08a')] = '#46536e';
  painter.colours?.(LAMP_OFF, { palette });
}
