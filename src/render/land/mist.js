/**
 * @file The rows of colours of what lies under a cloud: the land and what grows there, paler and bluer. When the cloud goes,
 * each tile goes from misty over half misty to row 0.
 */
import { PALETTE } from '../../shared/palette.js';
import { LAND_COLOURS } from '../gl/land-colours.js';

/** The rows of the palette that the land takes (248 to 255 are its own). */
export const MIST = 248;
export const HALF_MIST = 249;

const TOWARDS = [228, 236, 248];
const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hexOf = (values) => `#${values.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const paled = (hex, much) => hexOf(channels(hex).map((v, i) => v + (TOWARDS[i] - v) * much));

/** Gives the painter the two rows. A painter without rows draws everything in its own colours. */
export function sendMist(painter) {
  for (const [row, much] of [[MIST, 0.55], [HALF_MIST, 0.27]]) {
    painter.colours?.(row, {
      palette: PALETTE.map((hex) => paled(hex, much)),
      land: Object.fromEntries(Object.entries(LAND_COLOURS).map(([name, hex]) => [name, paled(hex, much)])),
    });
  }
}
