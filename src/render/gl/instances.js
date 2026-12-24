/**
 * @file Lists of little pictures for one instanced drawing each. An item is seven numbers: x, height, y, a bit to the front,
 * then the number of the picture, how, and the row of paint. Filling and sending make no garbage once a list has grown.
 */

export const ITEM = 7;
const BYTES = ITEM * 4;

/** Numbers that grow when needed. */
export function createRows(room = 64) {
  let data = new Float32Array(room * ITEM);
  let count = 0;
  const grow = (wanted) => {
    let size = data.length;
    while (size < wanted * ITEM) size *= 2;
    const next = new Float32Array(size);
    next.set(data);
    data = next;
  };
  return {
    get data() {
      return data;
    },
    get count() {
      return count;
    },
    clear() {
      count = 0;
    },
    add(a, b, c, d, e, f, g) {
      if ((count + 1) * ITEM > data.length) grow(count + 1);
      const i = count++ * ITEM;
      data[i] = a;
      data[i + 1] = b;
      data[i + 2] = c;
      data[i + 3] = d;
      data[i + 4] = e;
      data[i + 5] = f;
      data[i + 6] = g;
    },
    /** All items of another list behind these. @param {Float32Array} items */
    append(items) {
      const extra = items.length / ITEM;
      if ((count + extra) * ITEM > data.length) grow(count + extra);
      data.set(items, count * ITEM);
      count += extra;
    },
  };
}

/** A list with its buffer on the graphics chip. @param {WebGL2RenderingContext} gl */
export function createList(gl) {
  const rows = createRows();
  const buffer = gl.createBuffer();
  const array = gl.createVertexArray();
  gl.bindVertexArray(array);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  for (const [location, size, offset] of [[0, 4, 0], [1, 3, 16]]) {
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, BYTES, offset);
    gl.vertexAttribDivisor(location, 1);
  }
  gl.bindVertexArray(null);
  let room = 0;

  return {
    rows,
    /** Bytes on the graphics chip. */
    get bytes() {
      return room * BYTES;
    },
    send() {
      if (!rows.count) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      if (rows.count > room) {
        room = rows.data.length / ITEM;
        gl.bufferData(gl.ARRAY_BUFFER, room * BYTES, gl.DYNAMIC_DRAW);
      }
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, rows.data, 0, rows.count * ITEM);
    },
    /** @returns {number} how many were drawn */
    draw() {
      if (!rows.count) return 0;
      gl.bindVertexArray(array);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, rows.count);
      return rows.count;
    },
    free() {
      gl.deleteBuffer(buffer);
      gl.deleteVertexArray(array);
    },
  };
}
