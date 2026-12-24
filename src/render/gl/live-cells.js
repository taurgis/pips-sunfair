/**
 * @file Where the rides of one frame lie in the small picture: cell after cell, in rows. The picture grows with what the
 * park needs, up to what the device can draw. Only if that is not enough do rides stay out of it, those
 * farthest from the middle of the screen first, each as a whole: a ride is never drawn in part.
 */

/** The picture is this wide, or twice that as often as it has to be. */
const NARROW = 512;
/** Up to this height the narrowest picture is taken. A higher one is made wider when that takes less room. */
const LOW = 1024;

/** Lays the cells in rows of `width`. @returns {number} how high that gets */
function lay(cells, width) {
  let x = 0, y = 0, row = 0;
  for (let i = 0; i < cells.length; i++) {
    const cell = cells[i];
    if (x + cell.w > width) { y += row; x = row = 0; }
    cell.x = x;
    cell.y = y;
    x += cell.w;
    row = Math.max(row, cell.h);
  }
  return y + row;
}

/**
 * Gives every cell its place `x`, `y`. When they do not all fit, `cells` is put in the order of `far`, how far each is
 * from the middle of the screen, and keeps only those that have room, the nearest first.
 * @param {{ w: number, h: number, x: number, y: number, far: number }[]} cells none wider or higher than `side`
 * @param {number} side how wide and how high the picture may be
 * @returns {{ width: number, height: number }} what is needed
 */
export function packCells(cells, side) {
  let width = Math.min(NARROW, side);
  for (let i = 0; i < cells.length; i++) while (width < cells[i].w && width < side) width = Math.min(side, width * 2);
  let height = lay(cells, width);
  if (height > LOW) {
    // One ride in each narrow row leaves much empty: of the widths that fit, the one that takes the least room.
    let least = height <= side ? width * height : Infinity;
    let best = width;
    for (let wider = width * 2; wider <= side; wider *= 2) {
      const high = lay(cells, wider);
      if (high > side) continue;
      if (wider * high < least) [least, best] = [wider * high, wider];
    }
    width = least < Infinity ? best : side;
    height = lay(cells, width);
  }
  if (height <= side) return { width, height };
  cells.sort((a, b) => a.far - b.far);
  return { width, height: layWhatFits(cells, width, side) };
}

/**
 * Like `lay`, up to `side` high: a cell with no room is left out, and those after it still take theirs, so that one high
 * ride does not keep every ride farther out from the picture.
 * @returns {number} how high that gets
 */
function layWhatFits(cells, width, side) {
  let x = 0, y = 0, row = 0, fit = 0;
  for (const cell of cells) {
    if (x + cell.w > width) { y += row; x = row = 0; }
    if (y + cell.h > side) continue;
    cell.x = x;
    cell.y = y;
    x += cell.w;
    row = Math.max(row, cell.h);
    cells[fit++] = cell;
  }
  cells.length = fit;
  return y + row;
}
