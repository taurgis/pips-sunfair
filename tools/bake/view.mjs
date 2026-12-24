/** @file The one view of the park: straight lines, from the south, 30 degrees from above. A tile is 64 pixels wide. */

/** Pixels up for one tile of height: a tile is 45.25 pixels along its side, seen 30 degrees from above. */
export const UP = 32 * Math.SQRT2 * Math.cos(Math.PI / 6);
export const SIZES = [1, 0.5, 0.25];
/** Samples along one side of a pixel. */
export const SS = 4;

export const screenX = (x, y) => (x - y) * 32;
export const screenY = (x, height, y) => (x + y) * 16 - height * UP;

const K = Math.sqrt(3 / 8);
/** How near to the child, for who hides whom: larger is nearer. */
export const nearness = (x, height, y) => (x + y) * K + height * 0.5;
/** The blue of a picture: 128 is the middle, 16 steps for a tile to the front. */
export const depthByte = (x, y) => Math.max(0, Math.min(255, Math.round(((x + y) / 16 + 0.5) * 255)));
