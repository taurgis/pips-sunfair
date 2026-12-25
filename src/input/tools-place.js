/**
 * @file Where the buttons of what is chosen go: close beside it wherever there is room (docs/turning.md). Under it, else
 * slid sideways along its edge, else beside it, else right above its roof, and over the thing itself before they go far away.
 * All in pixels of the screen; only arithmetic, so it is measured without a browser.
 */

/** So far from the edge the buttons stand, and so far from it they may be at the most. */
const NEAR = 10;
export const MOST = 24;
/** The edge of the screen they keep clear of. */
const EDGE = 8;

/** @typedef {{ left: number, right: number, top: number, bottom: number }} Box */

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const meets = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/** How far two boxes are apart, 0 when they overlap. @param {Box} a @param {Box} b */
export const gap = (a, b) => Math.hypot(Math.max(0, a.left - b.right, b.left - a.right), Math.max(0, a.top - b.bottom, b.top - a.bottom));

/**
 * @param {Box} thing what is chosen: its tiles and its roof
 * @param {[number, number]} size of the row of buttons
 * @param {[number, number]} screen
 * @param {Box[]} avoid what the buttons may not cover: the strip, Undo, Pip, the buttons at the sides
 * @returns {[number, number]} the upper left corner of the row
 */
export function placeTools(thing, [wide, high], [across, down], avoid) {
  const [maxX, maxY] = [across - EDGE - wide, down - EDGE - high];
  const middle = (thing.left + thing.right) / 2 - wide / 2;
  const boxAt = (x, y) => ({ left: x, top: y, right: x + wide, bottom: y + high });
  const free = (x, y) => x >= EDGE && x <= maxX && y >= EDGE && y <= maxY && !avoid.some((other) => meets(boxAt(x, y), other));
  /** The places along one height, the one nearest the middle of the thing first. */
  const along = (y, xs) => xs.map((x) => clamp(x, EDGE, maxX)).sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle)).map((x) => [x, y]);
  /** Where a row at this height can stand: in the middle, or just past what is in the way. */
  const slid = (y) => along(y, [middle, thing.left - wide - NEAR, thing.right + NEAR, ...avoid.flatMap((o) => [o.left - wide - 4, o.right + 4])]);
  const beside = (thing.top + thing.bottom - high) / 2;
  const over = [];
  for (let y = thing.bottom - high; y >= thing.top - NEAR; y -= 16) over.push(y);
  const places = [
    ...slid(thing.bottom + NEAR),
    // Beside it only where that is beside it: pushed back onto the screen it would lie over it, which comes last.
    ...along(beside, [thing.right + NEAR, thing.left - NEAR - wide]).filter(([x]) => x >= thing.right || x + wide <= thing.left),
    ...slid(thing.top - NEAR - high),
    ...[beside, ...over].flatMap(slid),
  ];
  const found = places.find(([x, y]) => free(x, y) && gap(boxAt(x, y), thing) <= MOST);
  if (found) return /** @type {[number, number]} */ (found);
  // No place close by: the nearest that covers nothing, and it may have to be far.
  let best = null;
  for (let y = EDGE; y <= maxY; y += 16) {
    for (const [x] of slid(y)) if (free(x, y) && (!best || gap(boxAt(x, y), thing) < best.far)) best = { far: gap(boxAt(x, y), thing), at: [x, y] };
  }
  return /** @type {[number, number]} */ (best?.at ?? [clamp(middle, EDGE, maxX), clamp(thing.bottom + NEAR, EDGE, maxY)]);
}
