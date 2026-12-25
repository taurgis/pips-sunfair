/**
 * @file The room in front of somebody who is walked along with, or whose portrait is taken: what stands there may hide them.
 */

/** This many tiles each way make room. */
const ROOM = 3;
/** The way towards who looks, over the tiles, from each side. */
const AHEAD = [[1, 1], [-1, 1], [-1, -1], [1, -1]];

/**
 * The lot in front of the place `at`, seen from `side`: in front is towards who looks, and which way that is in the park
 * depends on the side.
 * @param {ArrayLike<number>} at @param {number} [side]
 */
export function roomAt(at, side = 0) {
  const [dx, dy] = AHEAD[side];
  return { x: Math.floor(at[0]) - (dx < 0 ? ROOM - 1 : 0), y: Math.floor(at[1]) - (dy < 0 ? ROOM - 1 : 0), w: ROOM, h: ROOM };
}

/** Whether an item stands in that lot. It stands in the middle of its tile. */
export const standsIn = (item, room) => item.x > room.x && item.x < room.x + room.w && item.y > room.y && item.y < room.y + room.h;
