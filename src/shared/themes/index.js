/**
 * @file The themes by name, in the order in which a child sees them. A theme is its rows and numbers here, and a
 * set of pieces `theme-<name>` with the models `<name>-<piece>`. No ride or thing knows of any.
 */
import christmas from './christmas.js';

/** @typedef {typeof christmas} Theme */

export const THEMES = /** @type {Readonly<Record<string, Theme>>} */ (Object.freeze({ christmas }));

/** The first of the rows of colours that themes take (shared/palette.js): four each, the last for the land and the pieces. */
export const THEME_ROW = 200;
/**
 * The rows of one theme: two for what is built, one for what grows (+2), one for the land and the pieces (+3), and one
 * for flower beds (+4), which wear the colours of what grows with a cap of snow on their tops.
 */
export const ROWS_A_THEME = 5;

/** The pieces that every theme has, as `<name>-<piece>`. */
export const PIECES = Object.freeze([
  'cord', 'light0', 'light1', 'light2', 'hang', 'top', 'hub', 'post', 'foot0', 'foot1', 'lamp', 'rim', 'hat', 'pip', 'giant', 'wonder',
]);
