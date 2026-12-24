/**
 * @file How the parts of rides lie in the small picture (live.js): the cells of the rides, the instances of their shapes,
 * and copying one cell onto a page (prints.js).
 */

/** The list, with room for so many numbers. @param {Float32Array} held @param {number} length */
export function room(held, length) {
  if (length <= held.length) return held;
  let size = held.length;
  while (size < length) size *= 2;
  const next = new Float32Array(size);
  next.set(held);
  return next;
}

/** One instance for each block of a shape at one of its sizes, into `into` from `at`; returns where it ends. */
export function instance(into, at, size, pose) {
  for (let k = 0; k < size.blocks; k++, at++) {
    into[at * 3] = size.from + k;
    into[at * 3 + 1] = pose;
    into[at * 3 + 2] = size.points;
  }
  return at;
}

/** The part that one and all that it is a piece with are named after: no ink line where they meet. */
export function piece(parts, from, i) {
  let first = i;
  for (let hop = 0; hop < 4 && parts[from + first].joins >= 0; hop++) first = parts[from + first].joins;
  return first;
}

/**
 * Lays the cells in rows, the highest first, and leaves out what does not fit.
 * @param {{ x: number, y: number, w: number, h: number }[]} placed @param {number} width at least so wide
 * @param {number} highest @param {boolean} wide whether it is 1024 wide in any case
 */
export function layCells(placed, width, highest, wide) {
  placed.sort((a, b) => b.h - a.h);
  // A crowded park needs the wide picture before one ride alone does.
  if (wide || placed.reduce((sum, cell) => sum + cell.w * cell.h, 0) > 512 * highest * 0.6) width = 1024;
  let x = 0, y = 0, row = 0, fit = 0, missed = 0;
  for (const cell of placed) {
    if (x + cell.w > width) { y += row; x = row = 0; }
    if (y + cell.h > highest) {
      missed++;
      continue;
    }
    cell.x = x;
    cell.y = y;
    x += cell.w;
    row = Math.max(row, cell.h);
    placed[fit++] = cell;
  }
  placed.length = fit;
  return { width, height: y + row, missed };
}

/** One cell of the small picture onto a page. @param {any} parts @param {any} cell @param {any} to @param {number} step */
export function copyCell({ gl, binder, made, program, u }, cell, to, step) {
  const { target } = to.page;
  gl.bindFramebuffer(gl.FRAMEBUFFER, target.frame);
  gl.viewport(0, 0, target.width, target.height);
  gl.useProgram(program);
  binder.forget();
  binder.bindTo(u.uSmall, 0, made.small.texture);
  binder.bindTo(u.uInk, 2, made.ink);
  gl.uniform4f(u.uCell, cell.x, cell.y, cell.w, cell.h);
  gl.uniform4f(u.uTo, to.x, to.y, target.width, target.height);
  gl.uniform1f(u.uStep, step);
  gl.bindVertexArray(made.empty);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
