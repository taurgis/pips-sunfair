/** @file The buffers that the ride draws from, each with the way it is read. */

/** @param {WebGL2RenderingContext} gl */
export function createBuffers(gl) {
  return {
    /** A buffer with its attributes, each `[location, size, offset]` in floats. */
    buffer(stride, attributes, divisor) {
      const made = { buffer: gl.createBuffer(), array: gl.createVertexArray(), room: 0 };
      gl.bindVertexArray(made.array);
      gl.bindBuffer(gl.ARRAY_BUFFER, made.buffer);
      for (const [location, size, offset] of attributes) {
        gl.enableVertexAttribArray(location);
        gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride * 4, offset * 4);
        gl.vertexAttribDivisor(location, divisor);
      }
      gl.bindVertexArray(null);
      return made;
    },
    /** The first `length` numbers of `data`, for this frame. */
    fill(into, data, length) {
      // With a length of 0 WebGL would take all that the array holds.
      if (!length) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, into.buffer);
      if (length > into.room) {
        into.room = length * 2;
        gl.bufferData(gl.ARRAY_BUFFER, into.room * 4, gl.DYNAMIC_DRAW);
      }
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, length);
    },
    free(made) {
      gl.deleteBuffer(made.buffer);
      gl.deleteVertexArray(made.array);
    },
  };
}
