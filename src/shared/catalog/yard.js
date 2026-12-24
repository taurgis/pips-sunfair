/**
 * @file The yard in front of a ride, where everybody waits: a line that snakes through two rows, and a way out beside it.
 *
 * All positions are in tiles from the lot's corner. `line[0]` is the front of the line, next to the door at the
 * right. The line runs to the left along the row near the ride and back along the lower row, so its last place,
 * where somebody joins, is at the right again. Newcomers walk to it through the free strip below the lower row,
 * from the path tile under the right end (`gate` of the ride). Who gets off walks down the free column at the
 * left to the path tile under it (`out`). So nobody has to pass through anybody.
 */

/** Hundredths of a tile between two places in a row. */
const STEP = 40;

/** @returns {{ line: [number, number][], door: [number, number], exit: [number, number] }} */
export function yard(w, h, front, seats) {
  const lower = h * 100 - 50;
  const upper = Math.max(Math.round(front * 100) + 20, lower - 40);
  const right = w * 100 - 20;
  const columns = Math.min(seats, Math.floor((right - 60) / STEP) + 1);
  const xs = Array.from({ length: columns }, (_, i) => (right - i * STEP) / 100);
  return {
    line: [
      ...xs.map((x) => /** @type {[number, number]} */ ([x, upper / 100])),
      ...xs.reverse().map((x) => /** @type {[number, number]} */ ([x, lower / 100])),
    ],
    door: [right / 100, front],
    exit: [0.2, upper / 100],
  };
}
