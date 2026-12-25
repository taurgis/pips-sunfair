/**
 * @file The measures of the stage of the story corner (docs/rides/story-corner.md), which its models in art/models/rides/
 * read too. Tiles from the middle of the ride: x to the right and down on the screen, y to the left and down.
 */

/** The boards: half their width and depth, and how high they lie. */
export const STAGE = Object.freeze({ half: 1.75, deep: 0.7, floor: 0.12 });
/** The painted board behind: where it stands, and how high its top is over the boards. */
export const BOARD = Object.freeze({ y: -0.72, top: 1.5 });
/** The low fence between the stage and those who watch. */
export const RAIL = 0.88;
/** The strip along which the watchers come, and the two rows in which they stand, the back one between the front one. */
export const STRIP = 1.68;
export const ROWS = Object.freeze([
  Object.freeze({ y: 1.07, x: Object.freeze([-1.35, -0.55, 0.25, 1.05]) }),
  Object.freeze({ y: 1.36, x: Object.freeze([-0.95, -0.15, 0.65, 1.45]) }),
]);
