/**
 * @file Where the rides of one frame lie in the small picture: cell after cell, in rows. The picture grows with what the
 * park needs, up to what the device can draw. Only if that is not enough do the rides farthest from the middle of the
 * screen stay out of it, each as a whole: a ride is never drawn in part.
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
 * from the middle of the screen, and cut off before the first that has no room.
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
  lay(cells, width);
  let fit = 0;
  height = 0;
  while (fit < cells.length && cells[fit].y + cells[fit].h <= side) {
    height = Math.max(height, cells[fit].y + cells[fit].h);
    fit++;
  }
  cells.length = fit;
  return { width, height };
}
