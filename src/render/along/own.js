/**
 * @file What a ride draws of its own beside the park (veins.js: the inside of the shut Moonflower): its triangles, its
 * lights among the park's sparks, and the dimming of the day's light while the bud is shut.
 */

/** What is left of the light in the shut bud, of red, green and blue. */
const IN_THE_BUD = [0.66, 0.5, 0.82];
const under = (colour, much) => colour.map((v, k) => v * (1 - (1 - IN_THE_BUD[k]) * much));

/** The light as it comes through the petals. @param {any} light @param {number} much 0 to 1 */
export const dimmed = (light, much) => ({ ...light, sky: under(light.sky, much), sun: under(light.sun, much) });

/**
 * @param {WebGL2RenderingContext} gl
 * @param {ReturnType<typeof import('./buffers.js').createBuffers>} buffers
 * @param {number} stride floats a corner, as the lines of a track have
 * @param {[number, number, number][]} attributes
 */
export function createOwn(gl, buffers, stride, attributes) {
  const inside = buffers.buffer(stride, attributes, 0);
  let bytes = 0;
  /** The park's sparks of this frame and the ride's own lights together. */
  let lights = new Float32Array(0);
  return {
    get bytes() { return bytes; },
    /** Its triangles, with the program of the lines in use. @param {any} u @param {any} own @param {Function} paint */
    triangles(u, own, paint) {
      gl.uniform1f(u.uThick, 1);
      gl.uniform3f(u.uFlat, 0, 0, 0);
      gl.uniform1f(u.uGhost, 0);
      gl.bindVertexArray(inside.array);
      gl.bindBuffer(gl.ARRAY_BUFFER, inside.buffer);
      bytes = own.corners * stride * 4;
      gl.bufferData(gl.ARRAY_BUFFER, own.data, gl.DYNAMIC_DRAW, 0, own.corners * stride);
      paint(gl.TRIANGLES, own.corners);
    },
    /**
     * @param {ArrayLike<number> & { subarray?: Function }|undefined} park the park's sparks of this frame
     * @param {any} own @returns {{ data: any, length: number }|null}
     */
    sparks(park, own) {
      if (!own?.motes.length) return park ? { data: park, length: park.length } : null;
      const from = park?.length ?? 0;
      const length = from + own.motes.length;
      if (length > lights.length) lights = new Float32Array(length * 2);
      if (from) lights.set(park.subarray ? /** @type {any} */ (park.subarray(0, from)) : park);
      lights.set(own.motes, from);
      return { data: lights, length };
    },
    free: () => buffers.free(inside),
  };
}
