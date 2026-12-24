/**
 * @file The rows of colours that the land has of its own. Under a cloud the land and what grows there are paler and bluer,
 * and go from misty over half misty to row 0 when the cloud leaves. The clouds themselves turn dusky in the evening.
 */
import { PALETTE } from '../../shared/palette.js';
import { LAND_COLOURS } from '../gl/land-colours.js';

/** The rows of the palette that the land takes (248 to 255 are its own). */
export const MIST = 248;
export const HALF_MIST = 249;
export const CLOUD = 250;

/** What the colours of a cloud are multiplied by at dusk: mauve, so that it does not shine brighter than the park. */
const DUSK = [0.66, 0.72, 0.94];
/** The number in the palette of the side of a cloud that faces the evening sun (art/models/land/cloud.js). */
const EDGE = PALETTE.indexOf('#ffe6ee');
const PINK = [216, 184, 224];
/** Steps from day to dusk. The colours are only sent when the step changes. */
export const DUSK_STEPS = 8;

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

/**
 * How far the clouds are into their evening colour, 0 to `DUSK_STEPS`: with a low red sun, and still a good part at night.
 * @param {{ sun: number[], night: number }} light
 */
export function duskOf(light) {
  const red = Math.max(0, Math.min(1, (light.sun[0] - light.sun[2] - 0.24) / 0.14));
  return Math.round(Math.max(red, 0.7 * light.night) * DUSK_STEPS);
}

/** The row of the clouds for each step of dusk, worked out when first asked: while the sun is dragged, the step changes all the time. */
const dusky = [];

/** Gives the painter the row of the clouds for one step of dusk. */
export function sendCloud(painter, step) {
  painter.colours?.(CLOUD, { palette: (dusky[step] ??= cloudRow(step)) });
}

function cloudRow(step) {
  const much = step / DUSK_STEPS;
  const palette = PALETTE.map((hex) => hexOf(channels(hex).map((v, i) => v * (1 - (1 - DUSK[i]) * much))));
  palette[EDGE] = hexOf(PINK.map((v) => 255 + (v - 255) * much));
  return palette;
}
