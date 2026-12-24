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

/** Hundredths of a tile between two places, in a row and from row to row: a standing animal is up to 0.38 deep. */
const GAP = 39;

/**
 * `tight`: the way out and the right edge give way a little, so that one more fits in a row. For a narrow ride
 * whose line would otherwise hold less than one and a half rounds.
 * @returns {{ line: [number, number][], door: [number, number], exit: [number, number] }}
 */
export function yard(w, h, front, tight = false) {
  const right = w * 100 - (tight ? 15 : 20);
  const out = tight ? 16 : 25;
  /* At the left the column of the way out, and at least 0.35 from it. */
  const across = Math.floor((right - out - 35) / GAP) + 1;
  const top = Math.round(front * 100) + 21;
  const rows = Math.floor((h * 100 - 42 - top) / GAP) + 1;
  const line = /** @type {[number, number][]} */ ([]);
  for (let row = 0; row < rows; row++) {
    for (let i = 0; i < across; i++) line.push([(right - (row % 2 ? across - 1 - i : i) * GAP) / 100, (top + row * GAP) / 100]);
  }
  return { line, door: [(w * 100 - 20) / 100, front], exit: [out / 100, front] };
}
