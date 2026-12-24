/**
 * @file A picture that grows at its end, a few rows at a time: texels in the order they came, row after row. It keeps no
 * copy of them, only how each piece is made again, for when it must be larger and when the graphics context came back.
 */
import { createTexture } from './device.js';

/**
 * @param {WebGL2RenderingContext} gl
 * @param {{ width: number, rows: number, format: number, layout: number, type: number, numbers: number, bytes: number }} kind
 * `rows`: by how many it grows. `numbers` and `bytes`: of one texel.
 */
export function createStrip(gl, { width, rows, format, layout, type, numbers, bytes }) {
  const pieces = [];
  let used = 0;
  let height = 0;
  let texture = null;

  /** Puts `data` at texel `from`: the rest of a row, whole rows, and the beginning of the last. */
  function send(from, data) {
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    const count = data.length / numbers;
    for (let done = 0; done < count;) {
      const x = (from + done) % width;
      const y = Math.floor((from + done) / width);
      const high = x || count - done < width ? 1 : Math.floor((count - done) / width);
      const wide = Math.min(width - x, count - done);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, wide, high, layout, type, data, done * numbers);
      done += wide * high;
    }
  }

  function make() {
    if (!height) return;
    texture = createTexture(gl, width, height, format);
    for (const piece of pieces) send(piece.from, piece.make());
  }

  return {
    /** A piece of `count` texels, which `data` makes. @returns {number} the texel where it begins */
    add(count, data) {
      const from = used;
      used += count;
      pieces.push({ from, make: data });
      const needed = Math.ceil(used / width);
      if (needed > height) {
        height = Math.ceil(needed / rows) * rows;
        if (texture) gl.deleteTexture(texture);
        make();
      } else send(from, data());
      return from;
    },
    get texture() {
      return texture;
    },
    get bytes() {
      return width * height * bytes;
    },
    restore: make,
    free() {
      if (texture) gl.deleteTexture(texture);
    },
  };
}
