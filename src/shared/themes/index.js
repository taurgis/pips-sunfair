/**
 * @file The themes by name, in the order in which a child sees them. A theme is its rows and numbers here, and a
 * set of pieces `theme-<name>` with the models `<name>-<piece>`. No ride or thing knows of any.
 */
import christmas from './christmas.js';
import halloween from './halloween.js';
import lunar from './lunar.js';

/**
 * `ground`: what lies on the paths and in the grass. `rise`: what floats up in the evening. `wear`: what visitors have on.
 * `caps`: a row of colours of visitors' caps that this feast does not show, and the row that they wear then; with it, the
 * friends at their stalls wear the theme's own colours.
 * @typedef {{
 *   built: Record<string, string>[], trees: Record<string, string>[], plant: Record<string, string>, bed: Record<string, string>,
 *   snow: boolean, ground: 'drifts'|'petals'|'leaves', land: Record<string, string>,
 *   tint: { day: number[], dusk: number[] }, pool: number[], glow: number[],
 *   fall: { shape: 'flakes'|'petals'|'leaves', colours: number[][], much: number }, rise: 'lanterns'|'ghosts'|null,
 *   wear: 'hat'|'lantern', caps?: Record<number, number>,
 *   string: { step: number, sag: number, lights: string[], every: number, hook: number },
 *   fireworks: { colours: number[][], shape: 'star'|'blossom'|'pumpkin', shapeColours?: number[][], middle?: number[] },
 * }} Theme
 */

export const THEMES = /** @type {Readonly<Record<string, Theme>>} */ (Object.freeze({ christmas, lunar, halloween }));

/** The first of the rows of colours that themes take (shared/palette.js). */
export const THEME_ROW = 200;
/**
 * The rows of one theme, counted from its first: two for what is built, two for trees, one for what else grows, one for
 * flower beds, and one for the land, the pieces and the hats.
 */
export const ROW = Object.freeze({ built: 0, trees: 2, plant: 4, bed: 5, land: 6 });
export const ROWS_A_THEME = 7;

/** The row of the land of theme number `t`, from 1. */
export const landRow = (t) => THEME_ROW + (t - 1) * ROWS_A_THEME + ROW.land;

/** The pieces that every theme has, as `<name>-<piece>`. */
export const PIECES = Object.freeze([
  'cord', 'light0', 'light1', 'light2', 'hang', 'top', 'hub', 'post', 'foot0', 'foot1', 'lamp', 'rim', 'hat', 'pip', 'giant', 'wonder',
]);
