/**
 * @file The yard in front of a ride, where everybody waits (docs/behaviour.md section 5): rows that go to and fro,
 * the way in at one end of the front and the way out at the other. It holds at least one and a half rounds.
 *
 * All positions are in tiles from the lot's corner. `line[0]` is the front of the line, next to the door at the
 * right, and the line moves up in the order of the list, backwards. The front row is the one near the ride. Below
 * the last row a free strip is left: who comes walks in from the path under the right end (`gate` of the ride),
 * along that strip and straight up to a place. Who gets off walks down the free column at the left to the path
 * under it (`out`). So nobody has to pass through anybody.
 */

/** Hundredths of a tile: between two in a row, and between two rows. A body is 0.30. */
const GAP = 34;
const ROW = 30;

/** @returns {{ line: [number, number][], door: [number, number], exit: [number, number] }} */
export function yard(w, h, front) {
  const right = w * 100 - 20;
  // At the left the column of the way out, 0.25 from the edge, and one gap from it.
  const across = Math.floor((w * 100 - 79) / GAP) + 1;
  const top = Math.round(front * 100) + 22;
  const rows = Math.floor((h * 100 - 42 - top) / ROW) + 1;
  const line = /** @type {[number, number][]} */ ([]);
  for (let row = 0; row < rows; row++) {
    for (let i = 0; i < across; i++) line.push([(right - (row % 2 ? across - 1 - i : i) * GAP) / 100, (top + row * ROW) / 100]);
  }
  return { line, door: [right / 100, front], exit: [0.25, front] };
}
